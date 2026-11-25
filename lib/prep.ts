/**
 * Assessment prep hub (`/prep`, Jonno 2026-11-04): one file per role in the gitignored `profile/prep/<jobId>.json`,
 * validated here, read by the server pages. Sky (job 3951) is the first; the shape is the template for the rest.
 *
 * Every fact carries a kind so the page can label where it came from in words, never by colour alone:
 *   sky       = Sky's own pages (the posting, its published write-ups)
 *   reported  = third parties: TargetJobs, candidate reports, prep sites. Useful, not Sky's word.
 *   technique = general test advice, no source.
 * The pipeline never writes here; Claude sessions write the JSON from sourced research and the confirmed store.
 */
import fs from "node:fs";
import path from "node:path";
import { z } from "zod";
import { getSqlite } from "@/lib/db/client";
import { PROFILE } from "@/lib/kit";

const Kind = z.enum(["sky", "reported", "technique"]);
const Fact = z.object({ kind: Kind, text: z.string(), url: z.string().url().optional() });
export type Fact = z.infer<typeof Fact>;

export const Question = z.object({
  q: z.string(),
  from: z.string(),
  /** ready = every fact is in the store; partial = one gap Jonno must fill; gap = no usable story yet */
  status: z.enum(["ready", "partial", "gap"]),
  /** numbered bullets; a plain string is a bullet with no sub-bullets, an object adds sub-bullets (Jonno 2026-11-09) */
  chain: z.array(z.union([z.string(), z.object({ point: z.string(), sub: z.array(z.string()).optional() })])),
  evidence: z.string(),
  value: z.string().optional(),
  gap: z.string().optional(),
  /** shown under "Expect these first"; when no card is flagged the deck falls back to the first three */
  opener: z.boolean().optional(),
});
export type Question = z.infer<typeof Question>;

/**
 * Every section is optional: a tab shows only when its section has content (Jonno 2026-11-24: "just values and/or
 * HireVue prep", the numerical and behavioural test tabs were cut). Old files still carry `behavioural` / `reasoning`;
 * zod drops unknown keys, so they parse and are ignored.
 */
const Value = z.object({
  name: z.string(), says: z.string(), meaning: z.string().default(""),
  evidence: z.array(z.string()).default([]), wording: z.array(z.string()).default([]),
});
export const PrepFile = z.object({
  jobId: z.number(),
  updated: z.string(),
  headline: z.string().default(""),
  start: z.object({
    steps: z.array(z.object({ title: z.string(), when: z.string(), note: z.string() })),
    rules: z.array(z.string()).default([]),
    unknowns: z.array(z.string()).default([]),
  }).optional(),
  valuesIntro: z.string().default(""),
  values: z.array(Value).default([]),
  /** optional quick check shown above the HireVue deck: pass `need` of the questions to be cleared (Jonno 2026-11-23) */
  gate: z.object({
    need: z.number(),
    questions: z.array(z.object({ q: z.string(), options: z.array(z.string()), answer: z.number() })),
  }).optional(),
  programmeSkills: z.array(z.string()).default([]),
  hirevue: z.object({
    facts: z.array(Fact).default([]), setup: z.array(z.string()).default([]), method: z.array(z.string()).default([]),
    pitfalls: z.array(z.string()).default([]), questions: z.array(Question).default([]),
  }).optional(),
  sources: z.array(z.object({ label: z.string(), url: z.string().url().nullable() })).default([]),
});
export type PrepFile = z.infer<typeof PrepFile>;

/** Sections a research run may fill; `savePrepSections` replaces only the ones it is given. */
export const PREP_SECTIONS = ["headline", "start", "valuesIntro", "values", "programmeSkills", "hirevue", "sources"] as const;

/**
 * Merge `patch` into `profile/prep/<jobId>.json` (created if missing) and validate the result. Only keys in
 * PREP_SECTIONS are taken, so a run cannot touch `gate` or the id. Returns the sections written.
 */
export function savePrepSections(jobId: number, patch: Record<string, unknown>, today = new Date().toISOString().slice(0, 10)) {
  const file = path.join(dir(), `${jobId}.json`);
  let current: Record<string, unknown> = {};
  try { current = JSON.parse(fs.readFileSync(file, "utf8")); } catch { /* new file */ }
  const taken = PREP_SECTIONS.filter((k) => k in patch);
  const merged = { ...current, ...Object.fromEntries(taken.map((k) => [k, patch[k]])), jobId, updated: today };
  const parsed = PrepFile.safeParse(merged);
  if (!parsed.success) throw new Error(parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
  fs.mkdirSync(dir(), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(merged, null, 2));
  return taken;
}

const dir = () => path.join(PROFILE(), "prep");

export interface PrepRole {
  jobId: number; company: string; companySlug: string; logoUrl: string | null; domain: string | null;
  title: string; status: string | null; deadline: string | null;
  /** the open ask from the employer's latest email (Gmail sync), e.g. "Complete the Sky digital assessment" */
  due: string | null; dueText: string | null;
}

const OPEN_ASK = (col: string) => `(select e.${col} from email_updates e where e.application_id = a.id and e.action_done = 0
  and e.action_due is not null order by e.id desc limit 1)`;
const ROLE_SQL = `
  select j.id as jobId, c.name as company, c.slug as companySlug, c.logo_url as logoUrl, c.domain, j.title,
         a.status, j.deadline, ${OPEN_ASK("action_due")} as due, ${OPEN_ASK("action_text")} as dueText
  from jobs j join companies c on c.id = j.company_id left join applications a on a.job_id = j.id`;

/** The prep file for a role, or null when there is none (or it fails validation: the page then says so). */
export function prepFor(jobId: number): { prep: PrepFile; role: PrepRole } | { error: string } | null {
  let raw: string;
  try { raw = fs.readFileSync(path.join(dir(), `${jobId}.json`), "utf8"); } catch { return null; }
  const parsed = PrepFile.safeParse(JSON.parse(raw));
  if (!parsed.success) return { error: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ") };
  const role = getSqlite().prepare(`${ROLE_SQL} where j.id = ?`).get(jobId) as PrepRole | undefined;
  return role ? { prep: parsed.data, role } : null;
}

export const hasPrep = (jobId: number) => fs.existsSync(path.join(dir(), `${jobId}.json`));

/** Every role that has a prep file, with its stage, for the `/prep` index. */
export function listPrep(): PrepRole[] {
  let files: string[] = [];
  try { files = fs.readdirSync(dir()); } catch { return []; }
  const ids = files.map((f) => /^(\d+)\.json$/.exec(f)?.[1]).filter((x): x is string => !!x).map(Number);
  const sql = getSqlite().prepare(`${ROLE_SQL} where j.id = ?`);
  return ids.map((id) => sql.get(id) as PrepRole | undefined).filter((r): r is PrepRole => !!r);
}
