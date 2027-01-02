// Things (SPEC/03 F "conventions"): objects in the world and the four light cheats a viewer understands:
// pick_up, put_down, give, reveal. Pure. validate.ts reports its errors; world.ts draws from its result.
import type { AreaInfo } from "../../assets/src/backdrops/spots";

export type Kind = "pick_up" | "put_down" | "give" | "reveal" | "eat";
const KINDS: string[] = ["pick_up", "put_down", "give", "reveal", "eat"];
export type TEvent = { type: string; at: unknown; character?: string; to?: string; item?: string; from?: string };
export type TScene = { location: string; transitionOut?: string; timeJump?: boolean; actors: { character: string; at?: string }[]; props: { name: string; at?: string }[]; events: TEvent[] };
export type TOp = { ev: TEvent; kind: Kind; character: string; item: string; to?: string; spot?: string };
export type SceneThings = { start: { item: string; spot?: string; holder?: string }[]; ops: TOp[] };
type TSeries = { locations: { id: string; backdrop: string }[]; cast?: { id: string; accessories?: Record<string, unknown> }[] };
export const GIVE_REACH = 460; // px between the two spots of a hand-over (neighbouring spots are 325-410 apart)
/** A small thing that may be put down ON another thing at the same spot, and is drawn on top of it (Episode.tsx). Offsets [dx, dy] are in item-art units (the art box is 200 wide; dy < 0 = up). Keep the catalog.ts line of each sitter in step (it tells WAM). */
export const SITS_ON: Record<string, Record<string, [number, number]>> = { crown: { sand_castle: [0, -105] } }; // sitter -> base -> where on it
export const mayShare = (a: string, b: string) => !!SITS_ON[a]?.[b] || !!SITS_ON[b]?.[a];

/** A "held" accessory that this episode also uses as a thing (given, put down, lying at a spot) is ONE object, not two:
 * it is drawn as a thing instead of as part of the body. item -> the character the series says always holds it. */
export function looseHeld(series: TSeries, ep: { scenes: TScene[] }): Map<string, string> {
  const out = new Map<string, string>();
  for (const c of series.cast ?? []) {
    const item = c.accessories?.held;
    if (typeof item === "string" && ep.scenes.some(sc => (sc.props ?? []).some(p => p.name === item) || (sc.events ?? []).some(e => e.type !== "think" && e.type !== "change" && e.item === item))) out.set(item, c.id); // only thinking of it (or a change of its look) does not move it
  }
  return out;
}

