import type { Socket } from "socket.io-client";

type Peer = {
  pc: RTCPeerConnection;
  audio: HTMLAudioElement;
  pending: RTCIceCandidateInit[];
  offerer: boolean;
};
type Signal = { description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit };

/**
 * Audio-only WebRTC mesh. Every pair of participants shares one peer
 * connection with a single send/receive audio transceiver. The newcomer
 * always makes the offer, so there is never a negotiation collision, and
 * the microphone can be attached later with replaceTrack (no renegotiation).
 */
export class Voice {
  private peers = new Map<string, Peer>();
  private stream: MediaStream | null = null;
  private track: MediaStreamTrack | null = null;
  private ctx: AudioContext | null = null;
  private vadTimer: ReturnType<typeof setInterval> | null = null;
  private muted = true;
  private deafened = false;
  private dead = false;

  constructor(
    private socket: Socket,
    private iceServers: RTCIceServer[],
    private onSpeaking: (speaking: boolean) => void,
  ) {}

  get hasMic() {
    return !!this.track;
  }

  /** Ask for the microphone and attach it to every connection. */
  async enableMic(): Promise<boolean> {
    if (this.track) return true;
    try {
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
    } catch {
      return false;
    }
    if (this.dead) {
      this.stream.getTracks().forEach((t) => t.stop());
      return false;
    }
    this.track = this.stream.getAudioTracks()[0];
    this.track.enabled = !this.muted;
    for (const { pc } of this.peers.values()) {
      const sender = pc.getTransceivers()[0]?.sender;
      if (sender) await sender.replaceTrack(this.track).catch(() => {});
    }
    this.startVad();
    return true;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.track) this.track.enabled = !muted;
    if (muted) this.onSpeaking(false);
  }

  setDeafened(deafened: boolean) {
    this.deafened = deafened;
    for (const p of this.peers.values()) p.audio.muted = deafened;
  }

  /** Start a connection to someone who was already in the room. */
  async call(peerId: string) {
    const peer = this.make(peerId, true);
    const tr = peer.pc.addTransceiver("audio", { direction: "sendrecv" });
    if (this.track) await tr.sender.replaceTrack(this.track).catch(() => {});
    await peer.pc.setLocalDescription(await peer.pc.createOffer());
    this.send(peerId, { description: peer.pc.localDescription! });
  }

  async onSignal(from: string, data: Signal) {
    if (this.dead) return;
    try {
      if (data.description?.type === "offer") {
        const peer = this.make(from, false);
        await peer.pc.setRemoteDescription(data.description);
        const tr = peer.pc.getTransceivers()[0];
        if (tr) {
          tr.direction = "sendrecv";
          if (this.track) await tr.sender.replaceTrack(this.track).catch(() => {});
        }
        await peer.pc.setLocalDescription(await peer.pc.createAnswer());
        this.send(from, { description: peer.pc.localDescription! });
        await this.flush(peer);
      } else if (data.description?.type === "answer") {
        const peer = this.peers.get(from);
        if (!peer || peer.pc.signalingState !== "have-local-offer") return;
        await peer.pc.setRemoteDescription(data.description);
        await this.flush(peer);
      } else if (data.candidate) {
        const peer = this.peers.get(from);
        if (!peer) return;
        if (peer.pc.remoteDescription) await peer.pc.addIceCandidate(data.candidate);
        else peer.pending.push(data.candidate);
      }
    } catch (err) {
      console.warn("voice signal failed", err);
    }
  }

  /** Drop connections to people who are no longer in the room. */
  sync(ids: string[]) {
    const keep = new Set(ids);
    for (const id of [...this.peers.keys()]) if (!keep.has(id)) this.drop(id);
  }

  destroy() {
    this.dead = true;
    for (const id of [...this.peers.keys()]) this.drop(id);
    if (this.vadTimer) clearInterval(this.vadTimer);
    this.ctx?.close().catch(() => {});
    this.stream?.getTracks().forEach((t) => t.stop());
    this.stream = this.track = null;
  }

  private send(to: string, data: Signal) {
    this.socket.emit("rtc:signal", { to, data });
  }

  private async flush(peer: Peer) {
    for (const c of peer.pending.splice(0)) await peer.pc.addIceCandidate(c).catch(() => {});
  }

  private make(peerId: string, offerer: boolean): Peer {
    this.drop(peerId);
    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    const audio = new Audio();
    audio.autoplay = true;
    audio.muted = this.deafened;
    const peer: Peer = { pc, audio, pending: [], offerer };
    pc.onicecandidate = (e) => {
      if (e.candidate) this.send(peerId, { candidate: e.candidate.toJSON() });
    };
    pc.ontrack = (e) => {
      audio.srcObject = new MediaStream([e.track]);
      audio.play().catch(() => {});
    };
    pc.onconnectionstatechange = () => {
      // The side that made the offer rebuilds a connection that broke.
      if (pc.connectionState === "failed" && this.peers.get(peerId) === peer && peer.offerer && !this.dead) {
        this.call(peerId).catch(() => {});
      }
    };
    this.peers.set(peerId, peer);
    return peer;
  }

  private drop(peerId: string) {
    const peer = this.peers.get(peerId);
    if (!peer) return;
    this.peers.delete(peerId);
    peer.pc.onconnectionstatechange = null;
    peer.pc.close();
    peer.audio.srcObject = null;
  }

  private startVad() {
    if (!this.stream || this.vadTimer) return;
    try {
      this.ctx = new AudioContext();
      const analyser = this.ctx.createAnalyser();
      analyser.fftSize = 512;
      this.ctx.createMediaStreamSource(this.stream).connect(analyser);
      const buf = new Uint8Array(analyser.fftSize);
      let speaking = false;
      let lastLoud = 0;
      this.vadTimer = setInterval(() => {
        analyser.getByteTimeDomainData(buf);
        let sum = 0;
        for (const v of buf) sum += (v - 128) * (v - 128);
        const rms = Math.sqrt(sum / buf.length) / 128;
        const now = Date.now();
        if (!this.muted && rms > 0.035) lastLoud = now;
        const next = !this.muted && now - lastLoud < 500;
        if (next !== speaking) {
          speaking = next;
          this.onSpeaking(speaking);
        }
      }, 120);
    } catch {
      /* speaking indicator is optional */
    }
  }
}
