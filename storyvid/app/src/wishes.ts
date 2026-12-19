// WISHES (creator idea 2026-12-19, SPEC/04): when the library is big, only CRITICAL new things may be asked for (budget.ts decides what "critical" means).
// Everything else is a WISH: the WAM draws the closest menu name instead and writes "wanted_name=menu_name" on a WISHES line
// (bible: "WISHES:", palette: "wishes:"). Nothing is lost: the creator sees the wishes, and a wish that comes back season after season
// is the best next thing to build (npm run wishes). Pure, no node-only code (the files are read and written in scripts/wishlist-io.ts).
import * as M from "./menus";

export type Wish = { name: string; standIn: string; kind: string };
export type WishBatch = { source: "bible" | "palette"; wishes: Wish[]; problems: string[] };
/** The prompts ask for at most this many wishes per list (they are the ones the WAM wants most). */
export const WISH_CAP = 8;

// where a menu name lives (first match wins; a few names such as "sparkle" are in two menus: the label is only for reading)
const KINDS: [string, readonly string[]][] = [
  ["prop", M.PROPS], ["emote", M.EMOTES], ["action", M.ACTIONS], ["sfx", M.SFX], ["music", M.MUSIC],
  ["camera move", M.CAMERA_MOVES], ["screen effect", M.SCREEN_EFFECTS], ["transition", M.TRANSITIONS],
  ["backdrop", M.BACKDROPS], ["species", M.SPECIES], ["accessory", Object.values(M.ACCESSORIES).flat()],
];
export const inAnyMenu = (name: string): boolean => KINDS.some(([, xs]) => xs.includes(name));
export const kindOfMenuName = (name: string): string | undefined => KINDS.find(([, xs]) => xs.includes(name))?.[0];

/**
 * `raw` = the text after "wishes:" / "WISHES:" (one string per line found). Each wish is wanted_name=menu_name (also read: ->, =>, >).
 * `kindHint` may tell the kind of a stand-in better than the menus can (the palette line it was written in).
 */
export function parseWishes(raw: string[], source: WishBatch["source"], kindHint: (standIn: string) => string | undefined = () => undefined): WishBatch {
  const wishes: Wish[] = [], problems: string[] = [];
  const where = source === "bible" ? 'the WISHES line of the bible' : 'the "wishes:" line of the palette';
  for (const line of raw) {
    const toks = line.toLowerCase().replace(/\s*(?:=>|->|=|>)\s*/g, "=").replace(/new:\s*/g, "")
      .split(/[\s,;]+/).map(s => s.replace(/^[`'"*]+|[`'".*]+$/g, "")).filter(Boolean);
    for (const t of toks) {
      if (t === "none") continue;
      const parts = t.split("=");
      if (parts.length !== 2 || !parts[0] || !parts[1]) { problems.push(`In ${where} I cannot read "${t}". Write each wish as wanted_name=menu_name (no spaces), or the word none.`); continue; }
      const [name, standIn] = parts;
      if (!/^[a-z][a-z0-9_]*$/.test(name)) { problems.push(`In ${where}: the wanted name "${name}" must be lowercase letters, digits and underscores (like crystal_ball).`); continue; }
      if (standIn !== "none" && !inAnyMenu(standIn)) { problems.push(`In ${where}: "${name}=${standIn}": ${standIn} is not a menu name. After the = write the menu name that is drawn instead (or none).`); continue; }
      if (inAnyMenu(name)) { problems.push(`In ${where}: "${name}" is already in the menu, so it is not a wish. Use it normally.`); continue; }
      if (wishes.some(w => w.name === name)) continue;
      wishes.push({ name, standIn, kind: standIn === "none" ? "?" : kindHint(standIn) ?? kindOfMenuName(standIn) ?? "?" });
    }
  }
  return { source, wishes, problems };
}

// ---------- the long-run wishlist (app/wishlist.json, kept by scripts/wishlist-io.ts) ----------
export type Wishlist = { items: Record<string, { kind: string; standIns: string[]; times: number }>; seen: string[] };
export const emptyWishlist = (): Wishlist => ({ items: {}, seen: [] });

function hash(s: string): string { let h = 5381; for (const c of s) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0; return h.toString(16); }
/** Same wishes -> same key, so running the season check twice on the same chat never counts twice. */
export const batchKey = (b: WishBatch): string => `${b.source}:${hash(b.wishes.map(w => `${w.name}=${w.standIn}`).sort().join(","))}`;

export function addBatches(list: Wishlist, batches: WishBatch[]): { list: Wishlist; added: string[]; skipped: string[] } {
  const next: Wishlist = JSON.parse(JSON.stringify(list));
  next.items ??= {}; next.seen ??= [];
  const added: string[] = [], skipped: string[] = [];
  for (const b of batches) {
    if (!b.wishes.length) continue;
    const key = batchKey(b);
    if (next.seen.includes(key)) { skipped.push(`${b.source} (${b.wishes.length})`); continue; }
    next.seen.push(key);
    for (const w of b.wishes) {
      const it = (next.items[w.name] ??= { kind: w.kind, standIns: [], times: 0 });
      it.times += 1;
      if (it.kind === "?" && w.kind !== "?") it.kind = w.kind;
      if (!it.standIns.includes(w.standIn)) it.standIns.push(w.standIn);
    }
    added.push(`${b.source} (${b.wishes.length})`);
  }
  return { list: next, added, skipped };
}

/** The ranked wishlist for the creator (and for me, to decide what to draw next). */
export function wishlistText(list: Wishlist): string {
  const rows = Object.entries(list.items).map(([name, it]) => ({ name, ...it, granted: inAnyMenu(name) }));
  if (!rows.length) return "WISHLIST: empty. Wishes are saved when you run the season check with --save-wishes (npm run season -- --clip --save-wishes).";
  const open = rows.filter(r => !r.granted).sort((a, b) => b.times - a.times || a.name.localeCompare(b.name));
  const done = rows.filter(r => r.granted);
  const line = (r: (typeof rows)[number]) => `- ${r.name} (${r.kind}): wished ${r.times}x, drawn as ${r.standIns.join(" / ")}`;
  const out = [`WISHLIST: ${open.length} not built yet, ${done.length} granted (now in the menu).`];
  const ready = open.filter(r => r.times >= 2);
  if (ready.length) out.push("BUILD NEXT (wished in 2 or more lists):", ...ready.map(line));
  const once = open.filter(r => r.times < 2);
  if (once.length) out.push("WISHED ONCE (build only if you like one of them):", ...once.map(line));
  if (done.length) out.push("GRANTED: " + done.map(r => r.name).join(", "));
  return out.join("\n");
}
