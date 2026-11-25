/**
 * Prep file CLI for research runs (docs/automation/prep-role.md). Sections merge into profile/prep/<jobId>.json.
 *   npm run prep -- check  <jobId> <patch.json>   validate the merge, write nothing
 *   npm run prep -- import <jobId> <patch.json>   validate, then merge by section
 */
import fs from "node:fs";
import { PrepFile, PREP_SECTIONS, savePrepSections } from "../lib/prep";

function main() {
  const [cmd, id, file] = process.argv.slice(2);
  const jobId = Number(id);
  if (!["check", "import"].includes(cmd) || !Number.isInteger(jobId) || !file) {
    throw new Error("usage: prep check|import <jobId> <patch.json>");
  }
  const text = fs.readFileSync(file, "utf8");
  const patch = JSON.parse(text.charCodeAt(0) === 0xfeff ? text.slice(1) : text) as Record<string, unknown>;
  const taken = PREP_SECTIONS.filter((k) => k in patch);
  if (!taken.length) throw new Error(`No known section in the patch. Allowed: ${PREP_SECTIONS.join(", ")}`);
  if (cmd === "check") {
    const r = PrepFile.safeParse({ updated: "check", ...patch, jobId });
    if (!r.success) throw new Error(r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "));
    return console.log(JSON.stringify({ ok: true, sections: taken }));
  }
  console.log(JSON.stringify({ ok: true, written: savePrepSections(jobId, patch) }));
}

try { main(); } catch (e) { console.log(JSON.stringify({ ok: false, error: e instanceof Error ? e.message : String(e) })); process.exitCode = 1; }
