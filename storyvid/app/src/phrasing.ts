// What a weak writer actually writes, turned into what the app reads; and small pacing slips the app mends itself (creator 2026-12-26: no more notes to pass on). Pure, no imports.

/** Natural ways writers say a shape the app has (2026-12-26). "momo shows a sad face" used to invent a thing and drop what she held. */
export function reword(clause: string, isFace: (word: string) => boolean): string[] {
  const t = clause.trim().replace(/[.!]+$/, "");
  // words that change nothing on screen: "smiles happily", "laugh together", "starts to dance"
  if (!/^\s*(?:card|shout)\b/i.test(t)) {
    const plain = t.replace(EXTRA, "").replace(/\b(?:starts?|begins?) (?:to )?(\w+)/i, (all, v) => STARTED[v.toLowerCase()] ?? all);
    if (plain !== t) return reword(plain, isFace);
  }
  // screen-writing words the app has no use for: scene changes are its own job
  if (/^(?:cut|fade)s? (?:to black|out|in)$/i.test(t)) return [];
  const icon = t.match(/^(?:an? )?(heart|question mark|exclamation mark) (?:appears )?(?:above|over) (\w+)(?:'s head)?$/i) ?? t.match(/^(\w+)\s*(\u2753|\u2757|\u2764\uFE0F?|\u{1F4A4})$/u);
  if (icon) {
    const after = /^[a-z]/i.test(icon[2]!), who = after ? icon[2]! : icon[1]!, what = (after ? icon[1]! : icon[2]!).toLowerCase();
    return [`${who} ${what.startsWith("heart") || what.startsWith("\u2764") ? "heart" : what.startsWith("question") || what === "\u2753" ? "question" : what === "\u{1F4A4}" ? "zzz" : "exclaim"}`];
  }
  const both = t.match(/^(\w+) and (\w+) (?:look|turn)s? (?:at|to|toward) each other$/i);
  if (both) return [`${both[1]} looks at ${both[2]}`, `${both[2]} looks at ${both[1]}`];
  const face = t.match(/^(\w+) (?:(?:(?:shows|makes|pulls|has) )?(?:an? )?(\w+) face|(?:face|expression)\s*:?\s+(\w+)|(?:turns|becomes) (\w+))$/i);
  const word = (face?.[2] ?? face?.[3] ?? face?.[4])?.toLowerCase();
  if (face && word && isFace(word)) return [`${face[1]} ${word}`];
  // one walks the other somewhere = both go
  const escort = t.match(/^(\w+) walks (?:with )?(?!(?:back|over|off|away|up|down|on|in|into|out|home|straight|all|right|to|toward|towards)\b)(\w+) (?:back )?(?:to|toward|towards) (.+)$/i);
  if (escort) return [`${escort[1]} goes to ${escort[3]}`, `${escort[2]} goes to ${escort[1]}`];
  // nothing to draw: the picture already does this, or the camera is the app's own job
  if (/^(?:\w+ lets go|(?:\w+|\w+ and \w+) (?:stops?(?: walking)?|leads? the way)|pan (?:to|over to) .+|screen fade)$/i.test(t)) return [];
  if (/^(?:the )?rain (?:gets|grows|becomes|pours) (?:heavier|harder|stronger|down)(?: .*)?$/i.test(t)) return ["sound rain_loop"];
  if (/^(?:(?:the )?wind (?:blows|howls|picks up)|(?:a )?gust of wind(?: .*)?)$/i.test(t)) return ["sound wind"];
  if (/^(?:thunder(?: rumbles| claps| booms)?|lightning(?: flashes| strikes)?)$/i.test(t)) return ["screen flash_white"];
  if (/^(?:the )?puddle splashes$/i.test(t)) return ["sound plop"];
  const splash = t.match(/^(\w+) (?:splashes|jumps|hops|steps) (?:in|into|over|through) (?:a |the )?puddle$/i);
  if (splash) return [`${splash[1]} jumps`, "sound plop"];
  const rules: [RegExp, string][] = [
    [/^(\w+) (?:stops|stays|waits) (?:at|by|beside) (?:the )?/i, "$1 goes to "],
    [/^(\w+) (?:stomps|trudges|marches|wanders|strolls|shuffles|splashes) (?:over )?to /i, "$1 walks to "],
    [/^(\w+) (runs|walks|goes|hops) back to (?=\w)/i, "$1 $2 to "],
    [/^(\w+) comes back to (?=\w)/i, "$1 goes to "],
    [/^(\w+) (?:walks|runs|storms|marches) (?:off|away) (?:into|in) .+$/i, "$1 leaves"],
    [/^(\w+) (?:starts|begins) to (?:leave|go)$/i, "$1 turns back"],
    [/^(\w+) (?:opens|unlocks) (?:the |his |her |their )?(?:\w+_)?door$/i, "$1 opens the door"],
    [/^(\w+) (?:closes|shuts) (?:the |his |her |their )?(?:\w+_)?door$/i, "$1 closes the door"],
    [/^(\w+) (?:is (?:soaked|drenched|dripping|wet)|drips|gets (?:soaked|drenched|wet))(?: .*)?$/i, "$1 sweat drop"],
    [/^(\w+) (?:rubs (?:(?:his|her|their) )?arms|hugs (?:himself|herself|themselves)|wrings (?:(?:his|her|their) )?ears)$/i, "$1 shivers"],
    [/^(\w+) (?:flexes|puffs (?:out|up) (?:(?:his|her|their) )?chest|stands tall)$/i, "$1 thumps chest"],
    [/^(\w+) puffs (?:out |up )?(?:(?:his|her|their) )?cheeks$/i, "$1 pouts"],
    [/^(\w+) taps (?:(?:a|his|her|their) )?(?:foot|feet)$/i, "$1 crosses her arms"],
    [/^(\w+) rolls (?:(?:his|their) )?eyes$/i, "$1 rolls her eyes"],
    [/^(\w+) elbows /i, "$1 nudges "],
    [/^(\w+) (?:dries|wipes) (\w+)'s \w+$/i, "$1 pats $2"],
    [/^(\w+) stares in (?:disbelief|shock)$/i, "$1 surprised"],
    [/^(\w+) freezes mid[ -]?\w+$/i, "$1 freezes"],
    [/^(\w+) looks (\w+) of (?:himself|herself|themselves)$/i, "$1 $2"],
    [/^(\w+) looks up and down$/i, "$1 looks up"],
    [/^(\w+) watches (\w+)(?: (?:go|leave|walk away))?$/i, "$1 looks at $2"],
    [/^(\w+) calls (?:out )?(?:after|to) /i, "$1 waves at "],
    [/^(?:the )?umbrella (?:flips|turns|blows) inside[ -]out$/i, "umbrella flips"],
    [/^(?:the )?(?:wind (?:flips|catches) (?:the )?umbrella|umbrella (?:blows|flies) away)$/i, "umbrella flips"],
    [/^(\w+) chases (?:after )?(?:the )?umbrella$/i, "$1 leans in"],
    [/^(sound|music|screen)\s*:\s*/i, "$1 "],
    [/^sfx\b\s*:?\s*/i, "sound "],
    [/^sound effect\s*:?\s*/i, "sound "],
    [/^(?:play(?:s)? music|music (?:changes|switches) to)\s*:?\s*/i, "music "],
    [/^(?:(?:the )?confetti (?:falls|rains down|appears|bursts)|confetti everywhere)$/i, "screen confetti"],
    [/^(?:little )?hearts (?:appear|float(?: up)?)$/i, "screen hearts_float"],
    [/^(?:little )?sparkles (?:appear|burst)$/i, "screen sparkles"],
    [/^(\w+?)(?:'s)? eyes (?:widen|go wide|grow wide)$/i, "$1 surprised"],
    [/^(\w+?)(?:'s)? eyes (?:light up|sparkle|shine)$/i, "$1 excited"],
    [/^(\w+?)(?:'s)? ears (?:droop|drop|fall)$/i, "$1 droops"],
    [/^(\w+) sighs (?:with|in) relief$/i, "$1 happy"],
    [/^(\w+) claps (?:(?:his|her|their) )?(?:hands|paws)$/i, "$1 claps"],
    [/^(\w+ and \w+) both /i, "$1 "],
    [/^(\w+) (?:rushes|hurries|dashes) (?:over )?to /i, "$1 runs to "],
    [/^(\w+) (?:scratches|tilts) (?:(?:his|her|their) )?head$/i, "$1 confused"],
    [/^(\w+) (?:smells|sniffs) (?:at )?(?:the )?\w+$/i, "$1 leans in"],
    [/^(\w+) waves (?:goodbye|hello|bye) (?:to|at) /i, "$1 waves at "],
    [/^the (\w+) (glows|shakes|breaks|shrinks|grows|flips|fades)$/i, "$1 $2"],
    [/^(?:camera (?:zooms?|pushes?)(?: in)? (?:on|to)|close[ -]up(?: (?:of|on))?|show) (?:the )?/i, "big "],
    [/^(\w+) thought bubble(?: of)?\s*:?\s+/i, "$1 thinks of "],
    [/^(\w+) returns (?:(?:the|a) )?(\w+) to (\w+)$/i, "$1 gives $2 to $3"],
    [/^(\w+) (?:puts away|pockets) (?:(?:the|a|his|her|their) )?(\w+)$/i, "$1 hides $2"],
    [/^(\w+) puts (?:(?:the|a|his|her|their) )?(\w+) away$/i, "$1 hides $2"],
    [/^(\w+) gives (?:(?:the|a) )?(\w+) back to (\w+)$/i, "$1 gives $2 to $3"],
    [/^(\w+) hides from \w+$/i, "$1 backs away"],
    [/^(\w+) looks from \w+ to (?:(?:the|a) )?(\w+)$/i, "$1 looks at $2"],
    [/^(\w+) tries to reach (?:for )?.+$/i, "$1 leans in"],
    [/^(\w+) pretends to (?:sleep|be asleep)$/i, "$1 falls asleep"],
    [/^(?:the )?(cake|cup|candle|box|gift_box|balloon|egg|book|trophy|pie) (?:wobbles|flickers|trembles)$/i, "$1 shakes"],
    [/^(?:the )?(cookie|bread|cake|pie) crumbles$/i, "$1 breaks"],
    [/^(?:the )?lights? (?:go(?:es)? out|turns? off)$/i, "screen night_tint"],
    [/^(?:all (?:three|of them)|they (?:both|all)|both|all) /i, "everyone "],
    [/^(\w+)'s (?:jaw drops|mouth falls open)$/i, "$1 surprised"],
  ];
  const hit = rules.find(([re]) => re.test(t));
  return [hit ? t.replace(hit[0], hit[1]) : clause];
}

const EXTRA = / (?:together|happily|excitedly|sadly|slowly|quickly|nervously|proudly|quietly|gently|softly|carefully|angrily|shyly|suddenly|brightly|sheepishly)\b/gi;
const STARTED: Record<string, string> = Object.fromEntries([["dance", "dancing", "dances"], ["cry", "crying", "cries"], ["laugh", "laughing", "laughs"], ["jump", "jumping", "jumps"], ["wave", "waving", "waves"], ["clap", "clapping", "claps"], ["shiver", "shivering", "shivers"], ["smile", "smiling", "smiles"]].flatMap(([a, b, c]) => [[a!, c!], [b!, c!]]));

/** Feeling words with no face of their own -> the nearest face. "looks guilty", "is relieved", "looks guilty at the floor" all end up here. */
export const MORE_FACES: Record<string, string> = {
  guilty: "shy", ashamed: "shy", embarrassed: "shy", bashful: "shy", sheepish: "shy", relieved: "happy", glad: "happy", joyful: "happy", delighted: "happy", cheerful: "happy", content: "happy", beams: "happy",
  thrilled: "excited", eager: "excited", hopeful: "excited", amazed: "surprised", stunned: "surprised", startled: "surprised", astonished: "surprised", terrified: "scared", frightened: "scared", anxious: "scared", horrified: "scared",
  furious: "angry", annoyed: "angry", grumpy: "angry", jealous: "angry", frustrated: "angry", upset: "sad", hurt: "sad", lonely: "sad", disappointed: "sad", gloomy: "sad", sorry: "sad", miserable: "sad", pouting: "sad", frowning: "sad",
  heartbroken: "cry", tearful: "cry", sobbing: "cry", suspicious: "confused", thoughtful: "confused", unsure: "confused", dizzy: "confused", doubtful: "confused", serious: "determined", brave: "determined", stubborn: "determined", focused: "determined",
  bored: "sleepy", exhausted: "sleepy", sleeping: "sleepy", greedy: "mischievous", playful: "mischievous", cheeky: "mischievous", smirks: "smug", smirking: "smug", pleased: "smug", calm: "neutral", blushing: "shy", grinning: "mischievous",
};

const VERB = "(?:smiles|frowns|nods|waves|points|looks|gasps|cries|laughs|sits|stands|leaves|runs|walks|goes|hugs|takes|eats|gives|shows|holds|puts|opens|closes|covers|jumps|hops|bows|claps|shrugs|blushes|grins|winks|sighs|turns|leans|backs|drops|picks|reads|drinks|freezes|trembles|shivers|dances|spins|falls|faints|giggles|yawns|hides|throws|catches|pushes|pats|kneels|stares|smirks|beams|sneaks|hurries|rushes|pulls|chases|stretches)";
const JOIN = new RegExp(`(?:\\s*,\\s*(?:and\\s+|then\\s+)?|\\s+and\\s+then\\s+|\\s+and\\s+|\\s+then\\s+)(?=${VERB}\\b)`);

/** Small things a writer puts inside a spoken line as a direction: "(jumps)", "*sighs*". */
export const DIRECTION = /^(?:jumps|hops|sighs|laughs|giggles|gasps|cries|sobs|nods|waves|yawns|smiles|frowns|shrugs|claps|bows|blushes|winks|pouts|freezes|trembles|shivers|dances|spins|stretches|grins)$/i;

/** Takes the directions out of the spoken words, so they are not shown or timed as speech: what is left, how to say it, and what to SEE. */
export function directions(words: string): { said: string; how: string; moves: string[] } {
  const how: string[] = [], moves: string[] = [];
  const take = (inside: string) => { const x = inside.trim().replace(/[.!]+$/, ""); how.push(x); const v = x.split(/\s+/)[0]!; if (DIRECTION.test(v)) moves.push(v.toLowerCase()); return " "; };
  const said = words
    .replace(/\(([^()]*)\)|\[([^\[\]]*)\]/g, (_, a, b) => take(a ?? b))
    // a starred word is normally a BIG word; a motion at the very start or end of the line is a direction
    .replace(/^\s*\*([a-z]+)\*|\*([a-z]+)\*?\s*$/g, (all, a, b) => (DIRECTION.test(a ?? b) ? take(a ?? b) : all))
    .replace(/\s+/g, " ").trim();
  return { said, how: how.join(", "), moves };
}

/** "walks in and waves" is two instructions. Only splits before a verb, so "jumps up and down" and "a cookie and a key" stay whole. `other` answers "hugs her". */
export function twoMoves(rest: string, other?: string): string[] | undefined {
  const parts = rest.split(JOIN);
  if (parts.length < 2) return undefined;
  return parts.map(p => (other ? p.replace(/^(hugs|pats|pushes|chases|pulls|(?:looks|points|smiles|waves|bows|turns|runs|walks|goes|stares) (?:at|to)) (?:him|her|them)$/, `$1 ${other}`) : p));
}

/** "momo smiles, kiki waves" is one instruction each. A comma or full stop splits before "name word", "and" only before "name verb", and something must stand before it,
 *  so "momo and kiki hug" and "looks at kiki and lulu" stay whole. Words on a card are never cut. */
export function splitPeople(clause: string, names: string[]): string[] {
  if (!names.length || /^\s*(?:card|shout)\b/i.test(clause)) return [clause];
  const who = `(?:${names.map(n => n.replace(/[^\w ]/g, ".")).join("|")})`;
  return clause.split(new RegExp(`(?<=\\S\\s+\\S+?)(?:\\s*[,.]\\s*(?:(?:and|then)\\s+)?(?=${who}\\s+[a-z])|\\s+(?:and\\s+then|and|then|while)\\s+(?=${who}\\s+${VERB}\\b))`, "i"));
}

/** Too few silences: add them where a beat helps (before the ending, two thirds in, one third in). Returns the line numbers. Short test scripts are left alone. */
export function addPauses(lines: { pause?: number }[], have: number, min: number): number[] {
  const n = lines.length, out: number[] = [];
  if (n < 8) return out;
  for (const i of [n - 2, Math.round(n * 0.65), Math.round(n * 0.35)]) {
    if (have + out.length >= min) break;
    const l = lines[i - 1];
    if (l && !l.pause) { l.pause = 0.8; out.push(i); }
  }
  return out;
}

/** Words that tell a viewer time has passed. */
export const TIME_TOLD = /\b(later|tomorrow|tonight|yesterday|morning|noon|afternoon|evening|night|midnight|dawn|sunrise|sunset|bedtime|breakfast|lunch(?:time)?|dinner(?:time)?|weekend|(?:mon|tues|wednes|thurs|fri|satur|sun)day|next|after|soon|finally|eventually|at last|by now|seconds?|minutes?|hours?|days?|weeks?|months?|years?)\b/i;
const SKIES = ["day", "sunset", "night"];
type Jumpy = { from: string; timeOfDay: string; timeJump?: boolean; transitionOut?: string; onScreenText: { style: string }[] };

/** Scenes after a jump in time that nothing tells the viewer about: no words near it, no card, and the sky looks the same. (A white fade or card flip is a memory or another side, not a jump.) */
export function untoldJumps(scenes: Jumpy[], lines: { id: string; text: string }[]): number[] {
  return scenes.flatMap((s, i) => {
    const prev = scenes[i - 1];
    if (!prev || !s.timeJump || ["fade_white", "flip_card"].includes(prev.transitionOut ?? "")) return [];
    if (prev.timeOfDay !== s.timeOfDay && SKIES.includes(prev.timeOfDay) && SKIES.includes(s.timeOfDay)) return []; // the viewer sees it get dark or light
    const at = lines.findIndex(l => l.id === s.from);
    const told = lines.slice(Math.max(0, at - 1), at + 2).some(l => TIME_TOLD.test(l.text)) || s.onScreenText.some(o => o.style === "chapter");
    return told ? [] : [i];
  });
}

/** "she waves" = whoever the last instruction was about (else the one speaking). */
export const named = (clause: string, who: string | undefined) => (who ? clause.replace(/^\s*(?:he|she)\b/i, who) : clause);

/** "momo (crying): ..." gives momo that face. The first feeling word in the brackets counts; "not happy" is left alone. */
export function moodOf(how: string, faces: Record<string, string>, menu: readonly string[]): string | undefined {
  const words = how.toLowerCase().split(/[^a-z]+/);
  if (words.some(w => w === "not" || w === "no" || w === "never")) return undefined;
  for (const w of words) {
    const f = menu.includes(w) ? w : Object.prototype.hasOwnProperty.call(faces, w) ? faces[w] : undefined;
    if (f && f !== "neutral") return f;
  }
  return undefined;
}

/** Caption words in pages: a page ends with its sentence or at 4 words, a number stays with the word after it, and no word is left alone at the end of a sentence. */
export function captionPages(words: string[]): number[][] {
  const pages: number[][] = [];
  let page: number[] = [];
  const ends = (w: string) => /[.!?\u2026]["')*\u201d]*$/.test(w), number = (w: string) => /^\d+$/.test(w);
  words.forEach((w, i) => {
    page.push(i);
    const lastOne = i + 1 < words.length && ends(words[i + 1]!) && !ends(w);
    if (i === words.length - 1 || ends(w) || (page.length >= 4 && !number(w) && !lastOne)) { pages.push(page); page = []; }
  });
  return pages;
}
