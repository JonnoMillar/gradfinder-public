/**
 * A tailored cover letter is an application answer with this question, so it gets the draft → approved → submitted
 * flow, the edit box and the form-filler for free (lib/apply/answers.ts). `npm run track -- letter` loads one from
 * `profile/cover-letters/<file>.md`.
 */
export const LETTER_QUESTION = "Cover letter";

/** Drafting runs may word the question differently ("Cover letter (upload)"), so match on the words. */
export const isLetter = (question: string) => /cover letter/i.test(question);

/** The letter is the block between the first two `---` rules; the notes after it stay in the file. */
export function letterBody(md: string): string {
  const parts = md.split(/^---\s*$/m);
  return (parts.length >= 3 ? parts[1] : md).trim();
}
