import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { buildList } from "../src/needs";
import { checkStory, checkEvery, fixEveryText, warningsText, fixText } from "../src/check";
import { pick, episodesIn } from "../src/extract";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// npm runs scripts from app/, so resolve the creator's paths from where they typed the command.
export const here = (p: string) => path.resolve(process.env.INIT_CWD ?? process.cwd(), p);
const die = (msg: string): never => { console.log(msg); process.exit(2); };

const HELP = `I need the reply from your episode-JSON chat (p08). Copy that whole reply, then run:
  npm run check -- --clip            (checks every episode in it; add --ep 3 to pick one)
No clipboard tool? Run  npm run check -- --stdin , paste the reply into the terminal, press Enter, then Ctrl+D.`;

// Nothing is stored: the story text comes from the clipboard or the terminal.
const CLIPBOARD_TOOLS: [string, string[]][] = [
  ["wl-paste", ["--no-newline"]],
  ["xclip", ["-selection", "clipboard", "-o"]],
  ["xsel", ["--clipboard", "--output"]],
];
export function clipboardText(): string | undefined {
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
      preview: { type: "boolean" }, bench: { type: "boolean" }, clips: { type: "string" },
    } }).values;
  } catch (e) { return die(`${(e as Error).message}\nOptions: --clip or --stdin (text of one p08 reply), --ep <number> (optional), or --file <text file>, or --series <file> --episode <file>. Also: --audio <file> --clips <folder of <line id>.wav files> --out <dir> --preview`); }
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

  // Several episodes and no --ep: say how EVERY one is doing, so a broken EP3 cannot hide behind a good EP8.
  const nums = pasted === undefined ? [] : episodesIn(pasted);
  if (ep === undefined && nums.length > 1) {
    const all = checkEvery(pasted!);
    console.log(`This text holds ${all.length} episodes:\n` + all.map(x => `  EP${x.num}: ${x.errors.length ? `${x.errors.length} error(s)` : "OK"}, ${x.warnings.length} warning(s)`).join("\n") + "\n");
    const fix = fixEveryText(all);
    if (fix) { console.log(fix + "\n\n(To work on one good episode anyway, add --ep <number>.)"); process.exit(1); }
    console.log(`Add --ep <number> to pick one. Without it I use EP${nums[nums.length - 1]}.\n`);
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
  const s = read(a.series ? here(a.series) : path.join(ex, "series.world.example.json"), "series");
  const e = read(a.episode ? here(a.episode) : path.join(ex, "episode.world.example.json"), "episode");
  const { t, r, fixed } = checkStory(s, e, bad);
  if (fixed.length) console.log(`AUTO-FIXED ${fixed.length} small thing(s) (nothing for you to do):\n` + fixed.map((x, i) => `${i + 1}. ${x}`).join("\n") + "\n");
  if (t.needs.length) console.log(buildList(t.needs));
  if (r.warnings.length) console.log(warningsText(r.warnings));
  if (r.errors.length) {
    console.log(fixText(r.errors));
    process.exit(1);
  }
  const audio = a.audio ? here(a.audio) : undefined;
  if (audio && !fs.existsSync(audio)) die(`Audio file not found: ${audio}`);
  const clips = a.clips ? here(a.clips) : undefined;
  if (clips && !(fs.existsSync(clips) && fs.statSync(clips).isDirectory())) die(`Clips folder not found: ${clips}\nIt must hold one <line id>.wav file per voiceover line, for example L1.wav, L2.wav.`);
  return { needs: t.needs, series: r.series!, episode: r.episode!, audio, clips, out: a.out ? here(a.out) : path.join(root, "out"), preview: !!a.preview, bench: !!a.bench };
}
