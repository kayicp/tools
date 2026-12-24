// Missing pictures in a script. No taste advice here (creator 2026-12-23: the WAM knows how to tell a story).
// Pure, no imports. The notes go into "Notes for the WAM" with the other self-checks in compile.ts. Warnings only: nothing here blocks a video.
export type EditLine = { who: string; text: string; see: string[] };

export const STILL_RUN = 3;

export function editNotes(lines: EditLine[]): string[] {
  const out: string[] = [];
  const first = lines[0];
  if (!first) return out;
  if (!first.see.length) out.push("Line 1 has no SEE line, so the video opens with nothing happening.");
  let run = 0;
  for (let i = 0; i < lines.length; i++) {
    run = lines[i]!.see.length ? 0 : run + 1;
    if (run === STILL_RUN) out.push(`Lines ${i - 1} to ${i + 1}: nothing new happens on screen. Give at least one of them a SEE line.`);
  }
  return out;
}
