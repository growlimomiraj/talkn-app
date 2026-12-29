"use client";

import { useState } from "react";
import { api, Icon, Modal, useApp } from "./app";

const REASONS = ["Harassment or bullying", "Hate speech", "Sexual content", "Someone under 18", "Spam or scam", "Something else"];

/** A report button with its dialog. `context` tells moderators where it happened. */
export function ReportButton({ person, context, compact }: { person: { id: string; name: string }; context: string; compact?: boolean }) {
  const { requireLogin } = useApp();
  const [open, setOpen] = useState(false);
  const start = () => requireLogin(() => setOpen(true)) && setOpen(true);
  return (
    <>
      {compact ? (
        <button className="link" onClick={start}>Report</button>
      ) : (
        <button className="btn ghost danger" onClick={start}><Icon name="flag" size={16} />Report</button>
      )}
      {open && <ReportModal person={person} context={context} onClose={() => setOpen(false)} />}
    </>
  );
}

function ReportModal({ person, context, onClose }: { person: { id: string; name: string }; context: string; onClose: () => void }) {
  const { toast } = useApp();
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/report", { method: "POST", body: { userId: person.id, reason, details, context } });
      toast("Report sent. A moderator will review it.");
      onClose();
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <Modal title={`Report ${person.name}`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <fieldset className="choices">
          <legend>What is wrong?</legend>
          {REASONS.map((r) => (
            <label key={r} className="check">
              <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)} required />
              <span>{r}</span>
            </label>
          ))}
        </fieldset>
        <label>
          What happened? <small>(optional)</small>
          <textarea rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} />
        </label>
        <p className="hint">{person.name} is not told who reported them. To stop hearing from them now, block them on their profile.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>Send report</button>
      </form>
    </Modal>
  );
}
