// Voice for the AI practice partners, using what the browser already has:
// it reads their replies aloud, and it can listen to one sentence for the Ask AI button.

const CODES: Record<string, string> = {
  English: "en-US", Spanish: "es-ES", French: "fr-FR", German: "de-DE", Arabic: "ar-SA", Urdu: "ur-PK",
  Hindi: "hi-IN", Japanese: "ja-JP", Korean: "ko-KR", Chinese: "zh-CN", Portuguese: "pt-BR", Turkish: "tr-TR",
  Russian: "ru-RU", Italian: "it-IT", Bengali: "bn-BD", Indonesian: "id-ID", Persian: "fa-IR",
};
const codeOf = (language: string) => CODES[language] || "en-US";

/** Voices that sound like a woman come first, so Maya and Lily each get a fitting one. */
function voicesFor(code: string): SpeechSynthesisVoice[] {
  const start = code.slice(0, 2).toLowerCase();
  const womanly = /female|woman|zira|aria|jenny|samantha|karen|moira|tessa|susan|hazel|sonia|libby|google/i;
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith(start))
    .sort((a, b) => Number(womanly.test(b.name)) - Number(womanly.test(a.name)));
}

/** iPhones and iPads stay silent until a voice has been started by a tap, so call this from one. */
export function unlockVoice() {
  if (typeof window === "undefined" || !window.speechSynthesis) return;
  const { speechSynthesis } = window;
  if (speechSynthesis.speaking || speechSynthesis.pending) return;
  const quiet = new SpeechSynthesisUtterance(" ");
  quiet.volume = 0;
  speechSynthesis.speak(quiet);
}

// Browsers can drop a line that nothing refers to, and then its end is never reported.
const lines = new Set<SpeechSynthesisUtterance>();

type Talking = { onTalking: (on: boolean) => void; onSilent: () => void };

/**
 * Read a partner's reply aloud. `onTalking` lights up their seat while the voice plays;
 * `onSilent` runs when this device could not play it, even after a second try.
 */
export function sayAloud(text: string, language: string, speakerId: string, { onTalking, onSilent }: Talking, retry = false) {
  if (typeof window === "undefined" || !window.speechSynthesis) return onSilent();
  const { speechSynthesis } = window;
  const code = codeOf(language);
  const line = new SpeechSynthesisUtterance(text);
  line.lang = code;
  const second = speakerId === "ai-lily";
  const voices = voicesFor(code);
  // The second try leaves the choice of voice to the browser, in case the chosen one is broken.
  if (voices.length && !retry) line.voice = voices[second ? Math.min(1, voices.length - 1) : 0];
  // With a single voice on the device, pitch still tells the two apart.
  line.pitch = second ? 1.2 : 0.95;
  let watch: ReturnType<typeof setTimeout> | undefined;
  let settled = false;
  const finish = () => {
    clearTimeout(watch);
    lines.delete(line);
    onTalking(false);
  };
  const failed = () => {
    if (settled) return;
    settled = true;
    finish();
    if (retry) onSilent();
    else sayAloud(text, language, speakerId, { onTalking, onSilent }, true);
  };
  line.onstart = () => {
    settled = true;
    clearTimeout(watch);
    ear?.abort(); // do not write down the partner's own voice; listening resumes when she stops
    onTalking(true);
  };
  line.onend = finish;
  line.onerror = (e) => {
    // Cut off on purpose: sound switched off, or the room was left.
    if (e.error === "canceled" || e.error === "interrupted") {
      settled = true;
      finish();
    } else failed();
  };
  const queued = speechSynthesis.speaking || speechSynthesis.pending;
  lines.add(line);
  speechSynthesis.resume(); // a paused voice stays silent without any error
  speechSynthesis.speak(line);
  if (!queued) {
    watch = setTimeout(() => {
      if (settled) return;
      line.onerror = null;
      speechSynthesis.cancel();
      failed();
    }, 4000);
  }
}

export function stopTalking() {
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
}

type Heard = { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> };
type Listener = {
  lang: string; interimResults: boolean; maxAlternatives: number;
  onresult: ((e: Heard) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
  start: () => void; abort: () => void;
};
type Handlers = { onText: (text: string) => void; onStop: (problem?: string) => void };

let ear: Listener | null = null;
let session: { language: string; handlers: Handlers } | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;

function listenAgain() {
  clearTimeout(timer);
  if (!session) return;
  // Wait while a partner is speaking, so her voice is not taken for the learner's.
  if (window.speechSynthesis?.speaking) {
    timer = setTimeout(listenAgain, 300);
    return;
  }
  const w = window as unknown as { SpeechRecognition?: new () => Listener; webkitSpeechRecognition?: new () => Listener };
  const Make = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Make) return;
  const mine = new Make();
  const { handlers } = session;
  mine.lang = codeOf(session.language);
  mine.interimResults = false;
  mine.maxAlternatives = 1;
  mine.onresult = (e) => {
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const text = (e.results[i]?.[0]?.transcript || "").trim();
      if (text && session) handlers.onText(text.slice(0, 500));
    }
  };
  mine.onerror = (e) => {
    if (e.error === "not-allowed" || e.error === "service-not-allowed") {
      stopListening();
      handlers.onStop("Microphone is blocked. Allow it in your browser's site settings, or type in the chat.");
    } else if (e.error === "audio-capture") {
      stopListening();
      handlers.onStop("No microphone was found. You can type to Maya and Lily in the chat.");
    }
  };
  // The browser stops after each sentence or a few quiet seconds; keep going until switched off.
  mine.onend = () => {
    if (ear === mine) ear = null;
    if (session) timer = setTimeout(listenAgain, 250);
  };
  ear = mine;
  try {
    mine.start();
  } catch {
    ear = null;
    timer = setTimeout(listenAgain, 1000);
  }
}

/** Start listening for the AI partners and keep listening until `stopListening`. Returns false when this browser cannot listen. */
export function startListening(language: string, handlers: Handlers): boolean {
  const w = window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown };
  if (!w.SpeechRecognition && !w.webkitSpeechRecognition) return false;
  stopListening();
  session = { language, handlers };
  listenAgain();
  return true;
}

export function stopListening() {
  session = null;
  clearTimeout(timer);
  const open = ear;
  ear = null;
  open?.abort();
}
