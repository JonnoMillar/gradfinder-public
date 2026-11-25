/**
 * The default next step for each stage (Jonno 2026-09-29: "default per stage, editable"). Shown whenever a tracked role
 * has no next step of his own, so every live application always says what to do next. His own step (applications.
 * next_action) always wins; this is never written to the database.
 */

export interface Step { text: string; due: string | null; auto: true }

// "applied" has no default: the old "Chase if nothing heard" step was removed (Jonno 2026-11-24).
export function defaultStep(status: string): Step | null {
  switch (status) {
    case "interested": return { text: "Fill out the application", due: null, auto: true };
    case "applying": return { text: "Submit the application", due: null, auto: true };
    case "tests": return { text: "Complete the online test", due: null, auto: true };
    case "tests_done": return { text: "Wait for the result", due: null, auto: true };
    case "hirevue": return { text: "Record the HireVue", due: null, auto: true };
    case "hirevue_done": return { text: "Wait for the result", due: null, auto: true };
    case "interview": return { text: "Prepare for the interview", due: null, auto: true };
    case "interview_done": return { text: "Wait for the result", due: null, auto: true };
    case "offer": return { text: "Decide on the offer", due: null, auto: true };
    default: return null;
  }
}
