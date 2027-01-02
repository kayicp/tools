// SCRIPT -> EPISODE JSON. The WAM writes words and what we SEE (prompts/src/story.md); this program does the staging, walking, hand-overs and sounds.
// Nothing in a script can block the video: an unknown thing becomes new:<name> (BUILD LIST), an unknown SEE goes on `wanted` (build it if buildable, else drop it). Pure: the page uses it.
import { toDigits, spokenCount } from "./numbers";
import * as M from "./menus";
import { AREAS } from "../../assets/src/backdrops/spots";
import { PACE } from "./pace";
import { editNotes } from "./edit";
import { showSpoken, seenIn, unshown } from "./shown";
import type { Spoken } from "./shown";
import { tintsOf } from "./tints";
import { directions, MORE_FACES, twoMoves, addPauses, untoldJumps, named, moodOf, splitPeople, reword } from "./phrasing";
import { lineSeconds } from "./timing";
import { SPEED } from "./world";
import { LOOK_WORDS, OPENABLE, STATES, parseState, parseAdj } from "./looks";
import type { Look } from "./looks";

export type Compiled = { num: number; episode?: any; notes: string[]; wanted: string[]; fix?: string[]; error?: string; lines?: { id: string; who: string; text: string; see: string[] }[] };
type Beat = { speaker: string; text: string; pause?: number; see: string[]; after: string[]; strong?: string[]; tone?: "whisper" | "shout"; mood?: string };
type RScene = { place: string; time: string; music: string; later: boolean; here: string[]; beats: Beat[]; trans?: string; carry?: boolean };
type Raw = { num: number; title: string; teaser: string; scenes: RScene[]; notes: string[]; guessed?: boolean };

/** Where characters stand by default, neighbours first, so they share the screen and can hand things over. */
const STAGE: Record<string, string[]> = {
  bakery_inside: ["counter", "display_case", "oven"], market: ["ledger_table", "cart", "wheel"],
  burrow_village: ["flower_cart", "well", "path"],
  park: ["park_bench", "picnic_blanket", "oak_tree"],
  home_living: ["sofa", "window", "table"],
};
/** a body motion that would look oddly silent gets a soft sound by itself */
const MOTION_SOUND: Record<string, string> = { jump: "boing", bounce: "boing", hop: "boing", fall_over: "thud", faint: "thud", slam_down: "thud", clap: "tap_tap", spin: "swish", somersault: "swish" };
const FACES: Record<string, string> = { ...MORE_FACES, mad: "angry", afraid: "scared", nervous: "scared", worried: "scared", shocked: "surprised", proud: "smug", cries: "cry", crying: "cry", laughs: "laugh", laughing: "laugh", puzzled: "confused", sneaky: "mischievous", tired: "sleepy", loving: "love", smiles: "happy", smiling: "happy", grins: "mischievous", frowns: "sad", gasps: "surprised", blushes: "shy", giggles: "laugh", yawns: "sleepy", winks: "mischievous", sobs: "cry", pouts: "sad", freezes: "surprised", cheers: "excited" };
const MOVES: Record<string, string> = { somersaults: "somersault", "jolts back": "jolt_back", "slams down": "slam_down", "floats up": "float_up", "highs five": "high_five", idles: "idle", shouts: "bounce", yells: "bounce", trips: "fall_over", slips: "fall_over", "turns around": "spin", sighs: "droop", celebrates: "dance", jumps: "jump", hops: "hop", bounces: "bounce", spins: "spin", nods: "nod", "shakes head": "shake_head", "shakes her head": "shake_head", "shakes his head": "shake_head", waves: "wave", points: "point", shivers: "shiver", trembles: "tremble", dances: "dance", "falls over": "fall_over", falls: "fall_over", faints: "faint", droops: "droop", slumps: "droop", "leans in": "lean_in", "backs away": "back_away", "steps back": "back_away", "looks left": "look_left", "looks right": "look_right", sits: "sit", "sits down": "sit", "stands up": "idle", "gets up": "idle", "sits up": "sit", bows: "bow", claps: "clap", shrugs: "shrug", stretches: "stretch", "looks up": "look_up", "thumps chest": "thump_chest", "thumps his chest": "thump_chest", "thumps her chest": "thump_chest" };
const FACE_SOUND: Record<string, string> = { surprised: "pop", laugh: "giggle_tinkle", excited: "sparkle" };

// DOORS. You are inside these; leaving them goes through their door, not off the side of the picture.
const INDOOR = ["bakery_inside", "home_living"];
/** "place:door" -> the backdrop behind that door. */
const LEADS: Record<string, string> = { "market:bakery_door": "bakery_inside", "burrow_village:bakery_door": "bakery_inside", "burrow_village:house_door": "home_living" };
const ARRIVES = /^(enters|comes in|comes back|comes out|returns|arrives|walks in|runs in|sneaks in)\b/;
const GOING = "(?:goes|walks|runs|hops|sneaks|creeps|steps|slips|hurries|rushes|heads)(?:\\s+back)?";
/** "goes into the bakery" -> "the bakery". Undefined when the sentence is not about going through a door. */
function through(rest: string): string | undefined {
  let m: RegExpMatchArray | null;
  if ((m = rest.match(new RegExp(`^${GOING}\\s+(into|inside|through|in(?=\\s))(?:\\s+(.+))?$`)))) return m[2] ?? (m[1] === "inside" ? "inside" : "door");
  if (/^(?:goes|heads|steps|slips)(?:\s+back)?\s+in$/.test(rest)) return "inside"; // "walks in" alone is an arrival, not this
  if ((m = rest.match(new RegExp(`^${GOING}\\s+(home|outside)$`)))) return m[1]!;
  return rest.match(/^enters\s+(?!from\b|by\b|with\b|in\b)(.+)$/)?.[1];
}
/** The door of this place that a phrase means ("the bakery", "the shop", "inside"). */
function doorFor(phrase: string, backdrop: string): string | undefined {
  const doors = AREAS[backdrop]?.spots.filter(s => s.kind === "door").map(s => s.name) ?? [];
  const w = slug(phrase.trim().replace(/^(the|a|an|her|his|their)\s+/i, ""));
  if (doors.includes(w)) return w;
  const out = doors.find(d => d === "street_door" || d === "front_door");
  const pick: (string | undefined)[] = /^(bakery|bakers|bakery_shop|bread_shop|shop|store)(_door)?$/.test(w) ? ["bakery_door"]
    : /^kitchen(_door)?$/.test(w) ? ["kitchen_door"]
    : /^(house|home)(_door)?$/.test(w) ? ["house_door"]
    : /^(outside|outdoors|street)$/.test(w) ? [out]
    : /^(door|doorway)$/.test(w) ? [out, "bakery_door", "house_door"]
    : /^(inside|in)$/.test(w) && !out ? ["bakery_door", "house_door"] : []; // already indoors: "goes inside" must not take them out
  return pick.find((d): d is string => !!d && doors.includes(d));
}
/** A scene that names a place the SERIES JSON forgot ("SCENE: bakery"). */
function backdropFor(place: string): string | undefined {
  const w = slug(place);
  return /baker|bread_shop/.test(w) ? "bakery_inside" : /market/.test(w) ? "market" : /village|street/.test(w) ? "burrow_village" : /park/.test(w) ? "park" : /home|house|bedroom|living/.test(w) ? "home_living" : undefined;
}

/** Under these tracks a moment is meant to be quiet: no bright end sting (a sad ending stays sad). */
const QUIET_MUSIC = ["tender_sad", "uneasy_drone", "silence"];

const LOOK_SOUND: Partial<Record<Look, string>> = { broken: "thud", glowing: "shimmer_chime", tiny: "boing", huge: "boing", open: "shimmer_chime" };
const CHANGE = new RegExp(`^(?:(?:big|the|a)\\s+)*(.+?)\\s+(${Object.keys(LOOK_WORDS).join("|")})$`);
/** "3 coin" / "three coins" -> that many of the thing (2 to 5), so a price or a loss can be counted on screen. */
const counted = (s: string): { name: string; count?: number } => {
  const m = s.replace(/^(the|a|an|his|her|their|its|my|your)\s+/i, "").match(/^([2-5]|two|three|four|five)\s+(.+)$/i);
  return m ? { name: m[2]!, count: Number(m[1]) || ["two", "three", "four", "five"].indexOf(m[1]!.toLowerCase()) + 2 } : { name: s };
};

/** What a writer calls a piece of clothing -> the accessory that is drawn. */
const WEAR: Record<string, string> = { hat: "sun_hat", "sun hat": "sun_hat", "top hat": "top_hat", crown: "crown", "flower crown": "flower_crown", bow: "bow_red", "red bow": "bow_red", "blue bow": "bow_blue",
  bandana: "bandana", glasses: "glasses_round", sunglasses: "glasses_sun", scarf: "scarf_red", "red scarf": "scarf_red", "blue scarf": "scarf_blue",
  bowtie: "bowtie", necklace: "necklace", apron: "apron", cape: "cape", backpack: "backpack" }; // only what assets/ really draws (implemented.ts)
