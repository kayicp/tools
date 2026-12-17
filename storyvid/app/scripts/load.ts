import fs from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { fileURLToPath } from "node:url";
import { validate } from "../src/validate";

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// npm runs scripts from app/, so resolve the creator's paths from where they typed the command.
const here = (p: string) => path.resolve(process.env.INIT_CWD ?? process.cwd(), p);
const die = (msg: string): never => { console.log(msg); process.exit(2); };

function parse() {
  try {
    return parseArgs({ options: {
      series: { type: "string" }, episode: { type: "string" }, audio: { type: "string" }, out: { type: "string" },
      preview: { type: "boolean" }, bench: { type: "boolean" },
    } }).values;
  } catch (e) { return die(`${(e as Error).message}\nOptions: --series <file> --episode <file> --audio <file> --out <dir> --preview`); }
}

export function load() {
  const a = parse();
  if (!a.bench && (!a.series || !a.episode)) die("I need both files, e.g.\n  npm run check -- --series ../SPEC/examples/series.example.json --episode ../SPEC/examples/episode.example.json");
  const ex = path.join(root, "../SPEC/examples");
  const bad: string[] = [];
  const read = (f: string, what: string) => {
    if (!fs.existsSync(f)) die(`File not found: ${f}`);
    try { return JSON.parse(fs.readFileSync(f, "utf8")); }
    catch (e) { bad.push(`${what} is not valid JSON: ${(e as Error).message}`); }
  };
  const s = read(a.series ? here(a.series) : path.join(ex, "series.example.json"), "series.json");
  const e = read(a.episode ? here(a.episode) : path.join(ex, "episode.example.json"), "episode.json");
  const r = bad.length ? { errors: bad, warnings: [] as string[] } : validate(s, e);
  if (r.warnings.length) console.log("WARNINGS (it will still render):\n" + r.warnings.map((w, i) => `${i + 1}. ${w}`).join("\n") + "\n");
  if (r.errors.length) {
    console.log("FIX THESE PROBLEMS IN YOUR JSON, THEN RETURN THE FULL CORRECTED JSON ONLY:\n" + r.errors.map((x, i) => `${i + 1}. ${x}`).join("\n"));
    process.exit(1);
  }
  const audio = a.audio ? here(a.audio) : undefined;
  if (audio && !fs.existsSync(audio)) die(`Audio file not found: ${audio}`);
  return { series: r.series!, episode: r.episode!, audio, out: a.out ? here(a.out) : path.join(root, "out"), preview: !!a.preview, bench: !!a.bench };
}
