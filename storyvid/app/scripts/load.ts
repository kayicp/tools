import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { validate } from "../src/validate";
import { takeNeeds, buildList } from "../src/needs";
import { pick } from "../src/extract";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// npm runs scripts from app/, so resolve the creator's paths from where they typed the command.
const here = (p: string) => path.resolve(process.env.INIT_CWD ?? process.cwd(), p);
const die = (msg: string): never => { console.log(msg); process.exit(2); };

const HELP = `I need ONE reply from your episode-JSON chat (p08). Copy that whole reply, then run:
  npm run check -- --clip            (reads the clipboard; add --ep 3 if you copied several episodes)
No clipboard tool? Run  npm run check -- --stdin , paste the reply into the terminal, press Enter, then Ctrl+D.`;

// Nothing is stored: the story text comes from the clipboard or the terminal.
const CLIPBOARD_TOOLS: [string, string[]][] = [
  ["wl-paste", ["--no-newline"]],
  ["xclip", ["-selection", "clipboard", "-o"]],
  ["xsel", ["--clipboard", "--output"]],
];
function clipboardText(): string | undefined {
  for (const [cmd, args] of CLIPBOARD_TOOLS) {
    const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (!r.error && r.status === 0) return r.stdout;
  }
  return undefined;
}

function parse() {
  try {
    return parseArgs({ options: {
      clip: { type: "boolean" }, stdin: { type: "boolean" }, file: { type: "string" }, ep: { type: "string" },
      series: { type: "string" }, episode: { type: "string" }, audio: { type: "string" }, out: { type: "string" },
      preview: { type: "boolean" }, bench: { type: "boolean" },
    } }).values;
  } catch (e) { return die(`${(e as Error).message}\nOptions: --clip or --stdin (text of one p08 reply), --ep <number> (optional), or --file <text file>, or --series <file> --episode <file>. Also: --audio <file> --out <dir> --preview`); }
}

export function load() {
  const a = parse();
  if (!a.bench && !a.clip && !a.stdin && !a.file && (!a.series || !a.episode)) die(HELP);
  const ep = a.ep === undefined ? undefined : Number(a.ep);
  if (a.ep !== undefined && !(Number.isInteger(ep) && ep! >= 1)) die("--ep must be a whole number: 1, 2, 3, ...");

  let pasted: string | undefined;
  if (a.clip) {
    pasted = clipboardText();
    if (pasted === undefined) die("I could not read the clipboard. To see which clipboard tool you have: which wl-paste xclip xsel\nIf none: sudo apt install xclip. Or use --stdin and paste into the terminal (Enter, then Ctrl+D).");
  } else if (a.stdin) {
    pasted = fs.readFileSync("/dev/stdin", "utf8");
  } else if (a.file) {
    const f = here(a.file);
    if (!fs.existsSync(f)) die(`File not found: ${f}`);
    pasted = fs.readFileSync(f, "utf8");
  }

  const ex = path.join(root, "../SPEC/examples");
  const bad: string[] = [];
  // Text may be whole WAM replies pasted as they are (prose, code fences, several episodes).
  // --series/--episode files may also be plain JSON.
  const read = (f: string, kind: "series" | "episode") => {
    let text = pasted;
    if (text === undefined) {
      if (!fs.existsSync(f)) die(`File not found: ${f}`);
      text = fs.readFileSync(f, "utf8");
      try { return JSON.parse(text); } catch { /* not plain JSON: look inside it */ }
    }
    const r = pick(text, kind, ep);
    if ("error" in r) { bad.push(r.error); return undefined; }
    return r.value;
  };
  const s = read(a.series ? here(a.series) : path.join(ex, "series.example.json"), "series");
  const e = read(a.episode ? here(a.episode) : path.join(ex, "episode.example.json"), "episode");
  const t = takeNeeds(s, e);
  const r = bad.length ? { errors: bad, warnings: [] as string[] } : validate(t.series, t.episode);
  if (t.needs.length) console.log(buildList(t.needs));
  if (r.warnings.length) console.log("WARNINGS (it will still render):\n" + r.warnings.map((w, i) => `${i + 1}. ${w}`).join("\n") + "\n");
  if (r.errors.length) {
    console.log("FIX THESE PROBLEMS IN YOUR JSON. WRITE THIS EPISODE'S WHOLE JSON AGAIN, WITH THE PROBLEMS FIXED:\n" + r.errors.map((x, i) => `${i + 1}. ${x}`).join("\n"));
    process.exit(1);
  }
  const audio = a.audio ? here(a.audio) : undefined;
  if (audio && !fs.existsSync(audio)) die(`Audio file not found: ${audio}`);
  return { needs: t.needs, series: r.series!, episode: r.episode!, audio, out: a.out ? here(a.out) : path.join(root, "out"), preview: !!a.preview, bench: !!a.bench };
}
