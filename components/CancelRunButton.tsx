"use client";

/** Cancel a run from the "Needs you" bar, so a flagged run can be cleared without opening its role page. */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { cancelRunAction } from "@/app/actions";

export function CancelRunButton({ runId, jobId, company }: { runId: number; jobId: number; company: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <button type="button" className="rn-x" disabled={pending} aria-label={`Cancel the ${company} run`}
              title="Stops this run. Nothing is submitted and your application status is left alone"
              onClick={() => start(async () => {
                const r = await cancelRunAction({ runId, jobId });
                if (!r.ok) setErr(r.error);
                else router.refresh();
              })}>Cancel</button>
      {err ? <span className="tmsg" data-err="1" role="status">{err}</span> : null}
    </>
  );
}
