// A line that names a thing puts it on screen (creator 2026-12-26: "Line 1 talks about the coin, but no SEE line ever shows it" kept coming back, although story.md asks).
// The fix is a thought bubble: it is true for "my coin", "where is my coin?" and "no coin", and it puts nothing into the room, so continuity cannot break. Pure, no imports.

/** Other things that already draw the word for a viewer: "box" is answered by a gift_box on screen. */
const ALSO: Record<string, string[]> = { box: ["gift_box"], coin: ["coin_bag"] };

/** One spoken line. words = lower case, no punctuation. stage = who is on screen for it. events = the events of its scene (a bubble is added there). */
export type Spoken = { line: string; words: string[]; speaker: string; stage: string[]; events: any[] };

/** Everything the video draws: things lying there, things any event names, things a character always carries. */
export const seenIn = (scenes: { props: { name: string }[]; events: any[] }[], held: string[] = []) =>
  new Set<string>([...held, ...scenes.flatMap(s => [...s.props.map(p => p.name), ...s.events.flatMap(e => (e.item ? [e.item as string] : []))])]);

/** Things that are talked about and never drawn: the first line and word for each. */
export function unshown(lines: string[][], props: readonly string[], seen: ReadonlySet<string>): { at: number; word: string; thing: string }[] {
  const out: { at: number; word: string; thing: string }[] = [], told = new Set<string>();
  lines.forEach((words, at) => words.forEach(word => {
    const thing = props.find(p => word === p || word === `${p}s`);
    if (!thing || told.has(thing) || seen.has(thing) || ALSO[thing]?.some(x => seen.has(x))) return;
    told.add(thing);
    out.push({ at, word, thing });
  }));
  return out;
}

/** Gives each of them a thought bubble over the speaker (narrator: whoever the line names, else anyone there), one bubble per head per line. */
export function showSpoken(lines: Spoken[], props: readonly string[], seen: ReadonlySet<string>): { line: string; word: string; thing: string; who: string }[] {
  const done: { line: string; word: string; thing: string; who: string }[] = [];
  for (const u of unshown(lines.map(l => l.words), props, seen)) {
    const l = lines[u.at]!;
    const free = (c: string) => l.stage.includes(c) && !l.events.some(e => e.type === "think" && e.at.line === l.line && e.character === c);
    const who = [l.speaker, ...l.words, ...l.stage].find(free);
    if (!who) continue; // nobody on screen (or their heads are taken): the note to the writer stays
    l.events.push({ at: { line: l.line, word: u.word }, type: "think", character: who, item: u.thing });
    done.push({ line: l.line, word: u.word, thing: u.thing, who });
  }
  return done;
}
