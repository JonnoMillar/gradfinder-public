import { describe, expect, it } from "vitest";
import { isLetter, letterBody } from "@/lib/apply/letter";

describe("letter", () => {
  it("takes the block between the first two rules", () => {
    const md = "# Cover letter: X\n\n**Status: [DRAFT]**\n\n---\n\nDear Hiring Team,\n\nBody.\n\nKind regards,\nJonno\n\n---\n\n## Claim sources\n\n- a\n";
    expect(letterBody(md)).toBe("Dear Hiring Team,\n\nBody.\n\nKind regards,\nJonno");
  });

  it("uses the whole file when it has no rules", () => {
    expect(letterBody("  Dear Hiring Team,\n\nBody.  \n")).toBe("Dear Hiring Team,\n\nBody.");
  });

  it("matches the question however a run words it", () => {
    expect(isLetter("Cover letter")).toBe(true);
    expect(isLetter("Cover Letter (upload)")).toBe(true);
    expect(isLetter("Why do you want to join us?")).toBe(false);
  });
});
