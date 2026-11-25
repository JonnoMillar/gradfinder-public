"use client";

/**
 * Ticks off an action that came from a recruiter email. Done also moves the role on its stage line when the ask was
 * that stage's task (HireVue → HireVue done), plays the toast's cube for it, and takes Jonno to Applications to see it
 * (Jonno 2026-11-23: finishing something should reward him, and Applications must already say it is done).
 * Errors are shown, never swallowed.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { completeEmailAction, setEmailActionDone } from "@/app/actions";
import { emitMoved } from "./motion";

export function ActionDoneButton({ id, done }: { id: number; done: boolean }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  const router = useRouter();
  return (
    <>
      <button
        type="button" className="st" disabled={pending}
        onClick={() => start(async () => {
          setErr(null);
          if (done) {
            const r = await setEmailActionDone({ id, done: false });
            if (!r.ok) setErr(r.error);
            return;
          }
          const r = await completeEmailAction({ id });
          if (!r.ok) { setErr(r.error); return; }
          router.push("/applications", { transitionTypes: ["tab"] });
          if (r.moved) {
            // Celebrate (layout) plays once Applications is on screen: a dev render takes seconds, and a toast fired now
            // would be over before Jonno got there. The timer outlives this button, which unmounts with the page.
            const moved = r.moved, t0 = Date.now();
            const poll = setInterval(() => {
              if (location.pathname === "/applications") { clearInterval(poll); setTimeout(() => emitMoved(moved), 300); }
              else if (Date.now() - t0 > 20_000) clearInterval(poll);
            }, 50);
          }
        })}
      >
        {pending ? "…" : done ? "Reopen" : "Done"}
      </button>
      {err ? <span className="tmsg" data-err="1" role="status">{err}</span> : null}
    </>
  );
}
