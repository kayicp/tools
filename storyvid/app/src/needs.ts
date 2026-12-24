// Decision C (SPEC/04): the story never bends to the app. Anything the app lacks goes on a BUILD LIST.
// Two cases: "new:skateboard" (not in any menu yet) and a real menu name that has no art/code yet.
// Runs on the raw JSON BEFORE validation and returns copies with placeholders, so schema.ts stays strict.
// After a thing is added to menus.ts, "new:skateboard" resolves to "skateboard": the old JSON works unchanged.
import * as M from "./menus";
import { IMPLEMENTED_SPECIES, IMPLEMENTED_ACCESSORIES, IMPLEMENTED_BACKDROPS, IMPLEMENTED_EMOTES, IMPLEMENTED_ITEMS, IMPLEMENTED_HELD, IMPLEMENTED_SFX, IMPLEMENTED_MUSIC } from "../../assets/src/implemented";
import { IMPLEMENTED_ACTIONS, IMPLEMENTED_CAMERA, IMPLEMENTED_SCREEN } from "./effects";
import { IMPLEMENTED_TRANSITIONS } from "./transitions";
import { aliasOf } from "./aliases";

type Kind = { menu: readonly string[]; built: readonly string[]; stand: string; own?: boolean }; // own: an unknown name gets its OWN placeholder "new_<name>" (not the shared stand-in), so two different new things stay two things
const k = (menu: readonly string[], stand: string, built: readonly string[] = [], own = false): Kind => ({ menu, stand, built, own });
// `built` = what the renderer really shows today. Add names here as they get built.
const KINDS = {
  species: k(M.SPECIES, "bunny", IMPLEMENTED_SPECIES),
  backdrop: k(M.BACKDROPS, "street", IMPLEMENTED_BACKDROPS),
  prop: k(M.PROPS, "gift_box", IMPLEMENTED_ITEMS, true),
  action: k(M.ACTIONS, "idle", IMPLEMENTED_ACTIONS), // drawn by Episode.tsx through effects.ts
  emote: k(M.EMOTES, "question", IMPLEMENTED_EMOTES),
  expression: k(M.EXPRESSIONS, "neutral", M.EXPRESSIONS),
  sfx: k(M.SFX, "pop", IMPLEMENTED_SFX),
  music: k(M.MUSIC, "silence", IMPLEMENTED_MUSIC),
  "screen effect": k(M.SCREEN_EFFECTS, "vignette", IMPLEMENTED_SCREEN),
  "camera move": k(M.CAMERA_MOVES, "static", IMPLEMENTED_CAMERA),
  entrance: k(M.ENTER, "none", ["none"]),
  "prop entrance": k(M.PROP_ENTER, "none", ["none"]),
  transition: k(M.TRANSITIONS, "cut", IMPLEMENTED_TRANSITIONS), // Episode.tsx draws both fades (dark()) and the cover transitions (transitions.ts + fxlayers.tsx); star_wipe, flip_card included
};

export type Need = { kind: string; name: string; isNew: boolean; uses: string[] };