/** Walks the episode in story order and tracks every thing: lying at a spot, or held by someone. `pos` = story order of an anchor. */
export function trackThings(series: TSeries, ep: { scenes: TScene[] }, pos: (at: any) => number, areas: Record<string, AreaInfo>) {
  const errors: string[] = [], warnings: string[] = [];
  const bd = (loc: string) => series.locations.find(l => l.id === loc)?.backdrop ?? "";
  const lying = new Map<string, { loc: string; spot: string }>();
  const held = new Map<string, string>();
  const place = new Map<string, { loc: string; spot: string | null }>(); // where each character stands (a named spot), null = not at a spot
  const seen = new Set<string>();
  let skip = false;
  const crowded = new Set<string>();
  const scenes: SceneThings[] = [];
  // A loose held item starts in a hand unless the episode puts it somewhere (scene props or a reveal). If its first use is a give or put_down, that character has it.
  for (const [item, owner] of looseHeld(series, ep)) {
    const evs = ep.scenes.flatMap(sc => [...(sc.events ?? [])].sort((p, q) => pos(p.at) - pos(q.at))).filter(e => e.item === item);
    if (ep.scenes.some(sc => (sc.props ?? []).some(p => p.name === item && p.at)) || evs.some(e => e.type === "reveal")) continue;
    const first = evs[0];
    held.set(item, first && (first.type === "give" || first.type === "put_down") && first.character ? first.character : owner);
  }
  ep.scenes.forEach((sc, i) => {
    const w = `scenes[${i}]`, spots = areas[bd(sc.location)]?.spots ?? [];
    const spotOf = (n?: string) => spots.find(s => s.name === n);
    const at = (c: string) => { const p = place.get(c); return p && p.loc === sc.location ? p.spot : null; };
    if (skip) place.clear(); // after a time_skip nobody's position is known any more
    for (const a of sc.actors ?? []) if (a.at && spotOf(a.at)) place.set(a.character, { loc: sc.location, spot: a.at });
    const firstHere = !seen.has(sc.location) || skip;
    const onScreen = new Set([...(sc.actors ?? []).map(a => a.character), ...(sc.events ?? []).filter(e => e.type === "enter").map(e => e.character!)]);
    for (const p of sc.props ?? []) {
      if (!p.at || !spots.length) continue;
      if (!spotOf(p.at)) { errors.push(`${w}.props: "${p.at}" is not a spot of this backdrop. Allowed: ${spots.map(s => s.name).join(", ")}.`); continue; }
      // The story puts a thing here that someone who is gone took with them: it is a new one for the viewer, so let it lie here.
      const holder = held.get(p.name);
      if (holder && !onScreen.has(holder)) held.delete(p.name);
      if (lying.get(p.name) && lying.get(p.name)!.loc !== sc.location) lying.delete(p.name);
      const l = lying.get(p.name), h = held.get(p.name);
      if (h) errors.push(`${w}.props: ${p.name} is held by ${h} at this point, so it cannot also lie at ${p.at}. Remove it from props; things stay where they were left.`);
      else if (l && (l.loc !== sc.location || l.spot !== p.at)) errors.push(`${w}.props: ${p.name} was left at "${l.spot}" in "${l.loc}" and cannot lie at "${p.at}" now. Remove it from props; things stay where they were left (a put_down moves one).`);
      else if (!l) {
        if (!firstHere) errors.push(`${w}.props: ${p.name} would pop into view here, it did not exist before. Declare it in the first scene at this place, or have a character reveal it (from a bag or pocket).`);
        lying.set(p.name, { loc: sc.location, spot: p.at });
      }
    }
    // More than 2 things at one spot are drawn side by side but crowd the picture (and each other): the story should spread them over neighbouring spots.
    const perSpot = new Map<string, number>();
    // A thing lying ON another (SITS_ON) takes no room of its own.
    const sitsHere = (item: string, spot: string) => [...lying].some(([n, l]) => l.loc === sc.location && l.spot === spot && !!SITS_ON[item]?.[n]);
    for (const [item, l] of lying) if (l.loc === sc.location && !sitsHere(item, l.spot)) perSpot.set(l.spot, (perSpot.get(l.spot) ?? 0) + 1);
    for (const [spot, n] of perSpot) {
      const key = `${sc.location}:${spot}:${n}`;
      if (n > 2 && !crowded.has(key)) { crowded.add(key); warnings.push(`${w}.props: ${n} things lie at "${spot}" and would crowd each other. Spread them over neighbouring spots (at most 2 per spot).`); }
    }
    const start: SceneThings["start"] = [
      ...[...lying].filter(([, l]) => l.loc === sc.location).map(([item, l]) => ({ item, spot: l.spot })),
      ...[...held].map(([item, holder]) => ({ item, holder })),
    ];
    const ops: TOp[] = [];
    const evs = (sc.events ?? []).filter(e => e.character && (e.type === "move" || e.type === "enter" || KINDS.includes(e.type))).sort((p, q) => pos(p.at) - pos(q.at));
    for (const e of evs) {
      const c = e.character!;
      if (e.type === "enter") { place.set(c, { loc: sc.location, spot: spotOf(e.to) ? e.to! : null }); continue; }
      if (e.type === "move") { const s = spotOf(e.to); place.set(c, { loc: sc.location, spot: s && s.kind === "ground" ? s.name : null }); continue; }
      const kind = e.type as Kind, item = e.item ?? "", ev = `${w}.events[${(sc.events ?? []).indexOf(e)}]`, here = at(c);
      // Putting down or giving a thing that exists nowhere: they simply had it with them.
      if ((kind === "put_down" || kind === "give" || kind === "eat") && item && !held.has(item) && !lying.has(item)) { held.set(item, c); start.push({ item, holder: c }); }
      const hands = [...held.values()].includes(c);
      // After an error the op is still APPLIED when its meaning is clear (the item ends up where the story means it to be). Otherwise one slip (a put_down that is refused) makes every later event with that item fail too, and the WAM gets ten errors for one mistake.
      if (kind === "pick_up") {
        const l = lying.get(item), h = held.get(item);
        let ok = false;
        if (h === c) warnings.push(`${ev}: ${c} is already holding ${item}, so this pick_up does nothing.`);
        else if (h) errors.push(`${ev}: ${item} is held by ${h}, so ${c} cannot pick it up. Use a give event first.`);
        else if (!l) errors.push(`${ev}: ${item} does not exist yet. Declare it in the scene's props with "at" (first scene at this place), or use a reveal event.`);
        else if (l.loc !== sc.location) errors.push(`${ev}: ${item} is in "${l.loc}", not in "${sc.location}".`);
        else {
          ok = true;
          if (here !== l.spot) errors.push(`${ev}: ${c} is ${here ? `at ${here}` : "not standing at a named spot"} but ${item} lies at ${l.spot}. Add a move event so ${c} walks to ${l.spot} first (it must come before the pick_up).`);
          else if (hands) errors.push(`${ev}: ${c} already holds something (${[...held].filter(([, who]) => who === c).map(([it]) => it).join(", ")}). Put it down or give it away first.`);
        }
        if (ok) { lying.delete(item); held.set(item, c); ops.push({ ev: e, kind, character: c, item }); }
      } else if (kind === "put_down") {
        if (held.get(item) !== c) errors.push(`${ev}: ${c} is not holding ${item}${[...held].some(([, who]) => who === c) ? ` (${c} holds ${[...held].filter(([, who]) => who === c).map(([it]) => it).join(", ")})` : ""}.`);
        else if (!here || spotOf(here)?.kind !== "ground") errors.push(`${ev}: ${c} must stand at a ground spot to put ${item} down. Add a move event to one (not a door or window).`);
        else {
          if ([...lying].filter(([n, l]) => n !== item && l.loc === sc.location && l.spot === here && !mayShare(item, n)).length >= 2) warnings.push(`${ev}: two other things already lie at ${here}. Put ${item} down at a different spot (up to two things may share a spot).`);
          held.delete(item); lying.set(item, { loc: sc.location, spot: here }); ops.push({ ev: e, kind, character: c, item, spot: here });
        }
      } else if (kind === "give") {
        const to = e.to ?? "", there = at(to);
        if (held.get(item) !== c) errors.push(`${ev}: ${c} is not holding ${item}${[...held].some(([, who]) => who === c) ? ` (${c} holds ${[...held].filter(([, who]) => who === c).map(([it]) => it).join(", ")})` : ""}.`);
        else if (c === to) errors.push(`${ev}: ${c} cannot give ${item} to themselves.`);
        else {
          if (!here || !there) errors.push(`${ev}: a give needs both ${c} and ${to} to stand at named spots. Add move events for ${!here ? c : to} first.`);
          else if (Math.abs(spotOf(here)!.x - spotOf(there)!.x) > GIVE_REACH) errors.push(`${ev}: ${c} (at ${here}) and ${to} (at ${there}) are too far apart for a hand-over. Move one of them to a spot next to the other first.`);
          else if ([...held.values()].includes(to)) errors.push(`${ev}: ${to} already holds something (${[...held].filter(([, who]) => who === to).map(([it]) => it).join(", ")}). They must put it down first.`);
          held.set(item, to); ops.push({ ev: e, kind, character: c, item, to });
        }
      } else if (kind === "eat") {
        const h = held.get(item);
        if (h && h !== c) errors.push(`${ev}: ${item} is held by ${h}, so ${c} cannot eat it.`);
        else { held.delete(item); lying.delete(item); ops.push({ ev: e, kind, character: c, item }); }
      } else {
        const from = e.from ?? "", acc = series.cast?.find(x => x.id === c)?.accessories ?? {};
        // held by someone who is not in this scene: whoever reveals it here has brought it along
        if (held.has(item) && !onScreen.has(held.get(item)!)) held.delete(item);
        if (held.has(item)) errors.push(`${ev}: ${item} already exists (held by ${held.get(item)}), so a reveal would make a second one.`);
        else {
          lying.delete(item); // revealed while one lies around: it is now the one in their hand
          if (hands) errors.push(`${ev}: ${c} already holds something (${[...held].filter(([, who]) => who === c).map(([it]) => it).join(", ")}). Put it down or give it away first.`);
          else if (series.cast && from === "bag" && acc.back !== "backpack") errors.push(`${ev}: ${c} has no bag to take ${item} out of. Use "from": "pocket", or give ${c} the back accessory "backpack" in series.json.`);
          else if (series.cast && from === "pocket" && !["apron", "sweater", "raincoat"].includes(String(acc.body))) errors.push(`${ev}: ${c} has no pockets (needs the body accessory apron, sweater or raincoat). Use "from": "bag" (needs a backpack), or pick_up the item instead.`);
          held.set(item, c); ops.push({ ev: e, kind, character: c, item });
        }
      }
    }
    skip = sc.transitionOut === "time_skip" || !!ep.scenes[i + 1]?.timeJump;
    // Time passes: what was left lying and the story never touches again has been tidied away, else old things pile up around the characters.
    if (skip) {
      const later = ep.scenes.slice(i + 1), used = new Set([...later.flatMap(s => (s.props ?? []).map(p => p.name)), ...later.flatMap(s => (s.events ?? []).map(e => e.item))]);
      for (const item of [...lying.keys()]) if (!used.has(item)) lying.delete(item);
    }
    seen.add(sc.location);
    scenes.push({ start, ops });
  });
  return { scenes, errors, warnings };
}
