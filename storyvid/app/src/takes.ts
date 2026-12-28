// Checks for the creator's recording, and the sheet they read from. Pure.
import { envelope } from "./voice";

/** Problems of a whole recording that are cheaper to fix by recording again. */
export function takeNotes(x: Float32Array, sr: number): string[] {
  const s = Float32Array.from(envelope(x, sr)).sort(), at = (q: number) => s[Math.floor((s.length - 1) * q)] ?? 0;
  const loud = at(0.95), floor = at(0.1), notes: string[] = [];
  let hot = 0;
  for (const v of x) if (Math.abs(v) > 0.99) hot++;
  if (hot > x.length * 0.001) notes.push("Too loud in places (it crackles): hold the phone further away and record again.");
  if (loud < 0.02) notes.push("Very quiet: hold the phone closer (about a hand away).");
  else if (floor > loud * 0.12) notes.push("The room is noisy, or there are no real pauses: try a quieter room.");
  return notes;
}

/** Lines whose piece is far too long or too short for their words: usually a cut in the wrong place. Returns line numbers (1 = first). */
export function oddLines(texts: string[], seconds: number[]): number[] {
  return texts.flatMap((t, i) => {
    const words = t.split(/\s+/).filter(Boolean).length, s = seconds[i];
    return s !== undefined && (s > 2 + words * 0.8 || s < words * 0.17) ? [i + 1] : [];
  });
}

/** The numbered lines to read aloud, with the "(how to say it)" notes taken from the pasted reply. */
export function readingScript(lines: { speaker: string; text: string }[], pasted: string): string {
  const plain = (t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  const how = new Map<string, string>();
  for (const m of pasted.matchAll(/^[ \t>*-]*[\p{L}\p{N}_]+\**[ \t]*\(([^)\n]*)\)[ \t]*\**:\**(.*)$/gmu)) how.set(plain(m[2]), m[1]);
  return lines.map((l, i) => {
    const h = how.get(plain(l.text));
    return `${i + 1}. ${l.speaker.toUpperCase()}${h ? ` (${h})` : ""}\n   ${l.text.replace(/\*/g, "")}`;
  }).join("\n\n") + "\n\nRead in order. Stay silent for about 1.5 seconds between lines.\n";
}
