"use client";
/**
 * Small copy buttons for the profile links shown under the /kit heading. Each has its own accent (warm / violet / cool:
 * no red-green pairs) plus a copy icon and its name, so colour is never the only cue. Feedback: the icon becomes a tick
 * and the label "Copied".
 */
import { useState } from "react";
import { IconCheck, IconCopy } from "@/lib/ui/icons";

const TONES = ["warm", "vio", "cool"];

export function KitLinks({ links }: { links: { label: string; url: string }[] }) {
  const [done, setDone] = useState<string | null>(null);
  if (!links.length) return null;
  const copy = async (url: string, label: string) => {
    try { await navigator.clipboard.writeText(url); setDone(label); setTimeout(() => setDone((d) => (d === label ? null : d)), 1500); } catch { /* clipboard blocked: nothing to do */ }
  };
  return (
    <div className="kx-links" role="group" aria-label="Copy a profile link">
      {links.map((l, i) => (
        <button key={l.label} type="button" className="kx-copy" title={l.url} style={{ "--g": `var(--${TONES[i % TONES.length]})` } as React.CSSProperties}
          onClick={() => copy(l.url, l.label)}>
          {done === l.label ? <IconCheck /> : <IconCopy />}
          {done === l.label ? "Copied" : l.label}
        </button>
      ))}
      <span className="kx-sr" role="status" aria-live="polite">{done ? `${done} link copied` : ""}</span>
    </div>
  );
}
