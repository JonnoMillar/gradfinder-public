"use client";

/**
 * The week's rings with their legend, as one big button. On the Roles page the rings are already in view, so the popover
 * the top-bar pill opens would only repeat them. Here the card itself opens (Jonno 2026-11-24), in beats so the eye
 * stays on it: the other lists fade out and the card takes its surface; the legend rows already on it stretch apart
 * downwards (no second set of titles); each company then ticks in under its row, one at a time, while the rings refill
 * to match; closing runs it back. With nothing in any ring yet it adds the suggested roles under the rows instead.
 * While open the card is absolute over a space locked to its closed height, so nothing else on the page moves.
 */
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Rings, Rolling, weekRings } from "./Rings";
import { reducedMotion } from "./motion";
import type { FilledItem, PlanItem } from "@/lib/queries";
import type { WeekGoal } from "@/lib/tracker/goals";

const RING_DOT: Record<string, string> = { send: "var(--mint)", tests: "oklch(0.79 0.12 245)", video: "oklch(0.74 0.15 300)" };
const RING_WORDS: Record<string, string> = { send: "applications sent", tests: "online assessments done", video: "HireVues done" };
const GROUPS: { kind: FilledItem["kind"]; title: string }[] = [
  { kind: "send", title: "Applications sent" },
  { kind: "tests", title: "Online assessments done" },
  { kind: "video", title: "HireVues done" },
];
/** beats, ms: card opens, titles stretch apart, then a script of events (below). Per group: the spotlight moves to it, waits
    GROUP_PAUSE, its companies tick in STEP apart, and the spotlight stays DWELL after the last one before moving on (a group
    with one company would otherwise be lit only before its tick). HOLD on the last group before all lights return. STEP is
    longer than a ring step (Rings quick), so each sweep finishes before the next company. */
const T_STRETCH = 600, T_REVEAL = 1350, FIRST = 100, FIRST_TICK = 350, GROUP_PAUSE = 900, STEP = 320, DWELL = 900, HOLD = 1000;

type Row = { id: number; company: string };

