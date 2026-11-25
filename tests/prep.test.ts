import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

let tmp: string;
beforeAll(() => {
  tmp = fs.mkdtempSync(path.join(os.tmpdir(), "prep-"));
  process.env.PROFILE_DIR = tmp;
});
afterAll(() => {
  delete process.env.PROFILE_DIR;
  fs.rmSync(tmp, { recursive: true, force: true });
});

const file = (id: number) => path.join(tmp, "prep", `${id}.json`);
const read = (id: number) => JSON.parse(fs.readFileSync(file(id), "utf8"));

describe("prep sections", () => {
  it("creates a values-only file and merges a later HireVue patch without touching values", async () => {
    const { savePrepSections, PrepFile } = await import("@/lib/prep");
    savePrepSections(7, { values: [{ name: "Integrity", says: "Do the right thing." }], sources: [{ label: "x", url: null }] }, "2026-11-24");
    expect(read(7).values).toHaveLength(1);
    expect(PrepFile.parse(read(7)).hirevue).toBeUndefined();
    savePrepSections(7, { hirevue: { questions: [] }, gate: { need: 0, questions: [] }, jobId: 99 }, "2026-11-25");
    const merged = read(7);
    expect(merged.values[0].name).toBe("Integrity");
    expect(merged.hirevue.questions).toEqual([]);
    expect(merged.gate).toBeUndefined(); // not an importable section
    expect(merged.jobId).toBe(7);
    expect(merged.updated).toBe("2026-11-25");
  });

  it("refuses a bad patch and leaves the file as it was", async () => {
    const { savePrepSections } = await import("@/lib/prep");
    savePrepSections(8, { values: [{ name: "A", says: "b" }] });
    expect(() => savePrepSections(8, { values: [{ name: "A" }] })).toThrow(/says/);
    expect(read(8).values[0].says).toBe("b");
  });

  it("still parses an old file that carries behavioural and reasoning blocks", async () => {
    const { PrepFile } = await import("@/lib/prep");
    const r = PrepFile.parse({ jobId: 1, updated: "x", behavioural: { facts: [] }, reasoning: {}, values: [] });
    expect("behavioural" in r).toBe(false);
  });
});