const WEAR_WORDS = Object.keys(WEAR).sort((a, b) => b.length - a.length).map(w => w.replace(" ", "[ _]")).join("|");
/** Everyday wording a writer uses around a move. Without this "takes a bow" picked up a thing called bow, and "nods slowly" was not understood. */
const ADVERB = /\s+(?:slowly|quickly|quietly|happily|sadly|softly|loudly|gently|carefully|suddenly|excitedly|nervously|angrily|proudly|shyly|sleepily|again|tightly|warmly|tearfully|calmly|firmly|widely|brightly|sweetly)$/;
const IDIOMS: [RegExp, string][] = [
  [/^kneels(?: down)?$/, "sits"], [/^ducks(?: down)?$/, "droops"], [/^tickles (?!the\b)\w+$/, "leans in"], [/^rolls (?:his|her|their) eyes$/, "smug"], [/^crosses (?:his|her|their) arms$/, "pouts"],
  [/^takes a (?:little |deep )?bow$/, "bows"], [/^takes a (?:little |short )?nap$/, "naps"], [/^takes a seat$/, "sits"], [/^takes a step back$/, "steps back"],
  [/^takes a step (?:closer|forward)$/, "leans in"], [/^takes a (?:moment|pause)$/, "waits"], [/^turns back$/, "turns around"],
  [/^takes a (?:little |small )?sip(?: of .+)?$/, "drinks"], // used to invent a thing called sip
  [/^(?:takes|pulls) (?!out\b)(.+?) (?:out of|from) (?:(?:his|her|their|the|a) )?(?:pocket|bag|apron|backpack)$/, "takes out $1"], // used to invent a thing called pocket
  [/^takes a (?:closer )?look(?: at .+)?$/, "leans in"], [/^(?:takes a (?:deep |big )?breath|lets out a (?:long |big )?sigh)$/, "sighs"],
  [/^(?:jumps|hops) (?:up|for joy)$/, "jumps"], [/^nods (?:his|her|their) head$/, "nods"],
  // high five, said the long way
  [/^(?:gives|hands) (\w+) a (?:big )?high[ -]?five$/, "high fives $1"], [/^gives (?:a )?(?:big )?high[ -]?five to (?:the )?(\w+)$/, "high fives $1"],
  // one friend to another ("gives kiki a hug" used to invent a thing called hug)
  [/^(?:gives|hands) (\w+) a (?:big |tight |warm )?(?:hug|kiss)$/, "hugs $1"], [/^kisses (\w+)$/, "hugs $1"],
  [/^(?:gives|hands) (\w+) a (?:big |warm |little )?(?:smile|look)$/, "looks at $1"], [/^gives a (?:little |small )?(nod|shrug|wave|bow)$/, "$1s"],
  [/^(?:shakes|grabs|squeezes) \w+(?:'|\u2019)s (?:hand|paw)$/, "leans in"],
  // nobody can face the viewer (side view), and tapping a thing is drawn like reading it
  [/^(winks|grins|smiles|waves) (?:at|to) (?:the )?(?:camera|viewer|audience)$/, "$1"], [/^(?:turns|looks|faces|stares|glances)(?: (?:to|at|toward|towards))? (?:the )?(?:camera|viewer|audience)$/, "waits"],
  [/^(?:taps|types on|presses)(?: on)? (?:(?:the|a|his|her|their) )?(calculator|phone|clock)$/, "reads $1"],
  // the nearest thing the app can show
  [/^(?:reaches (?:for|out)|sniffs|peeks|searches)\b.*$/, "leans in"],
  [/^(?:tiptoes|creeps up) (to .+)$/, "sneaks $1"], [/^(?:rushes|hurries) (to .+)$/, "runs $1"], [/^heads (?:back )?(to .+)$/, "walks $1"],
  [/^(?:stands (?:by|next to|beside)|moves (?:closer )?to|steps closer to|follows) (.+)$/, "walks to $1"],
  [/^(?:holds|keeps|puts) (?!(?:his|her|their) )(.+?) behind (?:(?:his|her|their|the) )?back$/, "hides $1"], [/^waters (?:(?:the|a|her|his|their) )?(?:plants?|flowers|garden)$/, "waters flower"],
  [/^sits (?:down )?(?:next to|beside) .+$/, "sits"], [/^hides behind (?!(?:his|her|their) back)(.+)$/, "sneaks to $1"],
  [/^(?:starts (?:to cry|crying)|bursts into tears)$/, "cries"], [/^(?:stops crying|calms down|wakes up)$/, "neutral"], [/^panics$/, "scared"], [/^(smiles|waves|bows|nods|laughs|winks|grins) back$/, "$1"],
  [/^(?:stomps(?: (?:his|her|their) (?:foot|feet))?|glares(?: at .+)?)$/, "angry"], [/^(?:wonders|raises an eyebrow|scratches (?:his|her|their) head)$/, "confused"],
  // plain ways of saying something the app already draws
  [/^falls down$/, "falls"], [/^trips over(?: .+)?$/, "trips"], [/^(?:trembles?|shakes?) (?:with|in) (?:fear|fright)$/, "trembles"], [/^(?:moves|comes|scoots) closer$/, "leans in"], [/^whispers (?:something )?to \w+$/, "leans in"],
  [/^(smiles|grins) (?:\w+ly )?at \w+$/, "$1"], [/^has an idea$/, "gasps"], [/^(?:does nothing|long pause|silence)$/, "waits"],
  [/^splits (?!up\b)(.+?)(?: with \w+)?(?: in (?:two|half))?$/, "breaks $1"], // "in two" is how the app draws a broken thing
  // from the phrase probe: only the close matches. What has no close move stays unknown, so it is still reported
  [/^(?:looks down|stares|steps closer)$/, "leans in"],
  [/^(?:looks away|turns away)$/, "looks left"], [/^looks up at (?:the )?(?:sky|stars|moon|clouds|ceiling)$/, "looks up"], [/^stretches (?:(?:his|her|their) (?:arms|paws)|and yawns)$/, "stretches"], [/^blinks$/, "neutral"], [/^thinks$/, "confused"], [/^wipes (?:a|the|his|her|their) tears?(?: away)?$/, "cries"],
  [/^offers (?!to\b)(?:(?:the|a|his|her|their) )?(\w+)$/, "holds up $1"],
  [/^hangs (?:his|her|their) head$/, "droops"], [/^claps (?:his|her|their) (?:hands|paws)$/, "claps"], [/^waves (?:goodbye|back|hello)$/, "waves"], [/^looks around$/, "looks left"],
  [/^picks (?!up\b)(.+) up$/, "picks up $1"], [/^lifts (?:up )?(?!.*\b(?:out of|from)\b)(.+)$/, "holds up $1"],
  [/^shares (?!.*(?:pie|cake|bread|cookie|banana|apple|fish|ice.?cream)\b)(.+) with (\w+)$/, "gives $1 to $2"], [/^counts ((?:[2-5]|two|three|four|five) .+)$/, "shows $1"],
  [/^(?:takes a bite (?:of|out of)|tastes) (.+)$/, "eats $1"],
  // third batch: longer ways to say a move that exists
  [/^(?:jumps|hops) up and down$/, "bounces"], [/^(?:jumps|hops) with joy$/, "jumps"], [/^spins around$/, "spins"], [/^shakes? with (?:fear|fright)$/, "trembles"],
  [/^claps for (?!the\b)\w+$/, "claps"], [/^laughs? out loud$/, "laughs"], [/^bows (?:his|her|their) head$/, "droops"], [/^stands (?:very )?still$/, "waits"],
  // second batch from the phrase probe (2026-12-26)
  [/^(?:jumps|leaps) back$/, "jolt back"], [/^freezes (?:in place|solid|up)$/, "freezes"], [/^holds (?:his|her|their) breath$/, "scared"],
  [/^(?:pats|rubs) (?:his|her|their) (?:tummy|belly)$/, "happy"], [/^closes (?:his|her|their) eyes$/, "sleepy"],
  [/^falls (?:down )?(?:to|on) (?:his|her|their) knees$/, "sits"], // used to tip over flat on the back
  [/^counts (?:(?:the|his|her|their) )?(coins?)$/, "shows $1"],
  // fourth batch (2026-12-27): flourishes around a move the app already has
  [/^nods (?:yes|in agreement)$/, "nods"], [/^shakes (?:(?:his|her|their) )?head no$/, "shakes head"],
  [/^(?:jaw drops|does a double take)$/, "surprised"], [/^'s jaw drops$/, "surprised"],
  [/^(?:facepalms|face[- ]palms)$/, "covers eyes"], [/^(?:sighs deeply|lets out a sigh)$/, "sighs"], [/^grins (?:from )?ear to ear$/, "grins"],
  [/^shrugs (?:his|her|their) shoulders$/, "shrugs"], [/^(?:does|breaks into) a (?:little |happy |silly |victory )*dance$/, "dances"],
  [/^throws (?:his|her|their) (?:arms|paws) (?:up|in the air)$/, "cheers"], [/^(?:sniffles|wipes (?:his|her|their) eyes)$/, "sad"],
  [/^rubs (?:his|her|their) eyes$/, "sleepy"], [/^(?:dozes off|naps|snores)$/, "falls asleep"], [/^wakes (?:up )?with a (?:start|jolt)$/, "jolt back"],
  [/^(?:flops|climbs) (?:on|onto|into|in) (?:the )?bed$/, "lies down"], [/^curls up$/, "lies down"], [/^gets out of bed$/, "gets up"],
  [/^crouches(?: down)? behind (.+)$/, "sneaks to $1"], [/^(?:walks up|goes back|returns) to (?!the (?:room|story)\b)(.+)$/, "walks to $1"], [/^heads for (.+)$/, "walks to $1"],
  [/^(?:comes through|enters through) (.+)$/, "enters from $1"], [/^storms off$/, "runs off"],
  [/^(?:examines|studies) (?:(?:the|a|his|her|their) )?(map|letter|book)$/, "reads $1"], [/^scribbles (?:on|in) (?:(?:the|a|his|her|their) )?(letter|book)$/, "writes $1"],
  [/^(?:presents|reveals) (?!that\b)(.+)$/, "shows $1"], [/^(?:nudges|pokes|leans on) \w+$/, "leans in"], [/^sneaks up (?:behind|on) (\w+)$/, "sneaks to $1"],
  [/^(?:eyes|stares (?:hungrily )?at) ((?:(?:the|a) )?\w+)(?: hungrily)?$/, "looks at $1"], [/^looks (?:under|behind|through|inside) .+$/, "leans in"],
  [/^(?:puffs (?:out )?(?:his|her|their) cheeks|stamps (?:(?:his|her|their) )?(?:foot|feet))$/, "pouts"], [/^(?:wags a finger|wags (?:his|her|their) finger)$/, "points"],
  [/^(?:gives (?:a )?thumbs[- ]up|salutes)$/, "nods"], [/^gulps$/, "nervous"], [/^sweats(?: nervously)?$/, "sweat drop"], [/^blushes deeply$/, "blushes"],
  [/^beams with pride$/, "proud"], [/^jumps in surprise$/, "jolt back"],
  // fifth batch (wordings that did nothing)
  [/^gasps (?:in|with) (?:surprise|shock)$/, "gasps"], [/^thinks(?: (?:hard|carefully|deeply))$/, "confused"], [/^(?:runs|rushes|hurries|dashes) out(?: (?:of )?(?:the )?(?:door|house|room))?$/, "leaves"], [/^(?:sneezes|coughs)$/, "jolt back"],
  [/^nods (?:happily|eagerly|proudly)$/, "nods"], [/^shivers (?:in|from|with) (?:the )?cold$/, "shivers"], [/^wags (?:his|her|their) tail$/, "happy"],
  [/^kisses (\w+) on (?:the )?\w+$/, "hugs $1"], [/^falls (?:down )?(?:on|to|onto) the (?:floor|ground)$/, "falls"],
  [/^rolls (?:around )?on the (?:floor|ground)(?: laughing)?$/, "laughs"], [/^spins (?:around )?with joy$/, "spins"],
  [/^blows on (?:(?:the|his|her|their) )?(?:soup|tea|cocoa)$/, "leans in"], [/^snuggles (?:up )?under (?:the|a|his|her) blanket$/, "lies down"],
  [/^shakes (?:off )?(?:the )?(?:water|rain|snow)(?: off)?$/, "shivers"],
  [/^looks (?:around )?for (?:(?:the|a|his|her|their) )?\w+$/, "looks left"],
];

/** "they go", "momo and kiki leave": each of them then "goes", "leaves". Without this only verbs that happen to be a menu name worked. */
const forOne = (what: string): string => what
  .replace(/^(go|walk|run|hop|sneak|creep|step|come|leave|enter|exit|look|turn|sit|stand|point|clap|wave|cheer|shake|nod|start|open|take|hold|fall|lean|back|sing|hum|dig|jump|freeze|cover)\b/, v => (v === "go" ? "goes" : `${v}s`))
  .replace(/\btheir heads\b/, "their head");
const plainly = (rest: string): string => {
  const t = rest.replace(/^(?:(?:then|suddenly)\s+)+/, "").replace(/^((?:is|looks|feels) )?(?:very|so|really|a bit|a little) /, "$1").replace(ADVERB, "");
  const hit = IDIOMS.find(([re]) => re.test(t));
  return hit ? t.replace(hit[0], hit[1]) : t;
};

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
/** Words a writer uses for a transition that is named otherwise in the menu. An unknown word used to be dropped without a sound. */
const TRANS_WORDS: Record<string, string> = { fade: "fade_black", fade_out: "fade_black", fade_to_black: "fade_black", black_fade: "fade_black", fade_to_white: "fade_white", white_fade: "fade_white", hard_cut: "cut", jump_cut: "cut", timeskip: "time_skip", time_jump: "time_skip", whip: "whip_pan", zoom: "zoom_through", flip: "flip_card", pop: "pop_wipe", wipe: "pop_wipe", star: "star_wipe", slide: "slide_left" };
const PLAIN_TRANSITIONS = ["cut", "fade_black", "time_skip"];
const has = (xs: readonly string[], x: string) => xs.includes(x);
// Models decorate headings and lines: **bold**, ## , === EPISODE 1 ===, [SEE: ...], (SEE: ...). All of that is noise here.
const clean = (l: string) => l.replace(/\uff1a/g, ":").replace(/^[\s>#*\-•|_]*(?:(?:\p{Extended_Pictographic}|[\u2190-\u21ff\u25a0-\u25ff\uFE0F\u200D])\s*)+/u, "").replace(/^\s*\{(\s*(?:SEE|PAUSE)\b.*?)\}?\s*$/i, "$1").replace(/^(\s*\|?\s*(?:SEE|PAUSE))\s*\|/i, "$1: ").replace(/\*\*|__|`/g, "").replace(/^[\s>#*\-•|_]+/, "").replace(/[\s*_|]+$/, "").replace(/^\[(.*)\]$/, "$1").replace(/^\((.*)\)$/, "$1").trim();
/** The episode number a line starts ("## **EPISODE 2: Title**" -> 2), else undefined. */
export const headingNum = (line: string): number | undefined => {
  const m = line.replace(/[*#>_`]/g, "").trim().match(HEADING);
  if (!m) return undefined;
  return Number(m[1]) || ["one", "two", "three", "four", "five", "six", "seven", "eight"].indexOf(m[1]!.toLowerCase()) + 1;
};
const HEADING = /^(?:=+\s*|\[\s*)?(?:HANDOFF START:\s*)?(?:EPISODE|EP|PART(?=\s*\d+\s*(?:[:—–|\-=]|$)))\.?\s*#?\s*(\d+|one|two|three|four|five|six|seven|eight)\b(.*)$/i;
const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight"];
const OPENER = /^(SCENE|SETTING|LATER)\b\s*(?:\d+\s*)?[:\-–—.]?\s*(.*)$/i;
const bare = (w: string) => w.toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, "");

/** Other words for a thing that is drawn. */
const SAME: Record<string, string> = { sandcastle: "sand_castle", "sand castle": "sand_castle", castle: "sand_castle", loaf: "bread", bun: "bread", muffin: "cake", cupcake: "cake", donut: "cookie", biscuit: "cookie", coffee: "cup", tea: "cup", cocoa: "cup", note: "letter", envelope: "letter", card: "letter", money: "coin", penny: "coin", purse: "coin_bag", wallet: "coin_bag", jewel: "gem", diamond: "gem", treasure: "gem", watch: "clock", torch: "flashlight", torchlight: "flashlight", lantern: "flashlight", rose: "flower", daisy: "flower", pencil: "pen", medal: "trophy", prize: "trophy", lock: "padlock", icecream: "ice_cream", gift: "gift_box", present: "gift_box", parcel: "box", package: "box", mug: "cup", teacup: "cup", telephone: "phone", cellphone: "phone", smartphone: "phone", storybook: "book", notebook: "book", diary: "book" };
/** Words a writer uses for the one home room. */
const HOMES = ["home", "house", "home_bedroom", "bedroom", "living_room", "home_room"];
/** "the honey jar" -> jar. A thing with no art -> new:<name> (BUILD LIST). */
function thing(raw: string): string {
  const s = slug(raw.trim().replace(/^(the|a|an|his|her|their|its|my|your|some)\s+/i, "").replace(/^new[:_]\s*/i, ""));
  const last = s.split("_").pop() ?? s;
  if (SAME[last]) return SAME[last]!;
  for (const c of [s, `${s}s`, s.replace(/s$/, ""), last, `${last}s`, last.replace(/s$/, "")]) if (has(M.PROPS, c)) return c;
  return `new:${s || "thing"}`;
}

export const isScript = (text: string) => /\b(SCENE|SEE|EPISODE|TEASER|narrator)\b/i.test(text);

/** The layout of a paste with every story word blanked, so it can be sent to the builder. */
export function shape(text: string): string {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(l => l && !/^["{}\]]/.test(l));
  const mask = (l: string) => "   " + l.replace(/\p{L}+/gu, w => (/^(EPISODE|EP|PLAN|SCENE|LATER|HERE|SEE|PAUSE|TEASER|END|POST|SEASON|NEW|THINGS|SERIES|JSON|narrator)$/i.test(w) ? w : "x")).slice(0, 70);
  return [...lines.slice(0, 20).map(mask), "   ...", ...lines.slice(-5).map(mask)].join("\n");
}

const NOT_NAMES = /^(see|we see|scene|setting|later|here|teaser|title|pause|beat|beats|want|at risk|sound|sound off|music|visual|visuals|action|show|on screen|caption|hashtags|pinned comment|cover text|so far|ending|weakness|story|idea|premise|cast|arc|tone|note|notes|example|looks|for|plan|post|episode|the rule|the weakness)$/i;

/** A series that always works: the WAM's SERIES JSON with every bad field replaced, plus anyone who speaks in the script but is missing from it. */
export function usableSeries(raw: any, text: string): { series: any; notes: string[] } {
  const notes: string[] = [], tints = ["snow_white", "caramel", "silver", "lavender", "mint", "bubblegum_pink"];
  const arr = (x: any): any[] => (Array.isArray(x) ? x : []);
  const str = (v: unknown, d: string) => (typeof v === "string" && v.trim() ? v.trim() : d);
  const fresh = (v: unknown) => typeof v === "string" && /^new[:_]/.test(v);
  const from = (v: unknown, menu: readonly string[], d: string) => (typeof v === "string" && has(menu, v) ? v : d);
  const title = (id: string) => id.charAt(0).toUpperCase() + id.slice(1).replace(/_/g, " ");
  const member = (c: any, i: number) => {
    const id = slug(str(c?.id, str(c?.displayName, `friend${i + 1}`))) || `friend${i + 1}`;
    const accessories: Record<string, string> = {};
    for (const [slot, menu] of Object.entries(M.ACCESSORIES)) { const v = c?.accessories?.[slot]; if (typeof v === "string" && (has(menu, v) || fresh(v))) accessories[slot] = v; }
    const held = c?.accessories?.held ?? c?.held; // writers often put it beside "accessories" instead of inside
    if (typeof held === "string" && held) accessories.held = held;
    return {
      id, displayName: str(c?.displayName, title(id)), species: fresh(c?.species) ? c.species : from(c?.species, M.SPECIES, "bunny"),
      colors: { main: from(c?.colors?.main, M.COLORS, tints[i % tints.length]!), belly: from(c?.colors?.belly, M.COLORS, "cream"), accent: from(c?.colors?.accent, M.COLORS, "sky_blue") },
      accessories, traits: arr(c?.traits).filter(x => typeof x === "string"), speechTag: str(c?.speechTag, title(id)),
    };
  };
  if (!arr(raw?.cast).length) notes.push("No readable SERIES JSON, so stand-in characters are used (all bunnies).");
  const cast: any[] = arr(raw?.cast).slice(0, 6).map(member);
  const known = new Set<string>(cast.flatMap(c => [c.id, c.displayName.toLowerCase(), c.displayName.toLowerCase().replace(/^the\s+/, "")]));
  const spoken = new Map<string, number>();
  let on = false;
  for (const line of text.split(/\r?\n/)) {
    const l = clean(line);
    if (HEADING.test(l) || OPENER.test(l) || /^TEASER\b/i.test(l)) on = true;
    const m = on && !l.includes("->") ? l.match(/^([A-Za-z][A-Za-z'-]{0,20}(?: [A-Za-z][A-Za-z'-]{0,20})?)\s*(?:\([^)]*\))?\s*:\s*\S/) : null;
    const who = m?.[1]!.toLowerCase();
    if (who && who !== "narrator" && !NOT_NAMES.test(who)) spoken.set(who, (spoken.get(who) ?? 0) + 1);
  }
  for (const [who, n] of spoken) if (!known.has(who) && n >= (arr(raw?.cast).length ? 3 : 2) && cast.length < 6) {
    cast.push(member({ id: slug(who), displayName: title(who) }, cast.length));
    if (arr(raw?.cast).length) notes.push(`"${title(who)}" speaks but is not in the SERIES JSON: added as a bunny.`);
  }
  while (cast.length < 2) cast.push(member({}, cast.length));
  const locations: any[] = arr(raw?.locations).map((l, i) => ({
    id: slug(str(l?.id, str(l?.backdrop, `place${i + 1}`))), backdrop: fresh(l?.backdrop) ? l.backdrop : HOMES.includes(l?.backdrop) ? "home_living" : from(l?.backdrop, M.BACKDROPS, "bakery_inside"), label: str(l?.label, ""),
  }));
  if (!locations.length) {
    locations.push({ id: "bakery", backdrop: "bakery_inside", label: "" });
    for (const b of ["market", "burrow_village", "home_living"]) if (text.includes(b)) locations.push({ id: b, backdrop: b, label: "" });
  }
  const s = raw?.series ?? {}, name = str(s.title, "My Series");
  return {
    notes,
    series: {
      schemaVersion: "1.0",
      series: {
        title: name, slug: slug(str(s.slug, name)).replace(/_/g, "-") || "series", logline: str(s.logline, ""), handle: str(s.handle, "@example"),
        captionStyle: from(s.captionStyle, M.CAPTION_STYLES, "bouncy_pop"),
        themeColors: { primary: from(s.themeColors?.primary, M.COLORS, "sunset_orange"), accent: from(s.themeColors?.accent, M.COLORS, "sky_blue") },
      },
      cast, locations,
    },
  };
}

/** The WAM's NEW THINGS blocks, "name | LOOKS: ... | FOR: ...": whoever builds them has never read the story. Keyed by the name; a later copy wins. */
export function newThings(text: string): Map<string, string> {
  const out = new Map<string, string>();
  let on = false;
  for (const raw of text.split(/\r?\n/)) {
    const l = clean(raw);
    if (/^=+\s*NEW THINGS/i.test(l)) on = true;
    else if (/^(=|EPISODE\b|PLAN\b)/i.test(l)) on = false;
    else if (on && l.includes("|")) {
      const [name = "", ...rest] = l.replace(/^\|\s*/, "").split("|");
      const key = slug(name.replace(/^\s*new[:_]/i, ""));
      if (key) out.set(key, rest.join("|").trim());
    }
  }
  return out;
}

/** A reply copied from a rendered view can arrive with lines glued together: cut before every keyword and every "name:". */
function unglue(text: string, names: Map<string, string>): string {
  const who = ["narrator", ...names.keys()].map(n => n.replace(/[^\w ]/g, ".")).join("|");
  return text
    .replace(/([^\s{])(?<!\bWE)[ \t]*[\[({]?[ \t]*(?=(?:SEE|SCENE|LATER|HERE|TEASER):)/g, "$1\n")
    .replace(/(\S)[ \t]+(?=PAUSE[ \t]+\d)/g, "$1\n")
    .replace(/([.!?"\u201d])[ \t]+(?=EPISODE[ \t]+\d)/g, "$1\n")
    .replace(new RegExp(`([a-z0-9_.!?"'\\u2019\\u201d)\\]])[ \\t]+(?=(?:${who}):[ \\t])`, "gi"), "$1\n");
}

/** Words a writer uses for a time of day or a mood of music that are not the menu names. */
const TIME_WORDS: [RegExp, string][] = [[/^(?:evening|dusk|golden hour)$/i, "sunset"], [/^(?:midnight|late night|bedtime)$/i, "night"], [/^(?:rain|raining)$/i, "rainy"], [/^(?:morning|noon|afternoon|daytime)$/i, "day"]];
const MUSIC_WORDS: [RegExp, string][] = [[/\b(?:sad|tender)\b/i, "tender_sad"], [/\b(?:sneaky|sneaking)\b/i, "sneaky_creeping"], [/\b(?:tense|uneasy|scary|spooky)\b/i, "uneasy_drone"], [/\b(?:triumphant|victory)\b/i, "triumphant_bright"],
  [/\b(?:hopeful)\b/i, "hopeful_march"], [/\b(?:playful|funny|quirky)\b/i, "quirky_playful"], [/\b(?:happy|bouncy|cheerful|upbeat)\b/i, "bouncy_happy"], [/\b(?:cozy|cosy|calm|gentle|soft)\b/i, "cozy_slow"]];

/** Reads the scripts out of a reply. A heading helps but is not needed: a SCENE line or a character's line starts an episode too. */
function read(text: string, names: Map<string, string>): Raw[] {
  const out: Raw[] = [];
  let ep = undefined as Raw | undefined, sc = undefined as RScene | undefined, beat = undefined as Beat | undefined;
  let afterPause = false, early: string[] = [], pending = undefined as number | undefined, waiting = "";
  const open = (num: number, title: string, guessed: boolean): Raw => {
    const e: Raw = { num, title, teaser: "", scenes: [], notes: [], guessed };
    out.push(e); ep = e; sc = undefined; beat = undefined; early = []; waiting = ""; pending = undefined;
    return e;
  };
  const ensure = (): Raw => ep ?? open(pending ?? Math.max(0, ...out.map(e => e.num)) + 1, "", true);
  const scene = (head: string, later: boolean): RScene => {
    // place first; the rest are told apart by their names, so a missing one does not shift the others ("bakery | tender_sad" used to lose the music)
    const [place = "", ...rest] = head.split(/[|,—–()]|\s[\/-]\s|\s+at\s+(?=(?:night|dawn|dusk|sunset|sunrise|morning|noon|evening)\b)/i).map(x => x.trim()).filter((x, i) => i === 0 || x !== ""); // "park | night", and the same with commas, dashes or slashes
    const pick = (menu: readonly string[]) => rest.map(slug).find(x => has(menu, x)) ?? "";
    const trans = rest.map(x => slug(x).replace(/^transition_/, "")).map(x => TRANS_WORDS[x] ?? x).find(x => has(M.TRANSITIONS, x)) ?? "";
    const like = (table: [RegExp, string][]) => table.find(([re]) => rest.some(x => re.test(x)))?.[1] ?? "";
    const s: RScene = { place, time: pick(M.TIME_OF_DAY) || like(TIME_WORDS), music: pick(M.MUSIC) || like(MUSIC_WORDS), trans, later, here: [], beats: [] };
    ep!.scenes.push(s); beat = undefined; afterPause = false; waiting = "";
    return s;
  };
  const say = (speaker: string, raw: string, note = "") => {
    const d = directions(raw), words = d.said.replace(/\s*[\p{Extended_Pictographic}\uFE0F\u200D]+/gu, "").trim(), // (an emoji is not read aloud)
      how = [note, d.how].filter(Boolean).join(", ");
    const moves = speaker === "narrator" ? [] : d.moves.map(v => `${speaker} ${v}`);
    if (!/[\p{L}\p{N}]/u.test(words)) { see(moves.join(";")); return; } // only a direction, nothing said
    const s = sc ?? scene("", false);
    sc = s;
    // *word* = the writer wants that word big
    const strong = [...words.matchAll(/\*([\p{L}\p{N}'\u2019]+)/gu)].map(x => x[1]!);
    const tone = /whisper|quiet|hush|tiny voice|under (his|her) breath/i.test(how) ? "whisper" : /shout|yell|scream|roar/i.test(how) ? "shout" : undefined;
    beat = { speaker, tone, mood: moodOf(how, FACES, M.EXPRESSIONS), text: words.replace(/\*/g, "").trim().replace(/^["\u201c](.*)["\u201d]$/, "$1"), see: early, after: [], strong };
    early = []; afterPause = false; waiting = ""; s.beats.push(beat);
    if (moves.length) see(moves.join(";"));
  };
  const see = (list: string) => {
    // two characters in one instruction are two instructions; a curly apostrophe (momo’s) reads like a straight one. Card words stay as typed.
    // ("kiki jumps, screen shake": the shake names nobody, so the split by names below misses it and both were lost)
    // "momo, kiki and pip run off": three named at once is everyone (it was left out whole)
    const who = `(?:${[...names.keys()].map(n => n.replace(/[^\w ]/g, ".")).join("|")})`;
    if (names.size) list = list.replace(new RegExp(`\\b${who}(?:\\s*,\\s*|\\s+and\\s+|\\s+)${who}(?:\\s*,)?\\s*(?:and|&)\\s+${who}(?=\\s+[a-z])`, "gi"), "everyone");
    const parts = list.replace(/(^|\s)\d\.\s+(?=[a-z])/gi, "$1;").replace(/(?:\s*,\s*(?:(?:and|then)\s+)?|\s+(?:and\s+)?then\s+|\s+and\s+)(?=(?:the )?screen shakes?\b)/gi, ";").split(";").flatMap(x => splitPeople(x, [...names.keys()]))
      .map(x => (/^\s*(?:card|shout)\b/i.test(x) ? x : x.replace(/\u2019/g, "'")).replace(/[\])]+$/, "").trim()).filter(Boolean);
    parts.forEach((x, i) => { const w = x.split(/[\s']/)[0]!, id = names.has(w.toLowerCase()) ? undefined : speakerOf(w); if (id && id !== "narrator") parts[i] = id + x.slice(w.length); });
    if (!beat) early.push(...parts); else (afterPause ? beat.after : beat.see).push(...parts);
  };
  // a name with one letter doubled or missing ("mommo") is still that character, so the line is not lost
  const near = (a: string, b: string) => Math.abs(a.length - b.length) === 1 && a[0] === b[0] && [...(a.length > b.length ? a : b)].some((_, i, l) => l.slice(0, i).join("") + l.slice(i + 1).join("") === (a.length > b.length ? b : a));
  const speakerOf = (n: string) => { const k = n.toLowerCase(); if (k === "narrator" || k === "narration") return "narrator"; const close = names.has(k) || k.length < 4 ? [] : [...new Set([...names].filter(([x]) => near(k, x)).map(x => x[1]))]; return names.get(k) ?? (close.length === 1 ? close[0] : undefined); };
  for (const rawLine of unglue(text, names).split(/\r?\n/)) {
    const l = clean(rawLine);
    let m: RegExpMatchArray | null;
    if (!l) continue;
    if ((m = l.match(HEADING))) {
      const num = Number(m[1]) || NUMBERS.indexOf(m[1]!.toLowerCase()) + 1;
      open(num, (m[2] ?? "").replace(/^(\s*of\s*\d+)?[\s:.\-–—|()\[\]"=]+/i, "").replace(/[\s=)"*|]+$/, ""), false);
      continue;
    }
    if ((m = l.match(/^(PLAN|POST)\b[^\d]{0,24}(\d+)?/i))) { if (m[1]!.toUpperCase() === "PLAN" && m[2]) pending = Number(m[2]); ep = undefined; continue; }
    if (/^(===|DONE\b|END\b|\{|CAPTION\b|HASHTAGS\b|NEW THINGS\b)/i.test(l)) { ep = undefined; continue; }
    if (/^(WANT|AT RISK|BEATS|SOUND OFF|PINNED COMMENT|COVER TEXT|MUSIC)\b/i.test(l)) continue;
    if ((m = l.match(OPENER))) { ensure(); sc = scene(m[2] ?? "", m[1]!.toUpperCase() === "LATER"); continue; }
    if ((m = l.match(/^TEASER\s*:\s*(.*)$/i))) { ensure().teaser = m[1]!.trim(); continue; }
    if ((m = l.match(/^(?:HERE|CHARACTERS|PRESENT)\s*:\s*(.+)$/i))) { ensure(); const s = sc ?? scene("", false); sc = s; s.here = m[1]!.split(/,|\band\b/).map(x => speakerOf(x.trim())).filter((x): x is string => !!x && x !== "narrator"); continue; }
    // a direction written as "(momo waves)", "*momo waves*" or "SEE momo waves" is a SEE line
    const bare = (rawLine.trim().match(/^(?:[-•]\s*)?[(\[*_]+\s*([^()\[\]*_]+?)\s*[)\]*_]+[.!]?$/)?.[1]) ?? l.match(/^SEE\s+(.+)$/)?.[1];
    if (ep && bare && !/:/.test(bare) && speakerOf(bare.split(/\s+/)[0]!)) { see(bare); continue; }
    if (!ep && !speakerOf(l.split(/[:(]/)[0]!.trim())) continue;
    if (ep && (m = l.match(/^TITLE\s*:\s*(.+)$/i))) { ep.title = m[1]!.trim(); continue; }
    if ((m = l.match(/^(?:SEE|WE SEE|VISUALS?|ACTION|SHOW|ON SCREEN)\s*[:\-–—]\s*(.+)$/i))) { see(m[1]!); continue; }
    if ((m = l.match(/^SOUND\s*:\s*(.+)$/i))) { see(`sound ${m[1]!}`); continue; }
    if ((m = l.match(/^(?:PAUSE|BEAT|SILENCE)\b\s*:?\s*\(?\s*([\d.]+)?/i))) { if (beat) { beat.pause = Math.min(4, Math.max(0.5, Number(m[1]) || 1)); afterPause = true; } continue; }
    const said = l.replace(/^([^:\[\]()]{1,34}?)\s*\[([^\]]*)\]\s*:/, "$1 ($2):"); // "momo [whispering]:" used to lose the whole line
    m = said.match(/^(?:(?:L\s*)?\d+[.):]?\s+)?([A-Za-z][\w .'-]{0,30}?)\s*(?:\([^)]*\))?\s*:\s*(.+)$/);
    if (!m) { const d = l.match(/^([A-Za-z][\w .'-]{0,30}?)\s*(?:\([^)]*\))?\s*(?:[—–|]|-(?=\s))\s*(.+)$/); if (d && speakerOf(d[1]!.trim())) m = d; } // "mimi — words", table rows
    if (m) {
      const speaker = speakerOf(m[1]!.trim());
      if (speaker) { if (!l.includes("->")) { ensure(); say(speaker, m[2]!, said.match(/^[^:(]*\(([^)]*)\)\s*:/)?.[1]); } }
      else if (ep) ep.notes.push(`EP${ep.num}: "${m[1]}" is not a character of this series; that line was left out.`);
      continue;
    }
    const alone = speakerOf(l.replace(/\s*\([^)]*\)\s*$/, "").replace(/:$/, "")); // screenplay layout: the name on its own line, the words under it
    if (ep && alone) waiting = alone; else if (ep && waiting) say(waiting, l);
  }
  // An episode found without a heading must look like a script, not a stray list.
  return out.filter(e => !e.guessed || e.scenes.reduce((n, s) => n + s.beats.length, 0) >= 6);
}

/** Times of day that follow one another. (rainy is weather, not a time.) */
const CLOCK = ["day", "sunset", "night"];
/** A card that says time has passed: it becomes a time-passing transition, not a label popping up in the middle of a scene. */
const TIME_CARD = /\b(later|tomorrow|next (day|morning|night|evening|week|month|year)|that (night|evening|afternoon)|(seconds?|minutes?|hours?|days?|weeks?|months?|years?) after)\b/i;
const cueIn = (see: string[]) => see.findIndex(c => /^card\b/i.test(c.trim()) && TIME_CARD.test(c));
const timeOfCue = (cue: string) => (/night/i.test(cue) ? "night" : /evening/i.test(cue) ? "sunset" : /morning|next day|tomorrow/i.test(cue) ? "day" : "");

/** Cuts scenes where a time card sits: the line that carries the card is the first line after the jump (under a PAUSE: the line after it), and the card stays on screen there. Works on copies. */
function splitAtTimeCards(scenes: RScene[]): RScene[] {
  const out: RScene[] = [], list = scenes.filter(s => s.beats.length).map(s => ({ ...s, beats: s.beats.map(b => ({ ...b, see: [...b.see], after: [...b.after] })) }));
  list.forEach((rs, n) => {
    let part: RScene = { ...rs, beats: [] };
    let next = ""; // a card under a PAUSE: it belongs to the following line
    const cut = (card: string) => {
      if (part.beats.length) { out.push(part); part = { ...rs, time: "", music: "", trans: "", here: [], beats: [], carry: true }; }
      else if (!part.later) part.carry = true;
      part.later = true;
      if (!part.time) part.time = timeOfCue(card);
    };
    rs.beats.forEach((b, i) => {
      if (next) { b.see.unshift(next); next = ""; }
      const following = i === rs.beats.length - 1 ? list[n + 1] : undefined;
      const k = cueIn(b.see);
      if (k >= 0 && (n || i)) { // a card on the very first line stays an ordinary card
        // on the last line before a LATER scene, the card belongs to that scene
        if (following?.later && !rs.later) following.beats[0]!.see.unshift(b.see.splice(k, 1)[0]!);
        else cut(b.see[k]!);
      }
      part.beats.push(b);
      const j = cueIn(b.after);
      if (j >= 0) {
        if (i < rs.beats.length - 1) next = b.after.splice(j, 1)[0]!;
        else if (list[n + 1]) list[n + 1]!.beats[0]!.see.unshift(b.after.splice(j, 1)[0]!);
      }
    });
    out.push(part);
  });
  return out;
}

function build(r: Raw, series: any, names: Map<string, string>): Compiled {
  // the writer may spell numbers out; the screen shows digits (timing.ts still times the spoken words)
  r.title = toDigits(r.title); r.teaser = toDigits(r.teaser);
  for (const s of r.scenes) for (const b of s.beats) b.text = toDigits(b.text);
  const notes = [...r.notes], wanted: string[] = [], stacked: string[] = [];
  const cast: string[] = series.cast.map((c: any) => c.id), locs: any[] = series.locations;
  const aliases = [...names.keys()].sort((a, b) => b.length - a.length);
  const subject = (c: string) => {
    const low = c.toLowerCase().replace(/^the\s+/, "");
    const a = aliases.find(n => low === n || low.startsWith(`${n} `));
    return a ? { who: names.get(a)!, rest: low.slice(a.length).trim().replace(/[.!]+$/, "") } : undefined;
  };
  const findLoc = (p: string) => {
    const hit = locs.find(l => [l.id, l.backdrop, l.label].some(x => x && slug(String(x)) === slug(p)));
    const bd = hit ? undefined : backdropFor(p);
    if (!bd) return hit;
    let same = locs.find(l => l.backdrop === bd);
    if (!same) { same = { id: slug(p), backdrop: bd, label: "" }; locs.push(same); }
    return same;
  };
  const wentIn = new Map<string, string>(); // character -> backdrop behind the door they went through ("out:<inside>" = they came out of it)
  const waiting = new Map<string, string[]>(); // location id -> who was still there when the story moved elsewhere
  let outside = ""; // the last outdoor backdrop, to come back to

  let bedOwner: string | undefined; // whose bed it is: the last one who lay down in it
  const present = new Map<string, string>(); // character -> spot
  const hand = new Map<string, string>(); // character -> item
  const lying = new Map<string, { loc: string; spot: string }>();
  const eaten = new Set<string>(); // gone for good; if the story brings one back, it is a new one out of a pocket
  const stuck = new Map<string, any>(); // a thing that floated up and hangs there -> the event that sent it up (turned into "gone for good" if nobody ever gets it)
  const opened = new Set<string>(); // gift boxes and boxes that have their lid off
  const tucked = new Set<string>(); // things held behind a back right now
  const spoiled = new Set<string>(); // things that popped or broke and were not mended
  const firstScene = new Map<string, any>(), count = new Map<string, number>(); // firstScene: location -> first scene there since time last passed
  const face = new Map<string, string>(); // the face each character last made: it stays on through a change of scene
  const voiceover: any[] = [], scenes: any[] = [], emphasis: any[] = [], spoken: Spoken[] = [], filled = new Set<string>(); // filled: lines the app gave a motion itself
  let loc = locs[0], time = "day", quiet = 0, sounds = 0, lineNo = 0, mood = "";
  const total = r.scenes.reduce((t, s) => t + s.beats.length, 0);

  const queue = splitAtTimeCards(r.scenes); // going through a door may add a scene to it
  for (let q = 0; q < queue.length; q++) {
    const rs = queue[q]!;
    const want = rs.place ? findLoc(rs.place) : undefined;
    if (rs.place && !want) notes.push(`EP${r.num}: unknown place "${rs.place}"; stayed in ${loc.id}.`);
    const next = want ?? loc, prev = scenes[scenes.length - 1];
    if (has(M.TIME_OF_DAY, rs.time.toLowerCase())) time = rs.time.toLowerCase();
    // LATER, or the sky changes (day -> night): time has passed, even if the writer did not say LATER. It used to be a hard cut.
    const jumped = !!prev && (rs.later || rs.trans === "time_skip" || (CLOCK.includes(prev.timeOfDay) && CLOCK.includes(time) && prev.timeOfDay !== time));
    // A memory or dream (white fade) with its own HERE line is a different moment, even in the same place: only those listed are there.
    const elsewhen = rs.trans === "fade_white" && rs.here.length > 0;
    const fresh = !prev || next.id !== loc.id || jumped || elsewhen;
    // the writer's own transition wins; else: time passing = long fade, new place = short fade, same place and moment = cut
    if (prev) prev.transitionOut = rs.trans || (jumped ? "time_skip" : fresh ? "fade_black" : "cut");
    if (jumped) { firstScene.clear(); face.clear(); }
    if (elsewhen) face.clear();
    loc = next;
    const area = AREAS[loc.backdrop];
    const spot = (n: string) => area?.spots.find(s => s.name === n);
    if (!INDOOR.includes(loc.backdrop)) outside = loc.backdrop;
    /** "bench" -> park_bench, "the crates" -> crate_stack. */
    const spotLike = (phrase: string) => {
      const w = slug(phrase.replace(/^(the|a|an)\s+/, "")), one = w.replace(/s$/, "");
      return spot(w) ?? area?.spots.find(s => s.name.split("_").some(p => p === w || p === one));
    };
    // whoever went through a door now walks in through the matching door on the other side
    if (prev && prev.location !== loc.id) waiting.set(prev.location, [...present.keys()]);
    if (fresh && wentIn.size) {
      for (const [c, to] of wentIn) {
        const door = to === loc.backdrop ? area?.spots.find(s => s.name === "street_door" || s.name === "front_door")?.name
          : to.startsWith("out:") ? Object.keys(LEADS).find(k => k.startsWith(`${loc.backdrop}:`) && LEADS[k] === to.slice(4))?.split(":")[1] : undefined;
        if (!door || !rs.beats[0]) continue;
        if (jumped) rs.here.push(c); else rs.beats[0].see.unshift(`${c} enters from ${door}`);
        // coming back out: the friend who waited outside is still there
        if (!jumped && to.startsWith("out:")) for (const w of waiting.get(loc.id) ?? []) if (!wentIn.has(w) && !rs.here.includes(w)) rs.here.push(w);
      }
      wentIn.clear();
    }
    const home = (c: string) => {
      const stage = STAGE[loc.backdrop] ?? area?.spots.filter(s => s.kind === "ground").map(s => s.name) ?? ["center"];
      const mine = stage[Math.max(0, cast.indexOf(c)) % stage.length]!;
      const taken = new Set([...present].filter(([k]) => k !== c).map(([, at]) => at));
      return !taken.has(mine) ? mine : stage.find(s => !taken.has(s)) ?? mine; // the 1st and 4th of the cast used to get the same spot
    };
    const sc: any = { id: `S${scenes.length + 1}`, from: "", to: "", location: loc.id, timeOfDay: time, actors: [], props: [], camera: { move: "static", target: "scene", intensity: 2 }, events: [], onScreenText: [], transitionOut: "cut" };
    if (jumped) sc.timeJump = true;
    const track = rs.music && has(M.MUSIC, slug(rs.music)) ? slug(rs.music) : !scenes.length ? "cozy_slow" : "";
    if (track) { sc.music = { track, volume: 2 }; mood = track; }
    if (!firstScene.has(loc.id)) firstScene.set(loc.id, sc);

    // Who is there when the scene opens: listed in HERE, or speaks/acts before ever "entering".
    if (fresh) {
      // time passed in the same place without a LATER heading (a card, the sky changing): whoever was there is still there
      const stayed = !elsewhen && prev?.location === loc.id && (rs.carry || (jumped && !rs.later)) ? [...present.keys()] : [];
      present.clear();
      const enters = new Set<string>(), here = new Set<string>(rs.here);
      for (const b of rs.beats) {
        for (const c of [...b.see, ...b.after]) {
          const s = subject(c);
          if (!s) continue;
          const via = through(s.rest), going = !!via && !!doorFor(via, loc.backdrop); // "enters the bakery" seen from the street is going IN, not arriving
          if (ARRIVES.test(s.rest) && !going) { if (!here.has(s.who)) enters.add(s.who); }
          else if (!enters.has(s.who)) here.add(s.who);
        }
        if (b.speaker !== "narrator" && !enters.has(b.speaker)) here.add(b.speaker);
      }
      for (const c of stayed) if (!enters.has(c)) here.add(c);
      for (const c of [...here].slice(0, 3)) present.set(c, home(c));
      // "momo wakes up" (or is still in bed) as the scene opens: she starts IN the bed, not standing somewhere and walking to it.
      const first = rs.beats[0];
      if (first && loc.backdrop === "home_living") {
        const ASLEEP = /^(?:wakes(?: up)?(?: in (?:the |his |her |their )?bed)?|gets out of bed|(?:lies|lays)(?: down)? (?:on|in|into|onto) (?:the |his |her |their )?bed|is (?:still )?(?:asleep|sleeping|in bed)(?: .*)?)$/;
        const who = [...first.see].map(subject).find(s => s && present.has(s.who) && ASLEEP.test(s.rest))?.who;
        if (who) {
          present.set(who, "bed");
          const rises = rs.beats.some(b => [...b.see, ...b.after].some(c => { const s = subject(c); return s?.who === who && /^(?:gets (?:up|out of bed)|stands up|sits up|walks|goes|runs|hops)\b/.test(s.rest); }));
          const kept = first.see.filter(c => { const s = subject(c); return !(s?.who === who && /^(?:lies|lays)\b|^(?:falls asleep|goes to sleep)$/.test(s.rest)); });
          const woke = kept.findIndex(c => { const s = subject(c); return s?.who === who && /^wakes/.test(s.rest); });
          if (woke >= 0 && !rises) kept.splice(woke + 1, 0, `${who} gets up`);
          first.see = [`${who} lies down`, `${who} is sleepy`, ...kept];
        }
      }
    }
    sc.actors = [...present].slice(0, 4).map(([c, at]) => (!area ? { character: c, slot: ["center_left", "center_right", "center"][cast.indexOf(c) % 3] } : fresh ? { character: c, at } : { character: c }));

    for (const a of sc.actors) { const f = face.get(a.character); if (f) a.expression = f; }
    const declare = (name: string, at: string) => { const f = firstScene.get(loc.id); if (!f.props.some((p: any) => p.name === name)) f.props.push({ name, at }); };

    /** A present, bread for sale, a cup, a candle: the first time the story uses one, it has been lying there to be SEEN, not popped out of a pocket. */
    const waitingThere = (c: string, item: string, where?: string) => {
      if (!area || eaten.has(item) || [...hand.values()].includes(item) || lying.get(item)?.loc === loc.id || series.cast.some((x: any) => x.accessories?.held === item)) return;
      if ([...scenes, sc].some((s: any) => s.events.some((e: any) => e.item === item && e.type !== "think") || s.props.some((p: any) => p.name === item))) return; // seen before: whoever has it brings it
      const spotName = where && spot(where) ? where : present.get(c);
      if (spotName) { lying.set(item, { loc: loc.id, spot: spotName }); declare(item, spotName); }
    };

    const arrived = new Set<string>(); // walked in during this scene: what they hold, they brought with them
    for (let bi = 0; bi < rs.beats.length; bi++) {
      const b = rs.beats[bi]!;
      const id = `L${++lineNo}`;
      voiceover.push({ id, speaker: b.speaker, text: b.text, ...(b.pause ? { pause: b.pause } : {}), ...(b.tone ? { tone: b.tone } : {}) });
      sc.from ||= id; sc.to = id;
      const ws = b.text.split(/\s+/).map(bare).filter(Boolean);
      const seconds = lineSeconds(b.text);
      const before = sc.events.length;
      let k = 0, silent = false;
      const settled = new Map<string, any>(); // character -> when they are done getting somewhere and lying down on this line
      const at = (word?: string): any => {
        if (silent) return { line: id, edge: "end", offsetMs: Math.min(300 + 500 * k++, Math.max(0, b.pause! * 1000 - 100)) };
        const w = word && ws.find(x => x === word || x === `${word}s` || `${x}s` === word);
        if (w) { k++; return { line: id, word: w }; }
        const i = k++;
        return i === 0 ? { line: id, edge: "start" } : i === 1 && ws.length > 2 ? { line: id, word: ws[Math.floor(ws.length / 2)] } : { line: id, edge: "end" };
      };
      const sfx = (name: string, when: any) => {
        const n = count.get(name) ?? 0;
        if (n >= 3 || sounds >= 15) return;
        count.set(name, n + 1); sounds++;
        sc.events.push({ at: when, type: "sfx", name });
      };
      // WALK FIRST, THEN ACT. When each walk of this line ends (seconds after the line starts), so nothing is done on the way.
      const arriving = new Map<string, number>(), ready = new Map<string, number>(); // ready: thing -> when a delayed event on it happens
      const goneAt = new Map<string, number>(); // character -> when their way out on this line is over
      const timeOf = (a: any): number => ("word" in a ? (Math.max(0, ws.indexOf(a.word)) / ws.length) * seconds : a.edge === "end" ? seconds : 0) + (a.offsetMs ?? 0) / 1000;
      const ev = (e: any) => {
        if (area && (e.type === "move" || e.type === "enter") && !e.inside) {
          const from = e.type === "move" ? spot(present.get(e.character) ?? "")?.x : spot(e.from)?.x ?? (e.from === "left" ? -220 : e.from === "right" ? area.width + 220 : undefined);
          const to = spot(e.to)?.x;
          if (from !== undefined && to !== undefined && from !== to) arriving.set(e.character, timeOf(e.at) + Math.abs(to - from) / SPEED[(e.how ?? "walk") as keyof typeof SPEED]);
        }
        sc.events.push(e);
      };
      /** After one instruction: if it needs someone who is still walking, everything it added moves to after they arrive (keeping its own order). */
      const settle = (n0: number, who?: string) => {
        const added: any[] = sc.events.slice(n0).filter((e: any) => e.type !== "move" && e.type !== "enter");
        let wait = 0;
        for (const e of added) {
          if (!["action", "pick_up", "put_down", "give", "eat", "change", "closeup"].includes(e.type) && !(e.type === "expression" && e.value === "sleepy")) continue;
          for (const c of [e.character ?? who, e.to]) { const a = arriving.get(c); if (a !== undefined) wait = Math.max(wait, a - timeOf(e.at)); }
          const r = e.item ? ready.get(e.item) : undefined;
          if (r !== undefined) wait = Math.max(wait, r + 0.5 - timeOf(e.at));
        }
        if (wait <= 0.05) return;
        const moved = new Map<any, any>();
        for (const e of added) {
          if (!moved.has(e.at)) moved.set(e.at, { line: id, edge: "start", offsetMs: Math.min(12000, Math.round((timeOf(e.at) + wait) * 1000)) });
          e.at = moved.get(e.at);
          if (e.item) ready.set(e.item, timeOf(e.at));
        }
      };
      const doSee = (said: string) => {
        for (const clause of reword(said, w => has(M.EXPRESSIONS, FACES[w] ?? w))) { const n0 = sc.events.length; see(clause); settle(n0, subject(clause)?.who); }
      };
      /** It comes out from behind the back (shown, handed over, put down, eaten). */
      const untuck = (item: string, when: any) => { if (tucked.delete(item)) ev({ at: when, type: "change", item, to: "unhidden" }); };
      /** Walk there first if needed; returns when the thing that needs arrival may happen. */
      const goTo = (c: string, to: string, word?: string): any => {
        const from = present.get(c)!;
        if (from === to || !area || !spot(from) || !spot(to)) return at(word);
        const far = (a: string, z: string) => Math.abs(spot(z)!.x - spot(a)!.x) / 320 - seconds; // seconds a walk would overrun the line
        ev({ at: { line: id, edge: "start" }, type: "move", character: c, to, how: far(from, to) > 3 ? "run" : "walk" });
        const late = far(from, to) > 3 ? Math.abs(spot(to)!.x - spot(from)!.x) / 600 - seconds : far(from, to);
        present.set(c, to); k++;
        // a walk longer than the line: hold the silence until they arrive, else what comes next happens mid-walk
        if (late > 0) { const v = voiceover[voiceover.length - 1]; v.pause = Math.min(4, Math.max(v.pause ?? 0, late + 0.7)); }
        // a late arrival is counted from the line's START, so it stays right with a shorter or longer voice recording
        return late > 0 ? { line: id, edge: "start", offsetMs: Math.min(12000, Math.round((late + seconds) * 1000) + 100) } : { line: id, edge: "end" };
      };
      const enter = (c: string, from?: string) => {
        if (present.has(c)) return;
        const to = home(c);
        present.set(c, to); arrived.add(c);
        if (!area) { sc.actors.push({ character: c, slot: "center", enter: "pop_in" }); return; }
        // in the market people walk in from the side: its only door is the bakery, and not everyone arrives from there
        const door = loc.backdrop === "market" ? undefined : area.spots.find(s => s.kind === "door" && Math.abs(s.x - spot(to)!.x) < 800);
        const magic = !!from && has(M.MAGIC_IN, from);
        const src = from && (magic || from === "left" || from === "right" || spot(from)?.kind === "door") ? from : door?.name ?? (spot(to)!.x < area.width / 2 ? "left" : "right");
        // A magic entrance is over in half a second, and a door is easy to miss: after a transition both wait until the picture is back.
        const into: string = sc.from === id ? scenes[scenes.length - 1]?.transitionOut ?? "cut" : "cut";
        const when: any = { line: id, edge: "start", ...((magic || spot(src)?.kind === "door") && into !== "cut" ? { offsetMs: into === "time_skip" ? 900 : magic ? 400 : 500 } : {}) };
        // Someone else is talking far from here: come in after the words, so the viewer sees both, one after the other.
        const talker = !silent && c !== b.speaker ? spot(present.get(b.speaker) ?? "")?.x : undefined;
        const fromX = magic ? spot(to)!.x : spot(src)?.x ?? (src === "left" ? -220 : area.width + 220);
        if (talker !== undefined && Math.max(Math.abs(fromX - talker), Math.abs(spot(to)!.x - talker)) > 830) when.offsetMs = Math.min(12000, Math.max(when.offsetMs ?? 0, Math.round(seconds * 1000)));
        // left on this very line and comes back: not before they are gone
        const gone = goneAt.get(c);
        if (gone !== undefined) when.offsetMs = Math.min(12000, Math.max(when.offsetMs ?? 0, Math.round((gone + 0.5) * 1000)));
        // under a PAUSE it happens in the silence, not at the start of the line
        const start = silent && gone === undefined ? at() : when;
        ev({ at: start, type: "enter", character: c, from: src, to, ...(magic ? {} : { walkMs: Math.min(12000, Math.round(Math.abs(spot(to)!.x - fromX) / SPEED.walk * 1000)) }) });
        if (spot(src)) sfx("bell_double_bright", start); else if (magic) sfx(src === "drop" ? "thud" : "pop", start);
      };
      /** Walks to a door and goes through it: gone from this place. */
      const goThrough = (c: string, door: string, how = "walk") => {
        const dx = Math.abs((spot(door)?.x ?? 0) - (spot(present.get(c)!)?.x ?? 0)), walk = dx / SPEED[how as keyof typeof SPEED];
        let when: any;
        if (silent) when = at();
        else {
          // After the words, so the viewer (and the camera) sees them go; a long walk starts while they are still talking. Never before what they do first.
          let begin = walk > 2 && (c === b.speaker || b.speaker === "narrator") ? 0.3 : seconds; // someone else's talk is not walked over
          for (const e of sc.events.slice(before)) if ((e.character === c || e.to === c) && e.type !== "move" && e.type !== "enter") begin = Math.max(begin, timeOf(e.at) + 0.6);
          const a = arriving.get(c);
          if (a !== undefined) begin = Math.max(begin, a + 0.3);
          k++;
          when = { line: id, edge: "start", offsetMs: Math.min(12000, Math.round(begin * 1000)) };
          goneAt.set(c, begin + walk);
        }
        ev({ at: when, type: "move", character: c, to: door, how, inside: true, walkMs: Math.min(12000, Math.round(walk * 1000)) });
        if (door === "bakery_door" || door === "street_door") sfx("bell_double_bright", { ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + Math.round(walk * 1000)) });
        present.delete(c);
        const behind = LEADS[`${loc.backdrop}:${door}`];
        if (behind) wentIn.set(c, behind);
        else if (INDOOR.includes(loc.backdrop) && door !== "kitchen_door") wentIn.set(c, `out:${loc.backdrop}`);
      };
      const drop = (c: string, when: any, keepHidden = false): void => {
        const item = hand.get(c);
        if (!item || !area) return;
        ev({ at: when, type: "put_down", character: c, item });
        if (!keepHidden) untuck(item, when); // a hidden thing stays out of sight when the hand is needed for something else
        hand.delete(c); lying.set(item, { loc: loc.id, spot: present.get(c)! });
      };
      /** c ends up holding item, however it has to happen. */
      const take = (c: string, item: string, brought = false): void => {
        if (!area || hand.get(c) === item) return;
        const word = item.replace(/^new:/, "");
        if (hand.has(c)) drop(c, at(), tucked.has(hand.get(c)!));
        const holder = [...hand].find(([, it]) => it === item)?.[0];
        if (holder && present.has(holder)) { give(holder, c, item); return; }
        // whoever had it is somewhere else: never fetch them into this scene to hand it over (a shopkeeper turned up inside the house). It is simply brought along.
        if (holder) { hand.delete(holder); brought = true; }
        let l = lying.get(item);
        if ((!l || l.loc !== loc.id) && (brought || arrived.has(c) || eaten.has(item))) { // out of their pocket
          const when = at(word);
          ev({ at: when, type: "reveal", character: c, item, from: "pocket" });
          lying.delete(item); hand.set(c, item); untuck(item, when); sfx("pop", when); return;
        }
        if (!l || l.loc !== loc.id) { // it was not anywhere yet: it has been lying next to them since we came in
          l = { loc: loc.id, spot: present.get(c)! };
          declare(item, l.spot);
        }
        const when = goTo(c, l.spot, word);
        if (stuck.delete(item)) ev({ at: when, type: "change", item, to: "normal" }); // got it down, the moment it is in the hand
        ev({ at: when, type: "pick_up", character: c, item });
        lying.delete(item); hand.set(c, item); untuck(item, when); sfx("pop", when);
      };
      const give = (a: string, z: string, item: string, toss = false): void => {
        if (!area) return;
        enter(z);
        if (hand.get(a) !== item) {
          if ([...hand.values()].includes(item) || lying.get(item)?.loc === loc.id) take(a, item);
          else { drop(a, at()); hand.set(a, item); } // they simply had it with them (things.ts draws it in their hand)
        }
        if (hand.has(z)) drop(z, at());
        const near = toss || Math.abs((spot(present.get(a)!)?.x ?? 0) - (spot(present.get(z)!)?.x ?? 0)) <= 460; // a throw never walks over
        const when = near ? at(item.replace(/^new:/, "")) : goTo(a, present.get(z)!);
        ev({ at: when, type: "give", character: a, to: z, item, ...(toss ? { toss: true } : {}) });
        untuck(item, when);
        hand.delete(a); hand.set(z, item); sfx("blip_up", when);
      };

      /** The camera zooms onto a thing, so it has to be in the picture: one that is nowhere here yet lies beside whoever is speaking. */
      const putInPicture = (item: string) => {
        if (!area || eaten.has(item) || [...hand.values()].includes(item) || lying.get(item)?.loc === loc.id) return;
        if (series.cast.some((c: any) => c.accessories?.held === item)) return; // somebody wears it: a second copy would appear
        const at = present.get(b.speaker) ?? [...present.values()][0] ?? area.spots.find(s => s.kind === "ground")?.name;
        if (at) { lying.set(item, { loc: loc.id, spot: at }); declare(item, at); }
      };

      /** Something happens to a thing. If nobody holds it and it does not lie here, zoom on it first, or nobody would see the change. */
      const change = (item: string, to: Look, noise = to === "broken" && item === "balloon" ? "pop" : LOOK_SOUND[to]) => {
        let when = at(item.replace(/^new:/, ""));
        // BREAKS BY FALLING: a thing dropped on this line (or held by someone who trips) leaves the paws mid-fall and smashes there, not seconds later
        const here = () => sc.events.slice(before) as any[];
        const fallOf = (c: string) => here().find(e => e.type === "action" && e.character === c && e.name === "fall_over");
        const holder = [...hand].find(([, it]) => it === item)?.[0];
        if (to === "broken" && holder && fallOf(holder)) drop(holder, when);
        const put = to === "broken" ? [...here()].reverse().find(e => e.type === "put_down" && e.item === item && (fallOf(e.character) || /\bdrops\b/i.test([...b.see, ...b.after].join(";")))) : undefined; // set down gently is not a drop
        if (put) {
          const fall = fallOf(put.character), plop = sc.events.findIndex((e: any) => e.type === "sfx" && e.name === "plop" && e.at === put.at);
          if (plop >= 0) sc.events.splice(plop, 1);
          when = { line: id, edge: "start", offsetMs: Math.min(12000, Math.round((fall ? timeOf(fall.at) + 0.2 : timeOf(put.at)) * 1000)) };
          put.at = when;
        }
        const visible = !!put || [...hand.values()].includes(item) || lying.get(item)?.loc === loc.id;
        if (!visible) { putInPicture(item); ev({ at: when, type: "closeup", item }); }
        const then = visible ? when : { ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + 600) }; // the camera gets there first, then it happens
        ev({ at: then, type: "change", item, to });
        if (to === "broken") spoiled.add(item); else if (to === "normal") spoiled.delete(item);
        if (noise) sfx(noise, put ? { ...then, offsetMs: Math.min(12000, (then.offsetMs ?? 0) + 300) } : then); // a dropped thing is heard when it lands
      };

      /** The box stays where it is (in a hand or on the floor): it shakes, then the lid is off. Returns when it opens. */
      const openUp = (c: string, item: string): any => {
        waitingThere(c, item);
        const l = lying.get(item);
        let when: any;
        if ([...hand.values()].includes(item)) when = at(item);
        else if (l && l.loc === loc.id) when = goTo(c, l.spot, item);
        else {
          take(c, item, true);
          const got = [...sc.events].reverse().find((e: any) => e.item === item && (e.type === "pick_up" || e.type === "reveal"))?.at;
          when = got ?? at(item);
        }
        // closed while the line is SAID ("is that for me?"), then it shakes and the lid comes off as the words end
        const opens = Math.max(timeOf(when) + 0.7, silent ? 0 : seconds);
        const shake = { line: id, edge: "start", offsetMs: Math.min(12000, Math.round((opens - 0.7) * 1000)) };
        const lid = { line: id, edge: "start", offsetMs: Math.min(12000, Math.round(opens * 1000)) };
        ev({ at: shake, type: "closeup", item });
        ev({ at: shake, type: "change", item, to: "shaking" });
        settled.set(c, { ...lid, offsetMs: Math.min(12000, lid.offsetMs + 200) }); // and nobody reacts before it is open
        ev({ at: lid, type: "change", item, to: "open" }); sfx("shimmer_chime", lid);
        opened.add(item);
        return lid;
      };

      /** Walk up to a thing that lies somewhere else here. */
      const reachIt = (c: string, item: string) => { const l = lying.get(item); if (l && l.loc === loc.id) goTo(c, l.spot, item); };
      /** A moment after the hand has the thing (if it only got it on this line). */
      const onceHeld = (item: string): any => {
        const got = [...sc.events].reverse().find((e: any) => e.item === item && (e.type === "pick_up" || e.type === "reveal" || e.type === "give"))?.at;
        return got?.line === id ? { ...got, offsetMs: Math.min(12000, (got.offsetMs ?? 0) + 400) } : at(item);
      };

      const see = (clause: string) => {
        const low = clause.toLowerCase().replace(/[.!]+$/, "").trim();
        let m: RegExpMatchArray | null;
        // one high five takes two: "momo and kiki high five", "they high five"
        if ((m = low.match(/^(?:(\w+) and (\w+)|they|both|everyone)\s+(?:high[ -]?fives?|share a high[ -]?five)(?: each other)?$/))) {
          const pair = m[1] ? [m[1], m[2]!] : [...present.keys()];
          if (pair.length >= 2 && names.has(pair[0]!) && names.has(pair[1]!)) see(`${pair[0]} high fives ${pair[1]}`); else wanted.push(clause);
          return;
        }
        // several at once: "everyone jumps", "momo and kiki smile"
        // two who do one thing together: "momo and kiki hold hands", "they share the pie"
        if ((m = low.match(/^(?:(\w+) and (\w+)|they|both)\s+(?:(holds?) (?:hands|paws)|shares? (.+))$/))) {
          const [a, z] = m[1] ? [m[1], m[2]!] : [...present.keys()];
          if (a && z && names.has(a) && names.has(z)) { see(m[3] ? `${a} holds ${z}'s hand` : `${a} shares ${m[4]} with ${z}`); return; }
        }
        // one hug takes two, and the one who is far away walks over first
        if ((m = low.match(/^(?:(\w+) and (\w+)|they|both)\s+(?:hugs?|cuddles?|share a (?:big )?hug)(?: each other)?$/))) {
          const pair = m[1] ? [m[1], m[2]!] : present.size === 2 ? [...present.keys()] : [];
          if (pair.length === 2 && names.has(pair[0]!) && names.has(pair[1]!)) { see(`${pair[0]} hugs ${pair[1]}`); return; }
        }
        if ((m = low.match(/^(?:everyone|everybody|all|both|they)\s+(.+)$/))) {
          // "they look at momo": momo is the one looked at, not one of "they" (momo looking at momo was reported as not understood)
          const what = forOne(m[1]!), aimed = names.get(what.match(/\b(?:at|to|toward|towards|hug|hugs) (\w+)$/)?.[1] ?? "");
          for (const c of [...present.keys()]) if (c !== aimed) see(`${c} ${what}`);
          return;
        }
        if ((m = low.match(/^(\w+) and (\w+)\s+(.+)$/)) && names.has(m[1]!) && names.has(m[2]!)) { const [, one, two, all] = m, what = forOne(all!); see(`${one} ${what}`); see(`${two} ${what}`); return; }
        // words written on screen: a time card or a huge comic word
        if ((m = low.match(/^(card|shout)\b\s*:?\s*(.+)$/))) {
          const words = clause.replace(/^\s*(card|shout)\b\s*:?\s*/i, "").replace(/^["\u201c]+|["\u201d.]+$/g, "").trim();
          if (words.split(/\s+/).length <= 4) sc.onScreenText.push({ at: at(), text: words.toUpperCase(), style: m[1] === "card" ? "chapter" : "sfx_comic" }); else wanted.push(clause);
          return;
        }
        // the world itself: weather, leaves, a butterfly, the lights, fireworks
        const world = (name: string, noise?: string, target?: string) => { const when = at(); ev({ at: when, type: "screen", name, ...(target ? { target } : {}) }); if (noise) sfx(noise, when); };
        const stop = (name: string) => { for (const e of sc.events) if (e.type === "screen" && e.name === name && !e.durationLines) e.durationLines = Math.max(1, voiceover.length - 1 - voiceover.findIndex((v: any) => v.id === e.at.line)); };
        if ((m = low.match(/^(?:it\s+)?(?:(?:starts|begins)(?:\s+to)?\s+)?(snow|rain)(?:s|ing)?$/)) || (m = low.match(/^(?:the\s+)?(snow|rain) (?:falls|is falling|(?:starts|begins)(?: to fall| falling)?)$/))) { world(m[1]!); return; }
        if ((m = low.match(/^(?:the\s+)?(snow|rain)(?:ing)? stops$|^it stops (snow|rain)ing$/))) { stop((m[1] ?? m[2])!); return; }
        if (/^(?:(?:the|some|autumn|red|yellow) )*leaves (?:fall|are falling|drift|float|(?:start|begin)(?: to fall| falling))(?: (?:down|from .+|all around.*))?$/.test(low)) { world("leaves", "wind"); return; }
        if ((m = low.match(/^(?:a |the )?(?:little )?butterfly (?:lands|sits|rests|flies|flutters|appears|comes)(?: (?:on|to|over|around|near|by|past|in|up to))?(?: (\w+?)(?:'s (?:head|nose|ear|paw))?)?$/))) { world("butterfly", "sparkle", m[1] ? names.get(m[1]) : undefined); return; }
        if (/^(?:the )?fireworks(?: (?:go off|explode|start|burst|light up the sky|fill the sky|in the sky))?$/.test(low)) { world("fireworks", "firework"); return; }
        if (/^(?:the )?(?:lights?|lamp) (?:goes?|turns?) (?:out|off)$|^(?:\w+ )?(?:turns? off|switch(?:es)? off|puts out) (?:the )?(?:lights?|lamp)$/.test(low)) { world("lights_out", "clink"); return; }
        if (/^(?:the )?(?:lights?|lamp) (?:comes?|turns?) (?:back )?on$|^(?:\w+ )?(?:turns? on|switch(?:es)? on) (?:the )?(?:lights?|lamp)$/.test(low)) { stop("lights_out"); sfx("clink", at()); return; }
        if (/^(?:(?:the|a|her|his|their|\w+'s) )?balloon (?:floats|flies|drifts)(?: (?:away|off|up)(?: .+)?)$|^\w+ lets go of (?:the |her |his |their )?balloon$/.test(low) && area && !eaten.has("balloon")) {
          putInPicture("balloon");
          const holder = [...hand].find(([, it]) => it === "balloon")?.[0];
          const said = at("balloon"), when = holder ? { ...said, offsetMs: Math.min(12000, (said.offsetMs ?? 0) + 900) } : said; // in the hand long enough to be seen before it goes
          if (holder) { ev({ at: when, type: "put_down", character: holder, item: "balloon" }); hand.delete(holder); lying.set("balloon", { loc: loc.id, spot: present.get(holder)! }); }
          ev({ at: when, type: "change", item: "balloon", to: "up_high" }); sfx("wind", when); // after it has left the hand
          stuck.set("balloon", sc.events[sc.events.length - 1]);
          return;
        }
        // rain, spotlight, letterbox... last until the scene ends; this stops them with the line before this one
        if (low === "screen off" || low === "screen clear") {
          for (const e of sc.events) if (e.type === "screen" && !e.durationLines) e.durationLines = Math.max(1, voiceover.length - 1 - voiceover.findIndex((v: any) => v.id === e.at.line));
          return;
        }
        // "phone rings", "momo's phone rings": the ring, and the phone buzzes where it is (the camera finds it if nobody holds it)
        if (/^(?:(?:the|a|\w+'s)\s+)?(?:tele|cell)?phone\s+(?:rings|buzzes)$/.test(low)) { sfx("phone_ring", at("phone")); change("phone", "shaking"); return; }
        if (low === "screen shake") { const when = at(); ev({ at: when, type: "camera", move: "shake_big", target: "scene", intensity: 2 }); sfx("thud", when); return; }
        // a face, big: the camera pushes in on them
        if ((m = low.match(/^(?:big|close-?up(?: of| on)?|zoom(?: in)? on)\s+(?:the\s+)?(.+?)(?:'s face| face)?$/)) && names.has(m[1]!)) {
          const who = names.get(m[1]!)!;
          if (present.has(who)) ev({ at: at(), type: "camera", move: "push_to_face", target: who, intensity: 1, durationMs: 1800 }); else wanted.push(clause);
          return;
        }
        // a thing with two pictures: "umbrella starts open", "the cup is empty", "egg hatches"
        if (!subject(clause)) {
          const adj = parseAdj(low, thing, OPENABLE), st = adj ?? parseState(low, "thing", thing);
          if (st) {
            if (adj?.start) {
              if (![...hand.values()].includes(st.item) && lying.get(st.item)?.loc !== loc.id) putInPicture(st.item);
              ev({ at: at(), type: "change", item: st.item, to: st.on ? "starts_open" : "starts_closed" });
            } else change(st.item, st.on ? "open" : "closed", STATES[st.item]?.sound ?? (st.on ? "shimmer_chime" : "plop"));
            if (st.on) opened.add(st.item); else opened.delete(st.item);
            return;
          }
        }
        if (!subject(clause) && (m = low.match(CHANGE)) && has(M.PROPS, thing(m[1]!))) {
          const item = thing(m[1]!), to = LOOK_WORDS[m[2]!]!;
          if ((to === "open" && !OPENABLE.includes(item)) || ((to === "out" || to === "lit") && item !== "candle")) { wanted.push(clause); return; }
          change(item, to); if (to === "open") opened.add(item); else if (to === "normal" || to === "closed") opened.delete(item);
          return;
        }
        // a place is not a thing: "big crate_stack" or a bare spot name must not ask for new art (creator's paste 2026-12-23)
        if (spot(slug(low.replace(/^(?:big|close-?up(?: of)?|zoom on)\s+/, "").replace(/^the\s+/, "")))) return;
        if ((m = low.match(/^(?:big|close-?up(?: of)?|zoom on)\s+(.+)$/))) { const q = counted(m[1]!), item = thing(q.name), when = at(item.replace(/^new:/, "")); if (stuck.has(item)) return; putInPicture(item); ev({ at: when, type: "closeup", item, ...(q.count ? { count: q.count } : {}) }); sfx("shimmer_chime", when); return; }
        if ((m = low.match(/^sound\s+(.+)$/))) { const n = slug(m[1]!.replace(/^new[:_]\s*/, "")); sfx(has(M.SFX, n) ? n : `new:${n}`, at()); return; }
        if ((m = low.match(/^music\s+(.+)$/))) { const n = slug(m[1]!); if (has(M.MUSIC, n)) { ev({ at: at(), type: "music", track: n }); mood = n; } return; }
        if ((m = low.match(/^screen\s+(\w+)(?:\s+on\s+(.+))?$/))) {
          const target = m[2] ? names.get(m[2]) : undefined;
          if (has(M.SCREEN_EFFECTS, m[1]!) && (m[1] !== "spotlight" || target)) ev({ at: at(), type: "screen", name: m[1], ...(target ? { target } : {}) }); else wanted.push(clause);
          return;
        }
        const s = subject(clause);
        if (!s) {
          // "question icon" with no name in front: it belongs to whoever is talking
          const sign = has(M.EMOTES, slug(low)) ? low : low.replace(/^(?:icon|emote)\s+|\s+(?:icon|emote|mark|face)$/g, "");
          if (b.speaker !== "narrator" && (has(M.EMOTES, slug(sign)) || (sign !== low && has(M.EXPRESSIONS, sign)))) { see(`${b.speaker} ${sign}`); return; }
          // "<thing> on <spot>": it lies there
          m = low.match(/^(.+?)\s+(?:is\s+|lies\s+|sits\s+)?(?:on|at)\s+(?:the\s+)?(.+)$/);
          const where = m ? spotLike(m[2]!) : undefined;
          if (m && where) {
            const item = thing(m[1]!);
            if (!lying.has(item) && ![...hand.values()].includes(item)) { const p = { loc: loc.id, spot: where.name }; lying.set(item, p); declare(item, p.spot); }
          } else wanted.push(clause);
          return;
        }
        s.rest = plainly(s.rest);
        const c = s.who, rest = s.rest.replace(/^(is |looks |feels |gets |then |suddenly )+/, "");
        // ---- with a friend, and what somebody wears (2026-12-27) ----
        const friend = (w?: string) => { const z = names.get(w ?? ""); return z && z !== c ? z : undefined; };
        // busy hands. A drawn thing they work on stays (walk to it first); washing or fixing it leaves it clean and whole. Otherwise the hands are emptied for the tool
        const work = (c: string, name: string, noise: string, of?: string) => {
          const named = of ? thing(of) : "", item = has(M.PROPS, named) ? named : "";
          if (item) { waitingThere(c, item); if (hand.get(c) !== item) { if (hand.has(c)) drop(c, at()); reachIt(c, item); } }
          else if (hand.has(c)) drop(c, at());
          const when = settled.get(c) ?? at();
          ev({ at: when, type: "action", character: c, name }); sfx(noise, when);
          if (item && (name === "scrub" || name === "hammer")) ev({ at: { ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + 1800) }, type: "change", item, to: "normal" });
        };
        const beside = (z: string): any => { enter(z); return !area || Math.abs((spot(present.get(c)!)?.x ?? 0) - (spot(present.get(z)!)?.x ?? 0)) <= 460 ? at() : goTo(c, present.get(z)!); };
        const later = (when: any, ms: number) => ({ ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + ms) });
        let n: RegExpMatchArray | null, z: string | undefined;
        if ((n = rest.match(/^(?:pats|strokes|pets|ruffles) (\w+?)(?:'s (?:head|ears?|back|fur))?(?: on the (?:head|back))?$/)) && (z = friend(n[1]))) {
          const when = beside(z);
          ev({ at: when, type: "action", character: c, name: "pat" }); ev({ at: later(when, 500), type: "expression", character: z, value: "happy" });
          return;
        }
        if ((n = rest.match(/^(?:holds?|takes) (\w+?)(?:'s)? (?:hand|paw)s?$/) ?? rest.match(/^holds? (?:hands|paws) with (\w+)$/)) && (z = friend(n[1]))) {
          const when = beside(z);
          for (const who of [c, z]) ev({ at: when, type: "action", character: who, name: "hold_hands" });
          return;
        }
        const fed = rest.match(/^feeds (\w+) (.+)$/), to = rest.match(/^feeds (.+) to (\w+)$/);
        if (area && (z = friend(fed?.[1] ?? to?.[2]))) {
          const item = thing(fed ? fed[2]! : to![1]!);
          if (has(M.PROPS, item)) {
            waitingThere(c, item); take(c, item, true); give(c, z, item);
            const got = [...sc.events].reverse().find((e: any) => e.item === item && e.type === "give")?.at;
            const when = later(got?.line === id ? got : at(), 900);
            ev({ at: when, type: "eat", character: z, item }); untuck(item, when); hand.delete(z); eaten.add(item); sfx("munch", when);
            ev({ at: later(when, 200), type: "expression", character: z, value: "happy" });
            return;
          }
        }
        if (area && (n = rest.match(/^shares (.+) with (\w+)$/)) && (z = friend(n[2])) && /^(pie|cake|bread|cookie|banana|apple|fish|ice_cream)$/.test(thing(n[1]!))) {
          const item = thing(n[1]!);
          waitingThere(c, item); take(c, item, true);
          const when = later(beside(z), 500), bite = later(when, 900);
          for (const who of [c, z]) { ev({ at: when, type: "action", character: who, name: "lean_in" }); ev({ at: later(when, 600), type: "expression", character: who, value: "happy" }); ev({ at: bite, type: "emote", character: who, name: "heart" }); }
          ev({ at: bite, type: "eat", character: c, item }); untuck(item, bite); hand.delete(c); eaten.add(item); sfx("munch", bite);
          return;
        }
        if ((n = rest.match(/^(?:tucks (\w+) in(?:to bed)?|tucks in (\w+)|covers (\w+)(?: up)? with (?:a |the )?blanket|(?:puts|pulls) (?:a |the )?blanket (?:on|over|onto) (\w+))$/)) && (z = friend(n[1] ?? n[2] ?? n[3] ?? n[4]))) {
          const when = beside(z);
          const pose = ([...sc.events].reverse().find((e: any) => e.character === z && e.type === "action") as any)?.name;
          if (pose !== "lie_down") ev({ at: when, type: "action", character: z, name: "lie_down" });
          ev({ at: later(when, 900), type: "action", character: c, name: "lean_in" });
          ev({ at: later(when, 1100), type: "wear", character: z, slot: "blanket", item: "blanket" });
          return;
        }
        // clothes change in the middle of the story: "momo puts a scarf on kiki", "momo takes off her hat"
        const own = "(?:(?:a|an|the|his|her|their) )?";
        const onFriend = rest.match(new RegExp(`^(?:puts|places|ties|wraps|sets) ${own}(${WEAR_WORDS}) (?:on|around) (\\w+)(?:'s (?:head|neck))?$`));
        const onSelf = rest.match(new RegExp(`^(?:puts on|wears|ties on) ${own}(${WEAR_WORDS})$`)) ?? rest.match(new RegExp(`^puts ${own}(${WEAR_WORDS}) on$`));
        const off = rest.match(new RegExp(`^(?:takes off|removes) ${own}(${WEAR_WORDS})$`)) ?? rest.match(new RegExp(`^takes ${own}(${WEAR_WORDS}) off$`));
        const piece = onFriend?.[1] ?? onSelf?.[1] ?? off?.[1], who = onFriend ? friend(onFriend[2]) : c;
        if (piece && who) {
          const item = WEAR[piece.replace(/_/g, " ")]!, slot = Object.entries(M.ACCESSORIES).find(([, list]) => (list as readonly string[]).includes(item))![0];
          const when = onFriend ? beside(who) : settled.get(c) ?? at();
          if (onFriend) ev({ at: when, type: "action", character: c, name: "lean_in" });
          ev({ at: later(when, onFriend ? 500 : 0), type: "wear", character: who, slot, item: off ? "" : item });
          // what went from a hand onto the head is a thing again once it is off (it stayed invisible: "puts crown on sand castle" showed nothing)
          const back = off ? thing(piece) : "";
          if (back && eaten.delete(back)) { ev({ at: when, type: "change", item: back, to: "normal" }); ev({ at: when, type: "reveal", character: who, item: back, from: "pocket" }); hand.set(who, back); }
          // a crown that was in the hand is now on the head; a key in the hand is what goes on the necklace (it was dropped and left on the floor)
          const held = item === "necklace" && !onFriend && hand.get(c) === "key" ? "key" : thing(piece);
          if (!off && [...hand.values()].includes(held)) {
            const holder = [...hand].find(([, it]) => it === held)![0];
            ev({ at: later(when, onFriend ? 500 : 0), type: "change", item: held, to: "gone" }); ev({ at: later(when, 700), type: "put_down", character: holder, item: held }); hand.delete(holder); eaten.add(held);
          }
          sfx("pop", later(when, onFriend ? 500 : 0));
          return;
        }
        // "opens the umbrella", "turns on flashlight", "waters flower"
        const flip = parseState(rest, "verb", thing);
        if (flip) {
          const { item, on } = flip;
          waitingThere(c, item);
          const lies = lying.get(item);
          let walked: any;
          if (![...hand.values()].includes(item)) { if (lies && lies.loc === loc.id && item !== "umbrella" && item !== "flashlight") walked = goTo(c, lies.spot, item); else take(c, item, true); }
          const when = walked ?? onceHeld(item);
          if (item !== "umbrella" && item !== "flashlight") ev({ at: when, type: "action", character: c, name: "lean_in" });
          ev({ at: when, type: "change", item, to: on ? "open" : "closed" }); sfx(STATES[item]!.sound, when);
          if (on) opened.add(item); else opened.delete(item);
          return;
        }
        if ((m = rest.match(/^(?:enters|comes in|arrives|walks in|runs in|sneaks in)(?:\s+(?:by|with|in)\s+(?:a\s+)?(poof|drop|dig))$/))) { enter(c, m[1]); return; }
        if ((m = rest.match(/^(?:enters|comes in|comes back|returns|arrives|walks in|runs in|sneaks in)(?:\s+(?:the\s+)?(?:room|bakery|shop|house|market|park))?(?:\s+from\s+(?:the\s+)?(.+))?$/)) && !(through(rest) && doorFor(through(rest)!, loc.backdrop))) { enter(c, m[1] ? doorFor(m[1], loc.backdrop) ?? slug(m[1]) : undefined); return; }
        // "comes out of the bakery": from the street, they appear at its door
        if (!present.has(c) && (m = rest.match(/^(?:comes|walks|steps|runs|goes)\s+out\s+of\s+(.+)$/)) && doorFor(m[1]!, loc.backdrop)) { enter(c, doorFor(m[1]!, loc.backdrop)); return; }
        enter(c);
        const via = through(rest), door = via ? doorFor(via, loc.backdrop) : undefined;
        if (area && door) { goThrough(c, door, rest.startsWith("runs") ? "run" : "walk"); return; }
        if ((m = rest.match(/^(?:leaves|exits|walks out|walks off|walks away|runs away|runs off|goes away|goes out|goes outside|goes home)(?:\s+(?:of\s+)?(?:the\s+(?:room|shop|bakery|house|park|market|village|street|kitchen|square)|home|out|outside))?(?:\s+(?:by|with|in)\s+(?:a\s+)?(poof|zoom[ _]up|dig))?$/))) {
          const inner = INDOOR.includes(loc.backdrop) && !m[1] ? area?.spots.find(s => s.name === "street_door" || s.name === "front_door")?.name : undefined;
          if (inner) { goThrough(c, inner, rest.startsWith("runs") ? "run" : "walk"); return; }
          const x = spot(present.get(c)!)?.x ?? 0, magic = m[1]?.replace(" ", "_"), when = { line: id, edge: "end" };
          // off the side of the picture: the scene stays until they are (nearly) out, at most 3 s
          const off = magic ? 0.6 : Math.min(3, (area && x < area.width / 2 ? x + 220 : (area?.width ?? 0) - x + 220) / SPEED[rest.startsWith("runs") ? "run" : "walk"]);
          if (area) ev({ at: when, type: "move", character: c, to: magic ?? (x < area.width / 2 ? "exit_left" : "exit_right"), how: rest.startsWith("runs") ? "run" : "walk", walkMs: Math.round(off * 1000) });
          goneAt.set(c, seconds + off);
          if (area && magic) sfx(magic === "zoom_up" ? "blip_up" : "pop", when);
          present.delete(c);
        } else if ((m = rest.match(/^(goes|walks|runs|hops|sneaks|creeps|steps)\s+(?:over\s+|up\s+)?to\s+(?!sleep$)(?:the\s+)?(.+)$/))) {
          const other = names.get(m[2]!), to = other ? present.get(other) : doorFor(m[2]!, loc.backdrop) ?? spotLike(m[2]!)?.name;
          const how = m[1] === "runs" ? "run" : m[1] === "hops" ? "hop" : m[1] === "sneaks" || m[1] === "creeps" ? "sneak" : "walk";
          // at a door they only stand (inside: false); "goes into" is what takes them through it
          if (area && to && spot(to)) {
            const when = at(); ev({ at: when, type: "move", character: c, to, how, ...(spot(to)!.kind === "door" ? { inside: false } : {}) });
            const late = Math.abs(spot(to)!.x - (spot(present.get(c)!)?.x ?? spot(to)!.x)) / ({ walk: 320, run: 600, hop: 380, sneak: 170 }[how]) - seconds;
            present.set(c, to);
            // a long walk: the silence covers it, and what they do on this line next (sleep, sit, lie) waits for them to arrive
            if (late > 0) { const v = voiceover[voiceover.length - 1]; v.pause = Math.min(4, Math.max(v.pause ?? 0, late + 0.7)); settled.set(c, { line: id, edge: "start", offsetMs: Math.min(12000, Math.round((late + seconds) * 1000) + 100) }); }
          } else wanted.push(clause);
        } else if ((m = rest.match(/^sits(?:\s+down)?\s+(?:on|at|by|in|under)\s+(.+)$/))) {
          const seat = spotLike(m[1]!), when = seat?.kind === "ground" ? goTo(c, seat.name) : settled.get(c) ?? at();
          ev({ at: when, type: "action", character: c, name: "sit" });
        } else if (/^knocks\b/.test(rest)) {
          const when = at();
          ev({ at: when, type: "action", character: c, name: "lean_in" }); sfx("door_knock", when);
        } else if (/^(?:opens|closes|shuts)\s+(?:the\s+|a\s+)?(?:\w+\s+)?door$/.test(rest)) {
          const when = at();
          ev({ at: when, type: "action", character: c, name: "lean_in" }); sfx("bell_double_bright", when);
          ev({ at: when, type: "door", character: c, open: rest.startsWith("opens") });
        } else if (/^(waits|stays|stays? here|keeps waiting)$/.test(rest)) {
          return; // standing there is already what the picture shows
        } else if (/^(?:walks|runs|comes|hops) over$/.test(rest)) {
          const other = [...present.keys()].find(k => k !== c);
          if (other) see(`${c} ${rest.startsWith("runs") ? "runs" : "walks"} to ${other}`); else wanted.push(clause);
        } else if ((m = rest.match(/^(?:hands|gives|passes) (?:(.+?) )?back$/))) {
          const other = [...present.keys()].find(k => k !== c), item = m[1] && m[1] !== "it" ? thing(m[1]) : hand.get(c);
          if (other && item) give(c, other, item); else wanted.push(clause);
        } else if (/^(?:covers (?:(?:his|her|their|its) )?mouth|(?:puts|claps|holds) (?:(?:a|his|her|their) )?(?:hands?|paws?) (?:over|to) (?:(?:his|her|their) )?mouth)\b/.test(rest)) {
          ev({ at: at(), type: "action", character: c, name: "cover_mouth" });
        } else if (/^(?:(?:covers|hides)\s+(?:(?:his|her|their|its)\s+)?(?:eyes|face)|(?:puts|claps|holds)\s+(?:(?:his|her|their)\s+)?(?:hands?|paws?)\s+over\s+(?:(?:his|her|their)\s+)?eyes)\b/.test(rest)) {
          ev({ at: at(), type: "action", character: c, name: "cover_eyes" });
        } else if ((m = rest.match(/^catches\s+(?:(?:the|a|his|her|their)\s+)?(.+)$/)) && has(M.PROPS, thing(m[1]!))) {
          // from whoever has it: through the air. Already caught ("throws ... to kiki; kiki catches"): nothing more to do
          const item = thing(m[1]!), holder = [...hand].find(([w, it]) => it === item && w !== c)?.[0];
          if (holder) give(holder, c, item, true); else take(c, item, true);
        } else if ((m = rest.match(/^licks\s+(?:(?:the|a|his|her|their)\s+)?(.+)$/)) && has(M.PROPS, thing(m[1]!))) {
          const item = thing(m[1]!);
          waitingThere(c, item); take(c, item);
          ev({ at: onceHeld(item), type: "action", character: c, name: "lean_in" });
        } else if ((m = rest.match(/^(?:swings|waves|twirls)\s+(?:(?:the|a|his|her|their)\s+)?(umbrella|flower|balloon|flashlight|pen|key|ticket|letter|map|basket)$/))) {
          const item = thing(m[1]!);
          waitingThere(c, item); take(c, item);
          ev({ at: onceHeld(item), type: "action", character: c, name: "wave" });
        } else if (/^(?:pops|bursts)\s+(?:(?:the|a|his|her|their)\s+)?balloon$/.test(rest)) {
          waitingThere(c, "balloon"); reachIt(c, "balloon");
          ev({ at: at(), type: "action", character: c, name: "lean_in" });
          change("balloon", "broken");
        } else if ((m = rest.match(/^(?:closes|shuts|locks|folds(?:\s+up)?|wraps(?:\s+up)?)\s+(?:(?:the|a|his|her|their)\s+)?(gift[ _]box|box|gift|present|parcel|package|letter|map|book|coin[ _]bag|purse|padlock|lock)$/))) {
          const item = thing(m[1]!);
          waitingThere(c, item); reachIt(c, item);
          const when = settled.get(c) ?? at(item); // after the lid came off, if this same line opened it
          ev({ at: when, type: "action", character: c, name: "lean_in" });
          ev({ at: when, type: "change", item, to: "closed" }); sfx("plop", when);
          opened.delete(item);
        } else if ((m = rest.match(/^kicks\s+(?:(?:the|a|his|her|their)\s+)?(.+)$/)) && has(M.PROPS, thing(m[1]!))) {
          const item = thing(m[1]!);
          waitingThere(c, item); reachIt(c, item);
          const when = at(item);
          ev({ at: when, type: "action", character: c, name: "hop" });
          ev({ at: when, type: "change", item, to: "shaking" }); sfx("thud", when);
        } else if ((m = rest.match(/^digs(?:\s+up\s+(?:(?:the|a|his|her|their)\s+)?(.+)|\s+(?:a hole|around|in the (?:ground|dirt|garden)))?$/)) && (!m[1] || has(M.PROPS, thing(m[1])))) {
          const when = at();
          ev({ at: when, type: "action", character: c, name: "slam_down" });
          sfx("thud", { ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + 450) });
          if (m[1]) {
            const item = thing(m[1]);
            take(c, item, true);
            const up = [...sc.events].reverse().find((e: any) => e.item === item && e.type === "reveal");
            if (up) up.at = { ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + 900) }; // it comes up after the strike
          }
        } else if (/^rings\s+(?:(?:the|a|his|her|their)\s+)?(?:door\s?)?bell$/.test(rest)) {
          const when = at();
          ev({ at: when, type: "action", character: c, name: "lean_in" }); sfx("bell_double_bright", when);
        } else if (/^(?:sings|hums)(?:\s+(?:a (?:little )?song|a tune|along))?$/.test(rest)) {
          const when = settled.get(c) ?? at();
          ev({ at: when, type: "emote", character: c, name: "music_note" });
          ev({ at: when, type: "action", character: c, name: "nod" });
        } else if ((m = rest.match(/^cheers\s+(?:for\s+)?(\w+)(?:\s+on)?$/)) && names.has(m[1]!)) {
          const when = settled.get(c) ?? at();
          ev({ at: when, type: "expression", character: c, value: "excited" });
          ev({ at: when, type: "action", character: c, name: "clap" }); sfx("sparkle", when);
        } else if ((m = rest.match(/^(?:lies|lays|lie)(?: back)? down(?: (?:on|in|under|by|at|next to|beside) (?:the |a )?(.+))?$/)) || (m = rest.match(/^lies (?:on|in) (?:the |a )?(.+)$/))) {
          const bed = m[1] ? spotLike(m[1]) : undefined, when = bed?.kind === "ground" && present.get(c) !== bed.name ? goTo(c, bed.name) : settled.get(c) ?? at();
          // there is one bed: it is its sleeper's while they are by it; a second one dozes off sitting beside it (lying down too put them on the floor, over the watermark)
          const inBed = bed ? bed.name === "bed" : present.get(c) === "bed"; // someone who opens the scene in bed has no "on the bed" left to read
          const taken = inBed && !!bedOwner && bedOwner !== c && present.get(bedOwner) === "bed";
          if (inBed && !taken) bedOwner = c;
          ev({ at: when, type: "action", character: c, name: taken ? "sit" : "lie_down" });
          if (taken) { ev({ at: when, type: "expression", character: c, value: "sleepy" }); ev({ at: when, type: "emote", character: c, name: "zzz" }); }
          // a far bed takes longer to reach than the line lasts: hold the silence long enough to arrive and lie down, else the scene ends mid-walk
          if (when.offsetMs) { const v = voiceover[voiceover.length - 1], beyond = when.offsetMs / 1000 - (when.edge === "start" ? seconds : 0); v.pause = Math.min(4, Math.max(v.pause ?? 0, beyond + 1.8)); }
          settled.set(c, { ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + 900) });
        } else if ((m = rest.match(/^high[ -]?fives?\s+(?:the\s+)?(\w+)$/)) && names.has(m[1]!) && names.get(m[1]!) !== c) {
          // both raise a hand; Episode.tsx sets the gap so the hands meet
          const z = names.get(m[1]!)!;
          enter(z);
          const near = Math.abs((spot(present.get(c)!)?.x ?? 0) - (spot(present.get(z)!)?.x ?? 0)) <= 460;
          const when = near || !area ? at() : goTo(c, present.get(z)!);
          ev({ at: when, type: "action", character: c, name: "high_five" });
          ev({ at: when, type: "action", character: z, name: "high_five" });
          sfx("pop", { ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + 450) });
        } else if (/^(?:blows? out (?:(?:the|a|his|her|their) )?(?:birthday )?candles?|blows (?:(?:the|a|his|her|their) )?(?:birthday )?candles? out)$/.test(rest)) {
          // someone else may be holding it up: then only blow. Otherwise it comes into their own hand first
          const holder = [...hand].find(([, it]) => it === "candle")?.[0];
          if (!holder) { waitingThere(c, "candle"); take(c, "candle", true); }
          const got = [...sc.events].reverse().find((e: any) => e.item === "candle" && (e.type === "pick_up" || e.type === "reveal" || e.type === "give"))?.at;
          const when = got?.line === id ? { ...got, offsetMs: Math.min(12000, (got.offsetMs ?? 0) + 400) } : at("candle");
          const out = { ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + 600) };
          ev({ at: when, type: "action", character: c, name: "blow" });
          ev({ at: out, type: "change", item: "candle", to: "out" }); sfx("wind", when);
        } else if (/^(?:lights|relights) (?:(?:the|a|his|her|their) )?(?:birthday )?candles?$/.test(rest)) {
          waitingThere(c, "candle");
          if (![...hand.values()].includes("candle") && lying.get("candle")?.loc !== loc.id) take(c, "candle", true);
          const when = at("candle");
          ev({ at: when, type: "action", character: c, name: "lean_in" });
          ev({ at: when, type: "change", item: "candle", to: "lit" }); sfx("ding", when);
        } else if ((m = rest.match(/^buys\s+(.+?)(?:\s+from\s+(?:the\s+)?(.+))?$/))) {
          const item = thing(counted(m[1]!).name), seller = m[2] ? names.get(m[2]) : undefined;
          if (seller && seller !== c) { enter(seller); give(seller, c, item); } else { waitingThere(c, item, "counter"); take(c, item, true); }
        } else if ((m = rest.match(/^pays\s+(\w+)(?:\s+(.+))?$/)) && names.has(m[1]!) && names.get(m[1]!) !== c) {
          const q = counted(m[2] ?? "coin");
          if (q.count) ev({ at: at(), type: "closeup", item: "coin", count: q.count });
          give(c, names.get(m[1]!)!, "coin");
        } else if ((m = rest.match(/^(?:gives|hands|passes|offers|sells)\s+(\w+)\s+(?!to\b)(.+)$/)) && names.has(m[1]!) && names.get(m[1]!) !== c && !/\sto\s/.test(m[2]!)) {
          give(c, names.get(m[1]!)!, thing(counted(m[2]!).name)); // "hands kiki the cookie"
        } else if ((m = rest.match(/^(?:bakes|cooks)\s+(.+)$/)) && has(M.PROPS, thing(m[1]!))) {
          if (spot("oven")) goTo(c, "oven");
          take(c, thing(m[1]!), true);
          ev({ at: at(), type: "action", character: c, name: "stir" }); sfx("sizzle", at()); sfx("ding", { line: id, edge: "end" });
        } else if (/^(?:cooks|bakes|stirs|mixes)(?:\s+.+)?$/.test(rest)) { // "cooks dinner", "stirs the soup": the work is the picture
          if (/^(?:cooks|bakes)/.test(rest) && spot("oven")) goTo(c, "oven");
          work(c, "stir", "bubble");
        } else if (/^sweeps(?:\s+(?:up|(?:up )?(?:the|a) .+))?$/.test(rest)) {
          work(c, "sweep", "swish");
        } else if ((m = rest.match(/^(?:washes|scrubs|cleans|wipes|polishes)(?:\s+up)?(?:\s+(.+?))?(?:\s+up)?$/))) {
          work(c, "scrub", "bubble", m[1]);
        } else if ((m = rest.match(/^(?:draws|paints|colou?rs)(?:\s+(?!(?:the )?curtains|closer|near|back)(.+))?$/))) {
          work(c, "draw", "plop");
        } else if ((m = rest.match(/^(?:fixes|mends|repairs|builds|hammers)(?:\s+(.+))?$/))) {
          work(c, "hammer", "tap_tap", m[1]);
        } else if ((m = rest.match(/^plants\s+(.+)$/))) {
          const item = thing(m[1]!), real = has(M.PROPS, item);
          if (real) take(c, item, true); else if (hand.has(c)) drop(c, at());
          const when = real ? onceHeld(item) : at();
          ev({ at: when, type: "action", character: c, name: "lean_in" });
          if (real) drop(c, { ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + 600) });
          sfx("plop", when);
        } else if ((m = rest.match(/^(?:gives|hands|passes|offers|sells|pays)\s+(.+?)\s+to\s+(?:the\s+)?(.+)$/)) && names.has(m[2]!)) {
          const q = counted(m[1]!), item = thing(q.name);
          if (q.count) ev({ at: at(), type: "closeup", item, count: q.count });
          give(c, names.get(m[2]!)!, item);
        } else if ((m = rest.match(/^(?:throws|tosses|flings|kicks)\s+(.+?)\s+(?:to|at)\s+(?:the\s+)?(.+)$/)) && names.has(m[2]!) && names.get(m[2]!) !== c) {
          give(c, names.get(m[2]!)!, thing(m[1]!), true);
        } else if (/^(sleeps?|falls? asleep|goe?s? to sleep|snores?|naps?)$/.test(rest)) {
          const when = settled.get(c) ?? at(); // eyes close after lying down, not while still walking there
          ev({ at: when, type: "expression", character: c, value: "sleepy" });
          ev({ at: when, type: "emote", character: c, name: "zzz", durationLines: 2 });
        } else if ((m = rest.match(/^(?:breaks|smashes|cracks|tears|rips)(?:\s+(?:up|apart))?\s+(.+?)(?:\s+(?:up|apart|in two|in half))?$/)) && has(M.PROPS, thing(m[1]!))) change(thing(m[1]!), "broken");
        else if ((m = rest.match(/^(?:puts down|drops|places|sets down|leaves)\s+(.+?)(?:\s+(?:on|at)\s+(?:the\s+)?(.+))?$/)) || (m = rest.match(/^(?:puts|sets)\s+(.+?)\s+(?:down|(?:on|at)\s+(?:the\s+)?(.+))$/))) {
          const item = thing(m[1]!), to = m[2] ? slug(m[2]) : "";
          if (hand.get(c) !== item) take(c, item);
          const seat = to ? spotLike(m[2]!) : undefined;
          const when = seat?.kind === "ground" ? goTo(c, seat.name) : at(item.replace(/^new:/, ""));
          drop(c, when); sfx("plop", when);
          // "puts flower on crown": one thing cannot sit on another, so it ends up on the floor. Say so, or the writer's turn never shows.
          const under = to && !seat ? thing(m[2]!) : "";
          if (has(M.PROPS, under) && under !== "sand_castle") stacked.push(`Line ${id.slice(1)}: nothing can be put on the ${under.replace(/_/g, " ")}, so the ${item.replace(/^new:/, "").replace(/_/g, " ")} lands on the floor. Change the story so it does not need that.`);
        } else if ((m = rest.match(/^(?:think(?:s|ing)?\s+(?:of|about)|dream(?:s|ing)?\s+(?:of|about)|worries about|imagines|remembers|wants|wishes for|misses)\s+(.+)$/))) {
          const what = m[1]!.replace(/^(the|a|an)\s+/, "");
          if (names.has(what)) ev({ at: at(), type: "emote", character: c, name: "heart" }); // thinking of a friend
          else if (/^to\s/.test(what) || what.split(/\s+/).length > 3) wanted.push(clause); // an idea, not a thing
          else { const item = thing(what), when = at(item.replace(/^new:/, "")); ev({ at: when, type: "think", character: c, item }); sfx("blip_up", when); }
        } else if (/^(?:drinks|sips)\b/.test(rest)) { // the cup stays: only food is gone for good
          waitingThere(c, "cup");
          take(c, "cup", true);
          const got = [...sc.events].reverse().find((e: any) => e.item === "cup" && (e.type === "pick_up" || e.type === "reveal" || e.type === "give"))?.at;
          const when = got?.line === id ? { ...got, offsetMs: Math.min(12000, (got.offsetMs ?? 0) + 400) } : at("cup");
          ev({ at: when, type: "action", character: c, name: "nod" }); sfx("bubble", when);
          // the tea is gone after the sip (a second sip means it was topped up)
          if (opened.has("cup")) ev({ at: when, type: "change", item: "cup", to: "closed" });
          ev({ at: { ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + 900) }, type: "change", item: "cup", to: "open" }); opened.add("cup");
        } else if ((m = rest.match(/^reads(?:\s+(.+))?$/))) {
          const named = m[1] && !/^(it|aloud|out loud)$/.test(m[1]) ? thing(m[1]) : hand.get(c) ?? "book";
          const item = has(M.PROPS, named) ? named : "book";
          waitingThere(c, item);
          take(c, item, true);
          ev({ at: at(), type: "action", character: c, name: "lean_in" });
          // nobody reads a sealed letter or a shut book: it is open in the hand (no shake, that is for "opens")
          if (["letter", "map", "book"].includes(item) && !opened.has(item)) { ev({ at: onceHeld(item), type: "change", item, to: "open" }); opened.add(item); }
        } else if ((m = rest.match(/^(?:eats|gobbles|munches|nibbles|swallows)(?:\s+up)?(?:\s+(.+?))??(?:\s+up)?$/))) {
          const item = m[1] && m[1] !== "it" ? thing(m[1]) : hand.get(c);
          if (!item || !area) { wanted.push(clause); return; }
          waitingThere(c, item);
          take(c, item);
          // never before the hand has it (it may have had to walk there first)
          const got = [...sc.events].reverse().find((e: any) => e.item === item && (e.type === "pick_up" || e.type === "give" || e.type === "reveal"))?.at;
          const busy: number | undefined = got?.line === id && got.edge === "end" ? got.offsetMs ?? 0 : undefined;
          const when = busy !== undefined ? { line: id, edge: "end", offsetMs: Math.min(12000, busy + 700) }
            : got?.line === id && got.edge === "start" && got.offsetMs ? { line: id, edge: "start", offsetMs: Math.min(12000, got.offsetMs + 700) }
            : silent ? at() : { line: id, edge: "end" };
          ev({ at: when, type: "eat", character: c, item });
          untuck(item, when);
          hand.delete(c); eaten.add(item); sfx("munch", when);
        } else if ((m = rest.match(/^(?:steals|snatches|grabs|yanks)\s+(.+?)(?:\s+from\s+(?:the\s+)?(.+))?$/))) {
          // taken from someone: they recoil, so it never reads as a gift
          const item = thing(m[1]!), holder = [...hand].find(([w, it]) => it === item && w !== c)?.[0];
          const named = m[2] ? names.get(m[2]) : undefined;
          const victim = holder ?? (named && named !== c && lying.get(item)?.loc !== loc.id ? named : undefined);
          if (!victim || !area) { waitingThere(c, item); take(c, item); return; }
          enter(victim);
          if (hand.get(victim) !== item) { drop(victim, at()); hand.set(victim, item); }
          if (hand.has(c)) drop(c, at());
          const near = Math.abs((spot(present.get(c)!)?.x ?? 0) - (spot(present.get(victim)!)?.x ?? 0)) <= 460;
          const when = near ? at() : goTo(c, present.get(victim)!);
          ev({ at: when, type: "give", character: victim, to: c, item });
          untuck(item, when);
          ev({ at: when, type: "action", character: victim, name: "jolt_back" });
          ev({ at: when, type: "expression", character: victim, value: "surprised" });
          hand.delete(victim); hand.set(c, item); sfx("boing", when);
        } else if ((m = rest.match(/^(?:pushes|shoves|bumps into|bumps)\s+(?:the\s+)?(.+?)(\s+over)?$/)) && names.has(m[1]!) && names.get(m[1]!) !== c) {
          const z = names.get(m[1]!)!;
          enter(z);
          const near = Math.abs((spot(present.get(c)!)?.x ?? 0) - (spot(present.get(z)!)?.x ?? 0)) <= 460;
          const when = near || !area ? at() : goTo(c, present.get(z)!);
          ev({ at: when, type: "action", character: c, name: "lean_in" });
          ev({ at: when, type: "action", character: z, name: m[2] ? "fall_over" : "jolt_back" });
          sfx("thud", when);
        } else if ((m = rest.match(/^(?:hugs|hug|embraces|cuddles)\s+(?:the\s+)?(.+)$/)) && names.has(m[1]!) && names.get(m[1]!) !== c) {
          // both lean in; Episode.tsx closes the gap between them
          const z = names.get(m[1]!)!;
          enter(z);
          const near = Math.abs((spot(present.get(c)!)?.x ?? 0) - (spot(present.get(z)!)?.x ?? 0)) <= 460;
          const when = near || !area ? at() : goTo(c, present.get(z)!);
          ev({ at: when, type: "action", character: c, name: "hug" });
          ev({ at: when, type: "action", character: z, name: "hug" });
          // a hug comforts: whoever was sad or crying since before this line cheers up
          for (const who of [c, z]) {
            const face = ([...scenes.flatMap(s => s.events), ...sc.events] as any[]).reverse().find(e => e.character === who && e.type === "expression" && e.at.line !== id)?.value;
            if (face === "sad" || face === "cry") ev({ at: { ...when, offsetMs: Math.min(12000, ((when as any).offsetMs ?? 0) + 800) }, type: "expression", character: who, value: "happy" });
          }
        } else if ((m = rest.match(/^(?:pulls|tugs|drags)\s+(?:(?:at|on)\s+)?(?:the\s+)?(\w+)$/)) && names.has(m[1]!) && names.get(m[1]!) !== c) {
          // a tug: the puller leans back, the other one tips toward them
          const z = names.get(m[1]!)!;
          enter(z);
          const near = Math.abs((spot(present.get(c)!)?.x ?? 0) - (spot(present.get(z)!)?.x ?? 0)) <= 460;
          const when = near || !area ? at() : goTo(c, present.get(z)!);
          ev({ at: when, type: "action", character: c, name: "back_away" });
          ev({ at: when, type: "action", character: z, name: "lean_in" });
          sfx("boing", when);
        } else if ((m = rest.match(/^pours\s+(?:(\w+)\s+)??(?:(?:a|some|the|hot|(?:a )?(?:cup|mug|glass) of)\s+)*(?:tea|water|juice|milk|cocoa|coffee|soup)(?:\s+(?:for|to|into(?: the| a)?)\s+(\w+))?$/)) && (!m[1] || names.has(m[1]))) {
          // drinks only ("pours rain" stays reported): lean over the cup, then hand it over if it is for someone
          const guest = names.get(m[1] ?? m[2] ?? "");
          waitingThere(c, "cup");
          take(c, "cup", true);
          const when = at("tea");
          ev({ at: when, type: "action", character: c, name: "lean_in" }); sfx("bubble", when);
          ev({ at: when, type: "change", item: "cup", to: "closed" }); opened.delete("cup"); // full (and empty before, if this is the first we hear of it)
          if (guest && guest !== c) give(c, guest, "cup");
        } else if ((m = rest.match(/^writes(?:\s+(?:(?:in|on)\s+)?(?:(?:a|the|his|her|their)\s+)?(letter|note|book|diary|notebook))?(?:\s+(?:to|for)\s+\w+)?$/))) {
          const item = m[1] && m[1] !== "letter" && m[1] !== "note" ? "book" : "letter";
          waitingThere(c, item);
          take(c, item, true);
          ev({ at: at(), type: "action", character: c, name: "lean_in" });
        } else if ((m = rest.match(/^(?:chases|runs after)\s+(?:the\s+)?(.+)$/)) && names.has(m[1]!) && names.get(m[1]!) !== c) {
          const z = names.get(m[1]!)!;
          enter(z);
          const fromX = spot(present.get(z)!)?.x ?? 0;
          const far = area?.spots.filter(s => s.kind === "ground").sort((a, b) => Math.abs(b.x - fromX) - Math.abs(a.x - fromX))[0];
          if (!far) { wanted.push(clause); return; }
          const start = { line: id, edge: "start" };
          ev({ at: start, type: "move", character: z, to: far.name, how: "run" });
          ev({ at: { ...start, offsetMs: 300 }, type: "move", character: c, to: far.name, how: "run" });
          present.set(z, far.name); present.set(c, far.name); sfx("boing", start);
        } else if ((m = rest.match(/^(?:opens|unwraps|unpacks|unlocks|unfolds)\s+(.+)$/)) && OPENABLE.includes(thing(m[1]!))) {
          const item = thing(m[1]!), lid = openUp(c, item);
          if (item === "letter" || item === "map" || item === "book") ev({ at: { ...lid, offsetMs: Math.min(12000, lid.offsetMs + 300) }, type: "action", character: c, name: "lean_in" }); // then they read it
        } else if ((m = rest.match(/^(?:takes|pulls|lifts|gets|finds)\s+(?:out\s+)?(.+?)\s+(?:out of|from inside|from|inside|in)\s+(?:(?:the|a|his|her|their)\s+)?(gift[ _]box|box|gift|present|parcel|package)$/)) && thing(m[1]!) !== thing(m[2]!)) {
          // out of the box: open it first if nobody has, then the thing appears in their hand
          const box = thing(m[2]!), item = thing(m[1]!);
          const lid = opened.has(box) ? undefined : openUp(c, box);
          if (lid && hand.get(c) === box) drop(c, { ...lid, offsetMs: Math.min(12000, (lid.offsetMs ?? 0) + 500) });
          take(c, item, true);
          const out = [...sc.events].reverse().find((e: any) => e.item === item && e.type === "reveal");
          if (lid && out) out.at = { ...lid, offsetMs: Math.min(12000, (lid.offsetMs ?? 0) + 600) };
        } else if ((m = rest.match(/^(?:hides|conceals|tucks)\s+(.+?)(?:\s+(?:behind|from)\s+.+)?$/))) {
          if (!area) { wanted.push(clause); return; }
          const item = thing(m[1]!);
          take(c, item, true);
          // never before the hand has it
          const got = [...sc.events].reverse().find((e: any) => e.item === item && (e.type === "pick_up" || e.type === "give" || e.type === "reveal"))?.at;
          const when = got?.line === id ? { ...got, offsetMs: Math.min(12000, (got.offsetMs ?? 0) + 500) } : at(item.replace(/^new:/, ""));
          tucked.add(item); ev({ at: when, type: "change", item, to: "hidden" }); sfx("blip_up", when);
        } else if ((m = rest.match(/^(?:takes out|pulls out|takes|picks up|answers|checks|gets|finds|holds up|holds|shows)\s+(.+?)(?:\s+from\s+.+)?$/))) {
          const q = counted(m[1]!), item = thing(q.name);
          // picked up = it was there to be seen first, even for someone who has only just walked in ("takes out" = from a pocket)
          if (/^(takes(?! out)|picks up)\b/.test(rest)) waitingThere(c, item); // "finds" is not here: a found thing (a clue, the missing cake) must not be on screen before
          // "takes out balloon" after the first one popped means a NEW one, not the scrap on the floor
          const another = /^(takes out|pulls out)\b/.test(rest) && spoiled.has(item) && hand.get(c) !== item;
          if (another) { lying.delete(item); eaten.add(item); }
          take(c, item, /^(shows|holds up|holds|pulls out|takes out|finds)/.test(rest));
          if (another) { spoiled.delete(item); ev({ at: at(item.replace(/^new:/, "")), type: "change", item, to: "normal" }); }
          if (hand.get(c) === item && tucked.has(item)) untuck(item, at());
          if (q.count || /^(shows|holds up)/.test(rest)) {
            // the camera goes there once the hand has it (it may have had to walk first)
            const got = [...sc.events].reverse().find((e: any) => e.item === item && (e.type === "pick_up" || e.type === "reveal" || e.type === "give"))?.at;
            const when = got?.line === id ? { ...got, offsetMs: Math.min(12000, (got.offsetMs ?? 0) + 150) } : at(item.replace(/^new:/, ""));
            ev({ at: when, type: "closeup", item, ...(q.count ? { count: q.count } : {}) });
          }
        } else {
          // "looks at kiki" turns that way; "points at kiki", "smiles at kiki" = the motion or face (they already face who is talking)
          const aim = s.rest.replace(/^(then |suddenly )+/, "").match(/^(.+?)\s+(?:at|to|toward|towards)\s+(?:(?:the|a|his|her|their)\s+)?(.+)$/);
          // any way of looking ("looks back at", "stares up at", "turns to face"): the writer never has to be told that one did not work
          const eyes = aim && /^(?:looks|turns|stares|glances|gazes|peeks|peers|squints)(?: (back|up|down|over|out|around))?$/.exec(aim[1]!);
          if (aim && eyes) {
            const what = aim[2]!.replace(/^face (?:(?:the|a) )?/, ""), item = thing(what), isThing = !names.has(what) && !item.startsWith("new:");
            const holder = isThing ? [...hand].find(([, it]) => it === item)?.[0] : undefined;
            if (isThing && !holder) putInPicture(item); // looked at = it has to be there (does nothing if it already is, or was eaten)
            const seen = lying.get(item), there = seen?.loc === loc.id, who = names.get(what) ?? holder;
            const x = who === c ? undefined : spot(present.get(who ?? "") ?? (there ? seen!.spot : spotLike(what)?.name ?? ""))?.x, mine = spot(present.get(c) ?? "")?.x;
            // to one side: turn that way. The sky (or "looks up at"): head back. In their own hand, right where they stand, or anything not drawn: bend toward it.
            const aside = x !== undefined && mine !== undefined && x !== mine;
            const above = !who && (eyes[1] === "up" || /^(?:sky|stars?|moon|sun|clouds?|ceiling|rain|snow|fireworks)$/.test(what));
            ev({ at: at(), type: "action", character: c, name: aside ? (x! < mine! ? "look_left" : "look_right") : above ? "look_up" : "lean_in" });
            return;
          }
          const verb = aim?.[1]!.replace(/^(is|looks) /, "");
          const plain = verb && (MOVES[verb] || FACES[verb] || has(M.EXPRESSIONS, verb) || has(M.ACTIONS, verb)) ? verb : undefined;
          const word = plain ?? rest;
          const face = FACES[word] ?? FACES[`${word}s`] ?? word, act = MOVES[plain ?? s.rest] ?? MOVES[word] ?? MOVES[`${word}s`] ?? slug(word), named = slug(word.replace(/^(emote|icon)\s+/, ""));
          const icon = has(M.EMOTES, named) ? named : named.replace(/_(icon|emote|mark)$/, ""); // "kiki question icon"
          if (has(M.EXPRESSIONS, face)) { const when = settled.get(c) ?? at(); ev({ at: when, type: "expression", character: c, value: face }); if (FACE_SOUND[face]) sfx(FACE_SOUND[face]!, when); }
          else if (has(M.ACTIONS, act)) { const when = settled.get(c) ?? at();
            // getting up from a sleep opens the eyes (a SEE line can still make them sleepy again)
            const before = [...scenes.flatMap(s => s.events), ...sc.events].reverse() as any[], mine = (type: string) => before.find(e => e.character === c && e.type === type);
            if (act === "idle" && mine("expression")?.value === "sleepy" && mine("action")?.name === "lie_down") ev({ at: { ...when, offsetMs: Math.min(12000, (when.offsetMs ?? 0) + 350) }, type: "expression", character: c, value: "neutral" });
            ev({ at: when, type: "action", character: c, name: act }); if (MOTION_SOUND[act]) sfx(MOTION_SOUND[act]!, when);
            // a trip is over at once: they get up again by themselves ("falls over" stays down)
            if (/^(?:trips|slips)$/.test(plain ?? s.rest)) ev({ at: { line: id, edge: "start", offsetMs: Math.min(12000, Math.round((timeOf(when) + 1.6) * 1000)) }, type: "action", character: c, name: "idle" }); }
          else if (has(M.EMOTES, icon)) { const when = at(); ev({ at: when, type: "emote", character: c, name: icon }); if (icon === "idea_bulb") sfx("ding", when); }
          else wanted.push(clause);
        }
      };

      if (b.speaker !== "narrator" && !b.see.some(c => { const s = subject(named(c, b.speaker)); return s?.who === b.speaker && ARRIVES.test(s.rest); })) enter(b.speaker);
      const before_see = [...present.keys()];
      /** "walks in and waves" = two instructions, "she waves" = the one just spoken of (phrasing.ts). What is still not understood is reported once, as written. */
      let last = b.speaker === "narrator" ? undefined : b.speaker;
      const doAll = (list: string[]) => list.forEach(x => {
        const clause = named(x, last), s = subject(clause), parts = s ? twoMoves(s.rest, [...present.keys()].find(k => k !== s.who)) : undefined;
        const n = wanted.length;
        if (s) last = s.who;
        if (s && parts) for (const p of parts) doSee(`${s.who} ${p}`); else doSee(clause);
        if (wanted.length > n) wanted.splice(n, wanted.length - n, x); // as written, so check.ts can name the line, and "everyone ..." is reported once
      });
      doAll(b.see);
      // A speaker who trips under their own longer line says it first ("easy does it..."), then goes down: the fall and all that follows it
      // move to the end of the line. Not for a cry ("whoa", "ouch"): those are said in the fall itself.
      const own = sc.events.findIndex((e: any, i: number) => i >= before && e.type === "action" && e.name === "fall_over" && e.character === b.speaker && e.at.edge === "start" && !e.at.offsetMs);
      const later = seconds - 0.7;
      if (own >= 0 && ws.length > 2 && later > 0.8 && !/\b(whoa|woah|oops|ouch|ow|oof|ah+|help)\b/i.test(b.text))
        for (const e of sc.events.slice(own) as any[]) if (e.at.line === id && e.at.edge !== "end") e.at = { line: id, edge: "start", offsetMs: Math.min(12000, Math.round((timeOf(e.at) + later) * 1000)) };
      if (b.pause) { silent = true; k = 0; doAll(b.after); silent = false; }
      // the feeling in "momo (crying):" is the face, unless a SEE line already gave one
      if (b.mood && present.has(b.speaker) && !sc.events.slice(before).some((e: any) => e.type === "expression" && e.character === b.speaker)) {
        ev({ at: { line: id, edge: "start" }, type: "expression", character: b.speaker, value: b.mood });
        filled.add(id);
      }
      // who is on screen for the whole line (else whoever is there now): a thought bubble can go over them (shown.ts)
      const stayed_on = before_see.filter(c => present.has(c));
      spoken.push({ line: id, words: ws, speaker: b.speaker, stage: stayed_on.length ? stayed_on : [...present.keys()], events: sc.events });
      // The picture is narrow: if the one who answers next is too far to share it, they come over (unless this line already moves them, or they sit or lie).
      const next = rs.beats[bi + 1]?.speaker;
      if (area && next && next !== b.speaker && present.has(next) && present.has(b.speaker)) {
        const here = spot(present.get(b.speaker)!), there = spot(present.get(next)!);
        const busy = sc.events.slice(before).some((e: any) => e.character === next || e.to === next);
        const pose = [...sc.events].reverse().find((e: any) => e.character === next && (e.type === "action" || e.type === "move"));
        if (here && there && !busy && Math.abs(here.x - there.x) > 750 && !/^(sit|lie_down|fall_over|faint)$/.test(pose?.name ?? "")) {
          // Someone lying or sitting on a spot keeps it: the friend stops at the next spot on their own side. Two on one bed pushed the sleeper
          // short of it and the friend off the picture.
          const down = [...scenes.flatMap(s => s.events), ...sc.events].reverse().find((e: any) => e.character === b.speaker && (e.type === "action" || e.type === "move"));
          const taken = /^(sit|lie_down)$/.test(down?.name ?? "");
          const beside = !taken ? undefined : area.spots.filter(s => s.kind === "ground" && (s.x - here.x) * Math.sign(there.x - here.x) > 0).sort((a, b) => Math.abs(a.x - here.x) - Math.abs(b.x - here.x))[0];
          const to = beside?.name ?? present.get(b.speaker)!;
          ev({ at: { line: id, edge: "start" }, type: "move", character: next, to, how: "walk" });
          present.set(next, to);
        }
      }
      // Something should keep moving: a quiet first line, or two quiet lines, get a small motion from the speaker (narrator: from someone there).
      // Never from someone sitting or lying: a new motion would stand them up.
      const posed = (c: string) => /^(sit|lie_down|fall_over|faint|float_up)$/.test([...scenes.flatMap(s => s.events), ...sc.events].reverse().find((e: any) => e.character === c && (e.type === "action" || e.type === "move"))?.name ?? "");
      if (sc.events.length === before) {
        const mover = [b.speaker, ...present.keys()].find(c => present.has(c) && !posed(c));
        if ((++quiet >= 2 || lineNo === 1) && mover) {
          ev({ at: { line: id, edge: "start" }, type: "action", character: mover, name: b.text.endsWith("!") ? "bounce" : b.text.endsWith("?") ? "look_up" : "nod" });
          filled.add(id); quiet = 0;
        }
      } else quiet = 0;

      if (lineNo === 1) {
        sc.onScreenText.push({ at: { line: id, edge: "start" }, text: r.title || series.series.title, style: "title" });
        if (filled.has(id) || !sc.events.some((e: any) => e.at.line === id)) ev({ at: { line: id, edge: "start" }, type: "camera", move: "punch_in", target: "scene" });
      }
      if (lineNo === total) {
        ev({ at: { line: id, edge: "start" }, type: "camera", move: r.num >= 8 ? "slow_zoom_in" : "punch_in", target: "scene" });
        // the writer's own sound on the last line, or a quiet mood, replaces the bright sting
        if (!QUIET_MUSIC.includes(mood) && ![...b.see, ...b.after].some(c => /^sound\s/i.test(c))) ev({ at: { line: id, edge: "end" }, type: "sfx", name: "sting_rising_bright" });
      }
      // "momo goes into the bakery" and the story goes on with momo, but no SCENE line was written: follow them in.
      const after = rs.beats[bi + 1];
      if (after && wentIn.size) {
        const next = [...after.see, ...after.after].map(x => subject(x));
        const acts = [after.speaker, ...next.map(s => s?.who)];
        const to = [...wentIn].find(([c]) => acts.includes(c) && !next.some(s => s?.who === c && ARRIVES.test(s.rest)))?.[1]; // coming straight back is not following them
        const place = !to ? "" : to.startsWith("out:") ? outside : to;
        if (place) {
          queue.splice(q + 1, 0, { ...rs, place, time: "", music: "", trans: "", later: false, here: [], beats: rs.beats.slice(bi + 1), carry: false });
          rs.beats = rs.beats.slice(0, bi + 1);
        }
      }
      for (const w of (b.strong ?? []).slice(0, 2)) if (emphasis.length < 6) emphasis.push({ line: id, word: w, style: "yellow_big" });
      const key = ws.find(w => has(M.PROPS, w));
      if (key && !b.strong?.length && emphasis.length < 3 && emphasis[emphasis.length - 1]?.line !== `L${lineNo - 1}`) emphasis.push({ line: id, word: key, style: "yellow_big" });
    }
    for (const e of sc.events) if (e.type === "expression") face.set(e.character, e.value);
    scenes.push(sc);
  }
  const recap = r.num > 1 && voiceover[1]?.speaker === "narrator" ? voiceover[1].text : "";
  // A thing that is talked about and never drawn gets a thought bubble, so the writer is not asked to fix it.
  const carried: string[] = series.cast.flatMap((c: any) => (c.accessories?.held ? [c.accessories.held] : []));
  const bubbles = showSpoken(spoken, M.PROPS, seenIn(scenes, carried));
  for (const x of bubbles) notes.push(`EP${r.num}: line ${x.line.slice(1)} says "${x.word}" and no SEE line showed it, so ${x.who} now has a thought bubble of it.`);
  // Slips the app mends itself instead of asking the writer: too many special transitions, too few silences.
  let special = 0;
  scenes.forEach((s, i) => {
    if (PLAIN_TRANSITIONS.includes(s.transitionOut) || ++special <= 2) return;
    const was = s.transitionOut, after = scenes[i + 1];
    s.transitionOut = after && after.location !== s.location ? "fade_black" : "cut";
    notes.push(`EP${r.num}: a third special transition (${was}) was made a plain ${s.transitionOut}.`);
  });
  const added = addPauses(voiceover, r.scenes.flatMap(s => s.beats).filter(b => b.pause).length, PACE.pauses.min);
  for (const n of added) notes.push(`EP${r.num}: added a short silence after line ${n}.`);
  // A jump in time the viewer cannot see or hear about gets a small label on its first line, so nobody has to fix the script.
  for (const i of untoldJumps(scenes, voiceover)) {
    const s = scenes[i];
    s.onScreenText.push({ at: { line: s.from, edge: "start" }, text: "LATER", style: "chapter" });
    notes.push(`EP${r.num}: line ${s.from.slice(1)} comes after a jump in time and nothing said so: "LATER" is shown on screen.`);
  }
  for (const e of stuck.values()) e.to = "float_away"; // nobody ever got it: it drifts off and fades, as before
  return {
    num: r.num, notes, wanted, fix: [...selfCheck(r, voiceover, scenes, carried, new Set([...filled, ...bubbles.map(x => x.line)]), added.length), ...stacked],
    lines: r.scenes.flatMap(s => s.beats).map((b, i) => ({ id: `L${i + 1}`, who: b.speaker, text: b.text, see: [...b.see, ...b.after] })),
    episode: {
      schemaVersion: "1.0",
      episode: { number: r.num, title: r.title || `Episode ${r.num}`, recap, coverLine: voiceover[0]?.id, endCard: { show: r.num > 1 || !!r.teaser, nextTeaser: r.num >= 8 ? "" : r.teaser } },
      voiceover, scenes, emphasis, tints: tintsOf(r.scenes.flatMap(s => s.beats).flatMap(b => [...b.see, b.text, ...b.after])),
    },
  };
}

/** What the WAM can fix itself (the creator pastes these back): length, the hook, and words that talk about a thing the picture never shows. */
function selfCheck(r: Raw, voiceover: any[], scenes: any[], carried: string[], shownByApp: Set<string>, pausesAdded: number): string[] {
  const out: string[] = [];
  const texts: string[][] = voiceover.map(v => String(v.text).split(/\s+/).map(bare).filter(Boolean));
  const words = voiceover.reduce((t, v) => t + spokenCount(String(v.text)), 0), pauses = r.scenes.flatMap(s => s.beats).filter(b => b.pause).length; // the writer's own PAUSE lines, not silences the app added for a walk
  if (words < PACE.words.min - 10 || words > PACE.words.max + 10) out.push(`${words} words. It must be ${PACE.words.min} to ${PACE.words.max}.`);
  // Only what is far off is reported: a line or a word too many does not hurt the video.
  if (voiceover.length < PACE.lines.min - 2 || voiceover.length > PACE.lines.max + 2) out.push(`${voiceover.length} spoken lines. It must be ${PACE.lines.min} to ${PACE.lines.max}.`);
  if (pauses + pausesAdded < PACE.pauses.min || pauses > PACE.pauses.max + 1) out.push(`${pauses} PAUSE lines. It must be ${PACE.pauses.min} to ${PACE.pauses.max}.`);
  const said = voiceover.map(v => spokenCount(String(v.text)));
  if ((said[0] ?? 0) > 12) out.push("Line 1: at most 10 words.");
  said.forEach((n, i) => { if (n > (i === 1 && r.num > 1 ? 17 : 14)) out.push(`Line ${i + 1} is too long to say in one breath. At most 12 words.`); });
  // only what the app could not show by itself (nobody was on screen for that line)
  for (const u of unshown(texts, M.PROPS, seenIn(scenes, carried))) out.push(`Line ${u.at + 1} talks about the ${u.word}, but no SEE line ever shows it. Show it, or change the words.`);
  const beats = r.scenes.flatMap(s => s.beats), bare2 = beats.filter(b => !b.see.length && !b.after.length).length;
  if (bare2 * 2 > beats.length) out.push("Most lines have no SEE line under them. Show what happens and how they feel.");
  const fancy = scenes.map(s => s.transitionOut).filter(x => !PLAIN_TRANSITIONS.includes(x));
  if (fancy.length > 2) out.push(`${fancy.length} special transitions (${fancy.join(", ")}). Keep at most 2; make the others cut, fade_black or time_skip.`);
  out.push(...editNotes(beats.map((b, i) => ({ who: b.speaker, text: b.text, see: [...b.see, ...b.after, ...(shownByApp.has(`L${i + 1}`) ? ["shown by the app"] : [])] }))));
  return out;
}

/** Every episode script in the text, compiled. A later copy of the same episode wins. */
export function compileScripts(text: string, rawSeries: any): Compiled[] {
  if (!isScript(text)) return [];
  const { series, notes: made } = usableSeries(rawSeries, text);
  const names = new Map<string, string>();
  for (const c of series.cast) for (const n of [c.id, c.displayName]) if (n) { names.set(String(n).toLowerCase(), c.id); names.set(String(n).toLowerCase().replace(/^the\s+/, ""), c.id); }
  const byNum = new Map<number, Raw>(), lines = (r: Raw) => r.scenes.some(s => s.beats.length);
  for (const r of read(text, names)) { const had = byNum.get(r.num); if (!had || lines(r) || !lines(had)) byNum.set(r.num, r); } // a season outline that says "Ep1: ..." never replaces a script
  return [...byNum.values()].sort((a, b) => a.num - b.num).map((r, i): Compiled => {
    if (!lines(r)) return { num: r.num, notes: [], wanted: [], error: `the heading is there but there is no spoken line under it. The reply may have stopped early: type resume in the WAM chat. Layout of the paste (story words blanked):\n${shape(text)}` };
    try { const c = build(r, series, names); if (!i) c.notes.unshift(...made); return c; }
    catch (e) { return { num: r.num, notes: [], wanted: [], error: `the compiler failed (tell Claude): ${(e as Error).message}` }; }
  });
}