export function WeekRings({ g, filled, plan }: { g: WeekGoal; filled: FilledItem[]; plan: PlanItem[] }) {
  /** 0 closed · 1 card opening · 2 titles stretching · 3 companies revealing */
  const [phase, setPhase] = useState(0);
  /** events of the script played so far */
  const [k, setK] = useState(0);
  const [touched, setTouched] = useState(false);
  /** true from opening until the close has finished: the card stays absolute over its locked space meanwhile */
  const [held, setHeld] = useState(false);
  const wk = useRef<HTMLDivElement>(null);
  const timers = useRef<number[]>([]);
  const done = g.sent >= g.target;

  const suggested = filled.length === 0;
  const groups = GROUPS.map((gr) => ({ ...gr, rows: filled.filter((f) => f.kind === gr.kind).map((f) => ({ id: f.jobId, company: f.company })) }));
  const sugRows: Row[] = suggested ? plan.map((p) => ({ id: p.jobId, company: p.company })) : [];
  const all = suggested ? [{ kind: "plan", title: "", rows: sugRows }] : groups;

  // the script: [spotlight moves to a group] [its companies, one by one] ... [hold]. `w` = wait before the event.
  type Ev = { w: number; light?: string; bullet?: true };
  const seq: Ev[] = [];
  for (const gr of all) {
    if (!gr.rows.length) continue;
    const first = seq.length === 0;   // the first group follows the stretch straight away: no long pause before the first tick
    if (!suggested) seq.push({ w: first ? FIRST : DWELL, light: gr.kind });
    gr.rows.forEach((_, i) => seq.push({ w: i ? STEP : first ? FIRST_TICK : GROUP_PAUSE, bullet: true }));
  }
  seq.push({ w: HOLD });
  let n = 0, lit: string | null = null;   // companies shown so far, and the group in the spotlight
  for (let i = 0; i < k && i < seq.length; i++) { if (seq[i].bullet) n++; if (seq[i].light) lit = seq[i].light!; }

  // rings and numbers follow the bullets while the card plays, and show the real week otherwise
  const settled = phase === 3 && k >= seq.length;
  const live = phase > 0 && !settled;
  const cnt = (key: string) => {
    const i = all.findIndex((gr) => gr.kind === key);
    if (i < 0) return 0;
    const before = all.slice(0, i).reduce((c, gr) => c + gr.rows.length, 0);
    return Math.max(0, Math.min(all[i].rows.length, n - before));
  };
  const rings = weekRings(g).map((r) => (live ? { ...r, value: suggested ? 0 : cnt(r.key) } : r));
  // while companies arrive the other rows and rings dim, so ring, row and companies read as one thing
  const active = phase === 3 && !settled && !suggested ? lit : null;

  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);
  // the rest of the column (In progress, Last chance) fades while the card is open: the attribute lives on its parent
  useEffect(() => {
    const nx = wk.current?.closest(".nx");
    nx?.toggleAttribute("data-wk-open", phase > 0);
    return () => nx?.removeAttribute("data-wk-open");
  }, [phase]);
  useEffect(() => {
    if (phase !== 3 || k >= seq.length) return;
    const t = window.setTimeout(() => setK((x) => x + 1), seq[k].w);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, k, seq.length]);

  function toggle() {
    clear();
    const el = wk.current;
    if (phase > 0) {
      setPhase(0);
      // let the card finish folding up before it goes back into the page's flow
      timers.current = [window.setTimeout(() => { setHeld(false); if (el) el.style.height = ""; }, 1000)];
      return;
    }
    setTouched(true);
    if (el && !held) el.style.height = `${el.offsetHeight}px`;   // lock the closed height before the card leaves the flow
    setHeld(true);
    setK(0);
    if (reducedMotion()) { setK(seq.length); setPhase(3); return; }
    setPhase(1);
    timers.current = [window.setTimeout(() => setPhase(2), T_STRETCH), window.setTimeout(() => setPhase(3), T_REVEAL)];
  }

  let at = -1;
  const list = (gr: { kind: string; rows: Row[] }, none: boolean) => (
    <div className="nx-grp-l" inert={phase === 0}>
      <ul>
        {gr.rows.length ? gr.rows.map((r) => {
          at += 1;
          return (
            <li key={r.id} data-on={phase === 3 && at < n ? "1" : undefined}>
              {gr.kind === "plan"
                ? <i className="nx-dot" aria-hidden="true" />
                : <svg className="nx-ck" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
                    <path d="M3 8.5l3.2 3.2L13 4.8" pathLength={1} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>}
              <Link href={`/jobs/${r.id}`} transitionTypes={["nav-forward"]}>{r.company}</Link>
            </li>
          );
        }) : none ? <li className="nx-none" data-on={phase === 3 ? "1" : undefined}>None yet</li> : null}
      </ul>
    </div>
  );

  return (
    <div className="nx-wk" ref={wk} data-phase={phase} data-held={held ? "1" : undefined}>
      <div className="nx-card" data-done={done ? "1" : undefined} data-live={live ? "1" : undefined} data-active={active ?? undefined}>
        <button type="button" className="nx-hit" aria-expanded={phase > 0} onClick={toggle}
                aria-label={`This week's targets: ${g.sent} of ${g.target} applications sent. ${phase ? "Hide" : "Show"} the roles behind them`} />
        <div className="nx-body">
          <Rings rings={rings} size={96} from={{ send: 0, tests: 0, video: 0 }} burst={false} className="nx-rings" quick={touched} />
          <div className="nx-legend">
            <span className="nx-cap">This week&apos;s targets</span>
            {rings.map((r) => {
              const waiting = r.key === "tests" ? g.tests : r.key === "video" ? g.hirevues : 0;
              const gr = all.find((x) => x.kind === r.key);
              return (
                <div key={r.key} className="nx-grp" data-k={r.key}>
                  <span className="nx-lg" style={{ ["--rc" as string]: RING_DOT[r.key] }}>
                    <i aria-hidden="true" />
                    <b><Rolling value={r.value} from={0} /><span>/ {r.target}</span></b>
                    <span>{RING_WORDS[r.key]}{waiting ? <em className="nx-wait">{waiting} waiting</em> : null}</span>
                  </span>
                  {gr ? list(gr, true) : null}
                </div>
              );
            })}
            {suggested ? (
              <div className="nx-grp" data-k="plan">
                <span className="nx-sub">Nothing in yet. Suggested</span>
                {list(all[0], false)}
              </div>
            ) : null}
          </div>
        </div>
        <svg className="nx-chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </div>
  );
}
