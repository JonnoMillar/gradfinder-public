"use client";
/**
 * Quick check above the HireVue deck on `/prep/[id]`: pass `need` questions to be "cleared to record". The pass is
 * kept in this browser only (localStorage), so it is a nudge you set yourself, not a lock on the employer's site.
 * State is shown in words and glyphs, never colour alone. Options are rotated per question so the answer is not
 * always in the same slot; the rotation is deterministic, so server and client render the same.
 */
import { useEffect, useState } from "react";
import type { PrepFile } from "@/lib/prep";

type Gate = NonNullable<PrepFile["gate"]>;
const rot = (n: number, i: number) => Array.from({ length: n }, (_, k) => (k + i) % n);

export function PrepGate({ jobId, gate }: { jobId: number; gate: Gate }) {
  const key = `pp-gate-${jobId}`;
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [score, setScore] = useState<number | null>(null);
  const [passedAt, setPassedAt] = useState<string | null>(null);

  useEffect(() => {
    try { setPassedAt(localStorage.getItem(key)); } catch { /* private window: gate just resets */ }
  }, [key]);

  const total = gate.questions.length;
  const answered = Object.keys(picked).length === total;

  function submit() {
    const s = gate.questions.filter((q, i) => picked[i] === q.answer).length;
    setScore(s);
    if (s >= gate.need) {
      const at = new Date().toISOString();
      setPassedAt(at);
      try { localStorage.setItem(key, at); } catch { /* ignore */ }
    }
  }
  function retry() {
    setPicked({}); setScore(null);
    try { localStorage.removeItem(key); } catch { /* ignore */ }
    setPassedAt(null);
  }

  if (passedAt) {
    return (
      <section className="pp-gate" data-pass="1" aria-live="polite">
        <h2>✓ Cleared to record</h2>
        <p>You passed the check. Camera and mic tested, Claude closed, paper notes out. Then open Olivia's invite.</p>
        <button type="button" onClick={retry}>Reset the check</button>
      </section>
    );
  }

  return (
    <section className="pp-gate" aria-live="polite">
      <h2>⚠ Not cleared yet</h2>
      <p className="pp-gate-sub">Get {gate.need} of {total} right to start. {Object.keys(picked).length} of {total} answered.</p>
      <ol>
        {gate.questions.map((q, i) => (
          <li key={q.q} data-miss={score !== null && picked[i] !== q.answer ? "1" : undefined}>
            <fieldset>
              <legend>{i + 1}. {q.q}</legend>
              {rot(q.options.length, i).map((o) => (
                <label key={o}>
                  <input type="radio" name={`g${i}`} checked={picked[i] === o} onChange={() => setPicked((p) => ({ ...p, [i]: o }))} />
                  {q.options[o]}
                </label>
              ))}
              {score !== null && picked[i] !== q.answer ? <p className="pp-gate-miss">✗ Not right: check the cards or Start here.</p> : null}
            </fieldset>
          </li>
        ))}
      </ol>
      <button type="button" disabled={!answered} onClick={submit}>Check my answers</button>
      {score !== null ? <p className="pp-gate-score">{score} of {total}. Need {gate.need}. Fix the ✗ ones and check again.</p> : null}
    </section>
  );
}
