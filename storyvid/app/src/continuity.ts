// Continuity checker (SPEC/03 F): finds pop-ins, vanishings, teleports and time-of-day jumps across scenes.
// Pure; validate.ts calls it. Checks that need a world (spots) only run in "world mode": at least one scene uses `at`, move or enter.
import { MAGIC_OUT } from "./menus";
type Ev = { type: string; at: unknown; character?: string; to?: string; from?: string; inside?: boolean };
type Sc = { id: string; location: string; timeOfDay: string; transitionOut?: string; timeJump?: boolean; actors: { character: string; at?: string }[]; events: Ev[] };
const TOD = ["day", "sunset", "night"]; // rainy sits outside this order

export function continuity(
  series: { locations: { id: string; backdrop: string }[] },
  ep: { scenes: Sc[] },
  pos: (at: any) => number, // story order of an anchor (line, word)
  hasSpots: (backdrop: string) => boolean,
  kindOf: (backdrop: string, spot: string) => string | undefined, // "ground" | "door" | "window"
): { errors: string[]; warnings: string[] } {
  const errors: string[] = [], warnings: string[] = [];
  const bd = (loc: string) => series.locations.find(l => l.id === loc)?.backdrop ?? "";
  const worldMode = ep.scenes.some(s => hasSpots(bd(s.location)) && (s.actors.some(a => a.at !== undefined) || s.events.some(e => e.type === "move" || e.type === "enter")));
  const where = new Map<string, { loc: string; scene: string; out?: "left" | "right" | "door" | "magic" }>(); // last known place of each character
  let prev: { loc: string; id: string; present: string[]; tod: string; modern: boolean } | undefined;
  let skip = false; // the previous scene ended with a time_skip: positions and time of day may jump (SPEC/03 F conventions)
  ep.scenes.forEach((sc, i) => {
    const w = `scenes[${i}]`;
    if (!skip && prev && prev.loc === sc.location && prev.tod !== sc.timeOfDay) {
      const a = TOD.indexOf(prev.tod), b = TOD.indexOf(sc.timeOfDay);
      if (a >= 0 && b >= 0 && (b < a || b - a > 1)) warnings.push(`${w}.timeOfDay: the same place goes from "${prev.tod}" to "${sc.timeOfDay}" between ${prev.id} and ${sc.id}. Time should only move forward one step at a time (day, sunset, night); add a scene in between or change place.`);
    }
    const modern = worldMode && hasSpots(bd(sc.location));
    const evs = sc.events.filter(e => e.character && (e.type === "move" || e.type === "enter")).sort((p, q) => pos(p.at) - pos(q.at));
    const enters = new Map<string, Ev>();
    for (const e of evs) if (e.type === "enter" && !enters.has(e.character!)) enters.set(e.character!, e);
    const present = [...new Set([...sc.actors.map(a => a.character), ...enters.keys()])];
    if (modern && !skip) {
      for (const c of present) {
        const ent = enters.get(c), was = where.get(c);
        const sudden = ` For a sudden magical appearance, use an enter event with "from": "poof", "drop" or "dig" (they play a visible effect).`;
        if (!ent) {
          if (!was) { if (i > 0) errors.push(`${w}: ${c} shows up for the first time here with no entrance, so they would pop in. Give ${c} an enter event (from a door, window or screen edge), or list them in scene 1.${sudden}`); }
          else if (was.loc !== sc.location) errors.push(`${w}: ${c} was last in "${was.loc}" (${was.scene}) and is now in "${sc.location}" with no entrance, so they would pop in. Add an enter event for ${c} in ${sc.id} (from a door, window or screen edge).${sudden}`);
          else if (was.out) errors.push(`${w}: ${c} walked out of this area in ${was.scene} and is listed again here with no enter event, so they would pop in mid-screen. Add an enter event for ${c} in ${sc.id}. (A move that ends on a door spot counts as leaving: if ${c} should only stand near the door, move to a ground spot instead.)${sudden}`);
        }
        const from = ent?.from;
        if (ent && was?.out && was.loc !== sc.location && (from === "left" || from === "right") && from === was.out)
          warnings.push(`${w}: ${c} left "${was.loc}" to the ${was.out}, so ${c} should enter "${sc.location}" from the ${was.out === "left" ? "right" : "left"} (screen direction holds). Now it enters from the ${from}.`);
      }
      if (prev?.modern && prev.loc === sc.location)
        for (const c of prev.present) if (!present.includes(c)) errors.push(`${w}: ${c} is on screen at the end of ${prev.id} but missing in ${sc.id} (same place), so they would vanish. List ${c} in ${sc.id}.actors, or end ${prev.id} with a move to exit_left, exit_right, a door spot, or a magic exit (poof, zoom_up, dig).`);
    }
    const endPresent: string[] = [];
    for (const c of present) {
      const mine = evs.filter(e => e.character === c), last = mine[mine.length - 1];
      const to = last?.type === "move" ? last.to ?? "" : "";
      const out: "left" | "right" | "door" | "magic" | undefined = to === "exit_left" ? "left" : to === "exit_right" ? "right" : (MAGIC_OUT as readonly string[]).includes(to) ? "magic" : kindOf(bd(sc.location), to) === "door" && last?.inside !== false ? "door" : undefined;
      where.set(c, { loc: sc.location, scene: sc.id, out });
      if (!out) endPresent.push(c);
    }
    prev = { loc: sc.location, id: sc.id, present: endPresent, tod: sc.timeOfDay, modern };
    skip = sc.transitionOut === "time_skip" || !!ep.scenes[i + 1]?.timeJump;
  });
  return { errors, warnings };
}
