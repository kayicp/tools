// Season check: everything the whole season needs (BUILD LIST) and the NEW-THING BUDGET, from the p07 replies (series JSON + PALETTE block).
// Episode JSONs may be in the text too: they are counted and anything the palette missed is listed apart.  Nothing is stored (only with --save-wishes: the wishes go to app/wishlist.json).
import fs from "node:fs";
import { parseArgs } from "node:util";
import { seasonReport, wishBatchesOf } from "../src/season";
import { addBatches, wishlistText } from "../src/wishes";
import { clipboardText, here } from "./load";
import { readWishlist, writeWishlist, WISHLIST_FILE } from "./wishlist-io";
import { saveSeason } from "./season-io";

const die = (msg: string): never => { console.log(msg); process.exit(2); };
let a: { clip?: boolean; stdin?: boolean; file?: string[]; "save-wishes"?: boolean; save?: boolean };
try { a = parseArgs({ options: { clip: { type: "boolean" }, stdin: { type: "boolean" }, file: { type: "string", multiple: true }, "save-wishes": { type: "boolean" }, save: { type: "boolean" } } }).values; }
catch (e) { a = {}; die(`${(e as Error).message}`); }
if (!a.clip && !a.stdin && !a.file?.length) die(`I need the text of your p07 chat (all replies of turn 1 and turn 2). Copy it, then run:
  npm run season -- --clip           (reads the clipboard)
No clipboard tool? Run  npm run season -- --stdin , paste, press Enter, then Ctrl+D.  Or  --file <text file>  (you may repeat --file; the files are joined).`);

let text: string | undefined;
if (a.clip) {
  text = clipboardText();
  if (text === undefined) die("I could not read the clipboard. To see which clipboard tool you have: which wl-paste xclip xsel\nIf none: sudo apt install xclip. Or use --stdin and paste into the terminal (Enter, then Ctrl+D).");
} else if (a.stdin) text = fs.readFileSync("/dev/stdin", "utf8");
else {
  text = (a.file ?? []).map(name => {
    const f = here(name);
    if (!fs.existsSync(f)) die(`File not found: ${f}`);
    return fs.readFileSync(f, "utf8");
  }).join("\n\n");
}

const rep = seasonReport(text!);
console.log(rep.text);
if (rep.fix) console.log("\n" + rep.fix);
if (rep.handoff) console.log("\n=========== FOR CLAUDE: copy everything between these lines ===========\n" + rep.handoff + "\n=========== END ===========");

if (a.save) {
  const r = saveSeason(text!);
  if ("error" in r) console.log(`\nNOT SAVED: ${r.error}`);
  else console.log(`\nSAVED the season for Claude in ${r.dir}: ${r.files.join(", ")}.${r.warnings.map(w => `\nWARNING: ${w}`).join("")}\nOnly the current season is kept: an earlier saved one was replaced.`);
}

if (a["save-wishes"]) {
  // only wishes that are readable are saved; a problem in a wishes line is reported above and that list is skipped until fixed
  const batches = wishBatchesOf(text!).filter(b => !b.problems.length);
  const r = addBatches(readWishlist(), batches);
  if (r.added.length) writeWishlist(r.list);
  console.log(`\nWISHLIST: ${r.added.length ? "saved " + r.added.join(", ") : "nothing new to save"}${r.skipped.length ? `; already saved before: ${r.skipped.join(", ")}` : ""} (file: ${WISHLIST_FILE})`);
  console.log(wishlistText(r.list));
}
