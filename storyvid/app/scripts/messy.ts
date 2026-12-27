// Reader stress test: the showcase story, reformatted the ways a writer AI might send it. Each one must give the same video.
//   npx tsx scripts/messy.ts   (prints only the variants that differ)
import fs from "node:fs";
import { checkStory } from "../src/check";
import { pick } from "../src/extract";

const text = fs.readFileSync(new URL("./showcase.txt", import.meta.url), "utf8");
const head = text.slice(0, text.indexOf("\n")), body = text.slice(text.indexOf("\n") + 1);
const run = (b: string): string => {
  const s = pick(head + "\n" + b, "series"), e = pick(head + "\n" + b, "episode");
  if ("error" in s || "error" in e) return "NOT FOUND " + JSON.stringify("error" in e ? e.error : s);
  const { r } = checkStory(s.value, e.value, []);
  if (r.errors.length) return "ERRORS " + r.errors.slice(0, 2).join(" | ");
  const ep = r.episode!;
  return [...ep.voiceover.map(l => `${l.speaker}: ${l.text} ${l.pause ?? ""}`), ...ep.scenes.map(sc => `${sc.location} ${sc.timeOfDay} ${sc.events.map((x: any) => `${x.type}/${x.character ?? ""}/${x.name ?? x.item ?? x.to ?? x.value ?? ""}`).join(",")}`)].join("\n");
};
const lines = (f: (l: string) => string) => body.split("\n").map(f).join("\n");
const sp = /^(momo|kiki|narrator)\b( \([a-z]+\))?:/, cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
const variants: Record<string, string> = {
  boldNames: lines(l => l.replace(sp, (_, n, t) => `**${cap(n)}${t ?? ""}:**`)),
  boldNamesOutside: lines(l => l.replace(sp, (_, n, t) => `**${cap(n)}**${t ?? ""}:`)),
  upperNames: lines(l => l.replace(sp, (_, n, t) => `${n.toUpperCase()}${t ?? ""}:`)),
  boldKeys: lines(l => l.replace(/^(SCENE|HERE|SEE|PAUSE)(:?)/, "**$1$2**")),
  bullets: lines(l => l ? "- " + l : l),
  stars: lines(l => l ? "* " + l : l),
  numbered: (() => { let i = 0; return lines(l => sp.test(l) ? `${++i}. ${l}` : l); })(),
  headings: lines(l => l.replace(/^(EPISODE|SCENE)/, "### $1")),
  fenced: "Sure! Here is your episode:\n\n```\n" + body + "\n```\n\nI hope you like it. Let me know if you want changes.",
  chatter: "Here is the script.\n\n" + body + "\n---\nNotes: I kept it gentle and short.",
  blankLines: body.replace(/\n/g, "\n\n"),
  crlf: body.replace(/\n/g, "\r\n"),
  indented: lines(l => l ? "    " + l : l),
  quotedSpeech: lines(l => l.replace(/^((momo|kiki|narrator)\b( \([a-z]+\))?: )(.*)$/, "$1\u201c$4\u201d")),
  curlyApos: body.replace(/'/g, "\u2019"),
  lowerKeys: lines(l => l.replace(/^(SCENE|HERE|SEE|PAUSE)\b/, m => m.toLowerCase())),
  titleKeys: lines(l => l.replace(/^(SCENE|HERE|SEE|PAUSE)\b/, m => cap(m.toLowerCase()))),
  nbsp: body.replace(/: /g, ":\u00a0"),
  wideColon: body.replace(/: /g, "\uff1a"),
  pauseColon: body.replace(/^PAUSE ([\d.]+)/gm, "PAUSE: $1s"),
  pauseBrackets: body.replace(/^PAUSE ([\d.]+)/gm, "(pause $1 seconds)"),
  seeBrackets: body.replace(/^SEE: (.*)$/gm, "[SEE: $1]"),
  seeParen: body.replace(/^SEE: (.*)$/gm, "(SEE: $1)"),
  seeItalic: body.replace(/^SEE: (.*)$/gm, "*SEE: $1*"),
  seeArrow: body.replace(/^SEE: (.*)$/gm, "> SEE: $1"),
  seePeriod: body.replace(/^SEE: (.*)$/gm, "SEE: $1."),
  seeCapNames: body.replace(/^SEE: (.*)$/gm, (_, x) => "SEE: " + x.replace(/\b(momo|kiki)\b/g, cap)),
  seeSplit: body.replace(/^SEE: (.*?); (.*)$/gm, "SEE: $1\nSEE: $2"),
  dashes: lines(l => l.startsWith("SCENE") ? l.replace(/ \| /g, " \u2014 ") : l),
  slashes: lines(l => l.startsWith("SCENE") ? l.replace(/ \| /g, " / ") : l),
  commas: lines(l => l.startsWith("SCENE") ? l.replace(/ \| /g, ", ") : l),
  hereAnd: body.replace(/^HERE: momo, kiki/gm, "HERE: Momo and Kiki"),
  table: lines(l => l.startsWith("SCENE") ? "---\n" + l : l),
  nameDash: lines(l => l.replace(/^(momo|kiki|narrator): /, "$1 - ")),
  toneSquare: body.replace(/^(momo|kiki) \(([a-z]+)\):/gm, "$1 [$2]:"),
  narration: body.replace(/^narrator:/gm, "Narration:"),
  voiceOver: body.replace(/^narrator:/gm, "Narrator (V.O.):"),
  pauseSquare: body.replace(/^PAUSE ([\d.]+)/gm, "[PAUSE $1]"),
  pauseStar: body.replace(/^PAUSE ([\d.]+)/gm, "*pause $1*"),
  pauseParenS: body.replace(/^PAUSE ([\d.]+)/gm, "PAUSE ($1s)"),
  hereDot: body.replace(/^(HERE: .*)$/gm, "$1."),
  hereAmp: body.replace(/^HERE: momo, kiki/gm, "HERE: momo & kiki"),
  characters: body.replace(/^HERE:/gm, "CHARACTERS:"),
  sceneParen: body.replace(/^SCENE: park \| night/gm, "SCENE: park (night)"),
  sceneAt: body.replace(/^SCENE: park \| night/gm, "SCENE: park at night"),
  sceneCaps: body.replace(/^SCENE: .*$/gm, l => "SCENE: " + l.slice(7).split(" | ").map(cap).join(" | ")),
  sceneBrackets: body.replace(/^SCENE: (.*)$/gm, "[SCENE: $1]"),
  seeBang: body.replace(/^SEE: (.*)$/gm, "SEE: $1!"),
  seeComma: body.replace(/^SEE: (.*?); (.*)$/gm, "SEE: $1, $2"),
  seeThen: body.replace(/^SEE: (.*?); (.*)$/gm, "SEE: $1, then $2"),
  inlineSee: body.replace(/\nSEE: (.*)$/gm, " [SEE: $1]"),
  emDashSee: body.replace(/^SEE:/gm, "SEE —"),
  toTarget: body.replace(/^kiki: Now/gm, "kiki (to momo): Now"),
  emoji: body.replace(/^(momo: .*)$/gm, "$1 \u{1F430}"),
  sceneNumbered: (() => { let i = 0; return lines(l => l.startsWith("SCENE:") ? l.replace("SCENE:", `SCENE ${++i}:`) : l); })(),
};
const want = run(body);
let bad = 0;
for (const [name, b] of Object.entries(variants)) {
  let got: string;
  try { got = run(b); } catch (e) { got = "CRASH " + (e as Error).message; }
  if (got === want) continue;
  bad++;
  const w = want.split("\n"), g = got.split("\n"), i = w.findIndex((l, j) => l !== g[j]);
  console.log(`${name}: ${(g[i] ?? "(missing)").slice(0, 170)}\n     wanted: ${(w[i] ?? "(nothing)").slice(0, 170)}`);
}
console.log(`${Object.keys(variants).length} variants, ${bad} differ`);
process.exitCode = bad ? 1 : 0;