export function takeNeeds(rawSeries: unknown, rawEp: unknown) {
  const series: any = structuredClone(rawSeries), episode: any = structuredClone(rawEp);
  const found = new Map<string, Need>();
  const list = (x: any): any[] => Array.isArray(x) ? x : [];
  const see = (kind: string, raw: unknown, def: Kind, where: string): string | undefined => {
    if (typeof raw !== "string") return undefined;
    const marked = /^new[:_][a-z0-9_]+$/.test(raw), name = marked ? raw.slice(4) : raw; // "new:x" is what the WAM writes; "new_x" is the placeholder this function itself makes (so a second run changes nothing)
    const known = def.menu.includes(name);
    if (!known && !marked) return undefined; // typo: leave it for the validator's "did you mean"
    const alias = aliasOf(kind, name); // REUSE FIRST (aliases.ts): the wanted name stands for something already built, so nothing goes on the BUILD LIST
    if (alias) return alias;
    if (!known || !def.built.includes(name)) {
      const key = `${kind}:${name}`;
      const n = found.get(key) ?? { kind, name, isNew: !known, uses: [] };
      if (!n.uses.includes(where)) n.uses.push(where);
      found.set(key, n);
    }
    return known ? name : def.own ? `new_${name}` : def.stand;
  };
  const fix = (o: any, field: string, kind: keyof typeof KINDS, where: string) => {
    if (!o || typeof o !== "object") return;
    const v = see(kind, o[field], KINDS[kind], where);
    if (v !== undefined) o[field] = v;
  };

  for (const c of list(series?.cast)) {
    fix(c, "species", "species", `character "${c?.id}"`);
    const acc = c?.accessories;
    if (!acc || typeof acc !== "object") continue;
    for (const [slot, menu] of Object.entries(M.ACCESSORIES)) {
      if (!(slot in acc)) continue;
      const v = see(`accessory (${slot})`, acc[slot], k(menu, "", (IMPLEMENTED_ACCESSORIES as Record<string, string[]>)[slot]), `character "${c.id}"`);
      if (v === "") delete acc[slot]; else if (v !== undefined) acc[slot] = v;
    }
    if (typeof acc.held === "string") {
      const name: string = acc.held.replace(/^new:/, "");
      acc.held = name;
      if (!IMPLEMENTED_HELD.includes(name)) { // held items that have art (assets accessories.tsx HeldItem + held.tsx)
        const key = `held item:${name}`;
        const n = found.get(key) ?? { kind: "held item", name, isNew: !(M.PROPS as readonly string[]).includes(name), uses: [] };
        n.uses.push(`character "${c.id}"`);
        found.set(key, n);
      }
    }
  }
  for (const l of list(series?.locations)) fix(l, "backdrop", "backdrop", `location "${l?.id}"${l?.label ? ` (${l.label})` : ""}`);

  // Only the line id: the story text must never be printed (the creator does not want it in the terminal).
  const said = (id: unknown) => String(id);
  const EVENT: Record<string, [string, keyof typeof KINDS]> = {
    expression: ["value", "expression"], action: ["name", "action"], emote: ["name", "emote"], sfx: ["name", "sfx"],
    screen: ["name", "screen effect"], prop: ["name", "prop"], music: ["track", "music"], camera: ["move", "camera move"], closeup: ["item", "prop"],
    // SPEC/03 F conventions: the thing that is picked up / put down / given / revealed. Same names and same BUILD LIST as props.
    pick_up: ["item", "prop"], put_down: ["item", "prop"], give: ["item", "prop"], reveal: ["item", "prop"], think: ["item", "prop"], eat: ["item", "prop"], change: ["item", "prop"],
  };
  // A camera aimed at a prop is a reasonable ask the renderer can't do yet: list it, preview with the whole scene.
  const aim = (o: any, where: string) => {
    const t = o?.target;
    if (typeof t !== "string" || !(t.startsWith("new:") || (M.PROPS as readonly string[]).includes(t))) return;
    if (list(series?.cast).some(c => c?.id === t)) return;
    found.set("camera aim at prop", { kind: "camera", name: "aim_at_prop", isNew: true, uses: [...(found.get("camera aim at prop")?.uses ?? []), where] });
    o.target = "scene";
  };
  for (const s of list(episode?.scenes)) {
    const at = `scene ${s?.id}, ${said(s?.from)}`;
    aim(s?.camera, at);
    for (const e of list(s?.events)) if (e?.type === "camera") aim(e, said(e?.at?.line));
    fix(s?.music, "track", "music", at);
    fix(s?.camera, "move", "camera move", at);
    fix(s, "transitionOut", "transition", at);
    for (const a of list(s?.actors)) { fix(a, "expression", "expression", at); fix(a, "enter", "entrance", at); }
    for (const p of list(s?.props)) { fix(p, "name", "prop", at); fix(p, "enter", "prop entrance", at); }
    for (const e of list(s?.events)) {
      const f = EVENT[e?.type];
      if (f) fix(e, f[0], f[1], said(e?.at?.line));
      if (e?.type === "prop") fix(e, "enter", "prop entrance", said(e?.at?.line));
    }
  }
  return { series, episode, needs: [...found.values()] };
}

export function buildList(needs: Need[]) {
  if (!needs.length) return "";
  const part = (title: string, xs: Need[]) => xs.length ? `\n${title}\n` + xs.map(n =>
    `- ${n.kind}: ${n.name}\n` + n.uses.slice(0, 3).map(u => `    used in: ${u}`).join("\n")).join("\n") + "\n" : "";
  return "BUILD LIST (not errors. Do not change the story. Paste this to Claude.)\n"
    + part("NEW, not in the app at all:", needs.filter(n => n.isNew))
    + part("KNOWN, but not drawn/coded yet (preview shows a placeholder):", needs.filter(n => !n.isNew));
}
