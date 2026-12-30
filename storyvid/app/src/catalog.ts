// CATALOG: what every menu name LOOKS or SOUNDS like in the app, in plain words, plus what the app can NOT do (LIMITS) and what each place really shows (PLACES).
// ONE source of truth for the WAM prompts ({{CATALOG_*}}, {{LIMITS}}, {{PLACES}} in build-prompts.ts) and for `npm run catalog-check` (a verify step): every menu name must have a line here and no line may name something that is not in a menu.
// WHY (creator 2026-12-20): the menus were bare names, so the WAM guessed what they meant (tiptoe=walk, object_flip flipping a jar, an awning in the dialogue). A name in a menu is a PROMISE of a picture: this file states the promise.
// Pure, no node-only code. Write what the code really draws; if unsure, say less. When art changes, change the line here (the check cannot judge looks).
import * as M from "./menus";

export type Group = "props" | "actions" | "emotes" | "expressions" | "sfx" | "music" | "camera_moves" | "screen_effects" | "transitions" | "text_styles" | "move_how";

/** group -> menu name -> what the viewer sees or hears. Keep each line short (under 16 words): the WAM reads all of them. */
export const CATALOG: Record<Group, Record<string, string>> = {
  props: {
    pie: "baked pie in a silver tin, red filling, lattice top",
    cake: "two-tier pink cake, white icing, one red cherry",
    bread: "golden loaf with cut marks",
    cookie: "round chocolate-chip cookie",
    key: "gold key with a round head",
    letter: "cream envelope with a red wax seal; the story can open it",
    map: "folded cream map, dotted red path to an X; the story can open it",
    gift_box: "blue gift box, gold ribbon and bow; the story can open it",
    balloon: "one red balloon on a string; can go flat",
    umbrella: "purple umbrella; open or closed",
    flower: "pink flower on a green stem; can wilt",
    coin: "gold coin with a star on it",
    gem: "cut blue gem with white glints",
    flashlight: "grey flashlight with a red switch; off or shining",
    basket: "woven tan basket with a handle; empty or full",
    sand_castle: "yellow sand castle with two towers and a red flag",
    trophy: "gold trophy cup on a brown base",
    clock: "small brass wrist clock on a worn leather strap",
    calculator: "grey palm-size calculator, cracked dark screen, one red button",
    pen: "short chewed wooden pen with a steel nib and a chain link",
    banana: "yellow curved banana with brown tips", carrot: "orange carrot with three green leaves", apple: "round red apple with a leaf", egg: "one cream egg", fish: "small blue fish with a darker tail",
    crown: "gold crown with red and blue jewels (as a thing, not worn)", candle: "cream candle on a dish with an orange flame", coin_bag: "tied brown money sack with a star coin; the story can open it",
    padlock: "gold padlock with a grey loop; the story can open it", box: "taped brown cardboard box; the story can open it", ball: "red ball with a white stripe", ice_cream: "pink scoop with a cherry on a cone",
    ticket: "yellow ticket with a red star and notched sides",
    phone: "blue mobile phone with a lit screen", cup: "mint mug of hot tea, steam above it", book: "red storybook with a gold star; the story can open it",
  },
  actions: {
    idle: "stands still; ENDS the action before it (use it to cancel float_up, fall_over, faint)",
    bounce: "three quick happy bounces on the spot (0.9 s)",
    hop: "one small hop (0.5 s)",
    jump: "one big jump with both arms up (0.9 s)",
    spin: "one quick spin on the spot (0.8 s)",
    nod: "head nods yes (0.8 s)",
    shake_head: "head shakes no (1 s)",
    wave: "right arm waves hello (1.8 s)",
    point: "right arm points forward (1.4 s); does not aim at a particular object",
    shiver: "fast small shaking, cold or scared (1.4 s)",
    tremble: "bigger slower shaking, very scared (2.2 s)",
    dance: "wiggle-dance with swinging arms (2.6 s)",
    fall_over: "tips over backwards and STAYS lying until another action",
    faint: "slowly sinks over backwards and STAYS lying until another action",
    look_left: "turns the face to the left and stays",
    look_right: "turns the face to the right and stays",
    lean_in: "leans forward, nosy (2.2 s)",
    back_away: "leans and steps back, uneasy (1.8 s)",
    run_across_left: "EXIT: runs off the left edge of the screen",
    run_across_right: "EXIT: runs off the right edge of the screen",
    walk_out_left: "EXIT: walks off the left edge of the screen",
    walk_out_right: "EXIT: walks off the right edge of the screen",
    vanish_poof: "NOT BUILT. Use an exit with 'poof' instead",
    droop: "body dips and goes slack for a beat, then recovers: drained, deflated, a bad feeling (1.2 s)",
    somersault: "the CHARACTER flips over once in the air and lands (1 s). It never flips an object",
    float_up: "the character drifts slowly up off the ground and STAYS up until another action (idle)",
    slam_down: "raises a hand, slams it down hard, leans in: slamming, stamping, a ruling (1.2 s). Hits nothing visible",
    jolt_back: "hard jerk backwards, then settles: yanked, shocked by a pull (1.4 s)",
    dragged_back: "slides backwards flat on the belly, then scrambles back (3 s): dragged away",
    lifted_up: "yanked up by one arm, feet off the ground, dangling, then dropped (3 s)",
    sit: "plops down low and wide and STAYS until another action or a walk (no chair is drawn under it)",
    bow: "bows deeply from the middle, then straightens (1.6 s)",
    clap: "claps both hands quickly (1.8 s)",
    shrug: "both hands up and out, head tilted: who knows (1.5 s)",
    thump_chest: "beats the chest with both hands in turn, puffed up: showing off (1.8 s)",
    hug: "leans in with both arms out and holds (2.4 s); use it on two characters standing together",
    pat: "one paw strokes a friend's head (2.2 s)",
    hold_hands: "reaches a paw to a friend and holds (3 s; both characters do it)",
    stir: "one paw circles as if stirring a pot (2.4 s)",
    sweep: "holds a broom and sweeps side to side (2.4 s)",
    scrub: "rubs fast with a sponge, leaning in (2.4 s): washing, wiping, cleaning",
    draw: "head down, paw scribbling with a brush or crayon (2.4 s)",
    hammer: "taps with a little hammer (2.4 s): fixing or building",
    cover_mouth: "both hands over the mouth: a secret, shock, a held-back giggle (1.8 s)",
    cover_eyes: "both hands over the eyes: hiding, don't look, fear (1.8 s)",
    lie_down: "sits a moment, rolls onto the back and STAYS until idle or a walk (no bed needed)",
    high_five: "right hand raised and slapped together with a friend's (1.6 s); give it to two characters",
    blow: "brings the right hand to the mouth, leans in and puffs (1.6 s): blowing out a candle",
    stretch: "both arms up high, body stretched tall (1.8 s): waking up, tired, relaxed",
    look_up: "tips the head back to look up (1.8 s): the sky, something high, a thought",
  },
  emotes: {
    exclaim: "big red exclamation mark beside the head: shock, alarm, a discovery",
    question: "blue question mark beside the head: confusion, a puzzle",
    heart: "pink heart that pulses: love, affection",
    sweat_drop: "blue sweat drop sliding down: nervous, awkward, caught",
    anger_mark: "red cross-shaped anger veins: annoyed, furious",
    sparkle: "three gold sparkles twinkling: delight, magic, something shiny",
    zzz: "lavender Z letters floating up: asleep, bored",
    idea_bulb: "glowing yellow light bulb: an idea",
    music_note: "blue music note swaying: humming, happy mood",
    dots: "white speech bubble with three bouncing dots: speechless, thinking, awkward silence",
    skull_dramatic: "white shaking skull: 'I am dead', doom",
  },
  expressions: {
    neutral: "calm default face", happy: "smiling", laugh: "open-mouth laughing", excited: "wide eyes, big smile", sad: "downturned, watery eyes",
    cry: "tears streaming", angry: "frowning, angry brows", scared: "wide eyes, small mouth", surprised: "round eyes, open mouth", shy: "blushing, looking down",
    smug: "half-closed eyes, sly grin", sleepy: "droopy eyes", confused: "uneven brows, wavy mouth", love: "heart eyes", mischievous: "sneaky grin, one brow up", determined: "set mouth, focused brows",
  },
  sfx: {
    pop: "short bubbly pop (marimba)", boing: "springy boing (marimba)", ding: "single bright vibraphone ding",
    sparkle: "fast tinkly celesta run", shimmer_chime: "rising shimmering chime run: magic, a big reveal", thud: "a soft round boop that drops in pitch",
    giggle_tinkle: "tinkling celesta giggle", door_knock: "three little marimba taps",
    bell_double_bright: "bright double bell ding: happy arrival", sizzle: "little bubbly pips", bubble: "three rising bubble pops", wind: "a soft airy hoo-oo", rain_loop: "soft musical pit-pat",
    blip_up: "tiny rising blip", phone_ring: "toy phone trill", plop: "small marimba plop", ding_rising_pair: "two rising bright dings: right answer, success",
    sting_rising_bright: "bright rising orchestral sting: good surprise", sting_cheerful_close: "cheerful closing sting", clink: "a few gentle kalimba plinks: coins or gems",
    munch: "two tiny soft chomps: eating", swish: "two soft sliding swishes: sweeping", tap_tap: "three little wooden taps: fixing", firework: "a soft rising whistle and a twinkly pop",
  },
  music: {
    cozy_slow: "warm slow loop: calm, home, tender, quiet happiness", bouncy_happy: "light cheerful loop", quirky_playful: "odd playful loop: silly, puzzling, busy",
    hopeful_march: "steady optimistic march: setting off, a plan", sneaky_creeping: "quiet tiptoeing loop: mystery, sneaking", tender_sad: "soft slow sad loop",
    triumphant_bright: "warm glad loop: a win", uneasy_drone: "low unsettling drone: dread", silence: "no music at all: the music just stops, so never use it in a happy scene",
  },
  camera_moves: {
    static: "camera still (the app already follows the speaker in a built place)", slow_zoom_in: "slow 8% push-in over the scene", slow_zoom_out: "slow 8% pull-back over the scene",
    punch_in: "sudden zoom-in on the moment: a reveal, a cliffhanger", punch_out: "sudden zoom that eases back", pan_left: "view slides left", pan_right: "view slides right", pan_up: "view slides up", pan_down: "view slides down",
    shake_small: "small shake: impact, nerves", shake_big: "big shake: crash, quake", whip_left: "fast blurry whip to the left and back", whip_right: "fast blurry whip to the right and back",
    follow: "leans in on a character (target must be a character id)", dutch_tilt: "picture tilts slightly: wrongness, unease", push_to_face: "zooms onto one character's face (target must be a character id)",
  },
  screen_effects: {
    vignette: "dark edges, focus on the centre", flash_white: "short white flash: shock, a camera flash", flash_red: "short red flash: danger", desaturate: "colour drains to grey",
    memory_sepia: "brown old-photo look: a memory", night_tint: "blue night wash", sunset_tint: "orange wash", rain: "falling rain over the picture", snow: "falling snow",
    sparkles: "gold sparkles burst", confetti: "colourful confetti falls", hearts_float: "pink hearts float up", speed_lines: "fast streaks: speed, a rush",
    shock_lines: "burst lines around the screen: a shock", dizzy_swirl: "swirling spiral: dizzy, hypnotized", spotlight: "dark except a circle on one character (target must be a character id)",
    letterbox: "black bars top and bottom: a dramatic beat", steam: "soft white wisps rising from the bottom of the frame",
    leaves: "orange and red leaves drifting down", butterfly: "one butterfly flutters in, rests, flutters off (5 s)",
    fireworks: "the sky dims and coloured bursts pop (4 s)", lights_out: "the whole picture goes dark blue, as if the lamp was switched off",
  },
  transitions: {
    cut: "plain cut (the default)", fade_black: "fade through black: a change of PLACE", time_skip: "fade to black, half a second of black, the next line shows as a caption: a jump in TIME",
    pop_wipe: "colour circle wipe", slide_left: "next scene slides in from the right", slide_right: "next scene slides in from the left", slide_up: "next scene slides up",
    whip_pan: "fast whip blur to the next scene", zoom_through: "zoom through into the next scene", fade_white: "fade through white", star_wipe: "star-shaped wipe", flip_card: "scene flips like a card",
  },
  text_styles: {
    title: "big white words near the top, about 2 seconds (the episode title, a hook word)",
    aside: "small italic cream note low on the screen: a joke caption, a label",
    sfx_comic: "huge yellow comic word with a red outline, tilted: BANG, SPLAT",
    chapter: "pink pill label near the top: a place or time label",
  },
  move_how: {
    walk: "normal walking pace", run: "faster than walking (the walking seconds in THE WORLD tell how much)", hop: "bouncy hopping", sneak: "slow, low tiptoe: use it for sneaking; there is no 'tiptoe' name anywhere else",
  },
};

/** Which menu each group must cover (catalog-check.ts uses this). */
export const GROUP_MENU: Record<Group, readonly string[]> = {
  props: M.PROPS, actions: M.ACTIONS, emotes: M.EMOTES, expressions: M.EXPRESSIONS, sfx: M.SFX, music: M.MUSIC,
  camera_moves: M.CAMERA_MOVES, screen_effects: M.SCREEN_EFFECTS, transitions: M.TRANSITIONS, text_styles: M.TEXT_STYLES, move_how: M.MOVE_HOW,
};

/** What each group is used for (the WAM must not mix them up: `walk` is a move_how, never an action). */
const TITLE: Record<Group, string> = {
  props: "PROPS (things in the story: carried by ONE character at a time, or lying at a spot. Each is ONE still picture about a forearm big. It never moves by itself: it cannot open, break, spill, fill, light up, flip or change)",
  actions: "ACTIONS (a body motion of ONE character; event type \"action\". An action never moves a prop or a second character. Walking is NOT an action: use a move event)",
  emotes: "EMOTES (a small icon that pops up beside a character's head for about 1.6 s; event type \"emote\". An icon is never a face: not allowed as \"expression\")",
  expressions: "EXPRESSIONS (the face; event type \"expression\" or an actor's \"expression\")",
  sfx: "SFX (sound effects; event type \"sfx\"; the name says how it SOUNDS, use it anywhere it fits the feeling)",
  music: "MUSIC (background loops; scene \"music\" track)",
  camera_moves: "CAMERA MOVES (scene \"camera\" or a camera event)",
  screen_effects: "SCREEN EFFECTS (an overlay on the whole picture; event type \"screen\")",
  transitions: "TRANSITIONS (how a scene ends; \"transitionOut\")",
  text_styles: "ON-SCREEN TEXT STYLES (\"onScreenText\": keep it to 1 to 5 words)",
  move_how: "MOVE HOW (the \"how\" field of a move event: how a character TRAVELS between spots. These are NOT action names and NOT palette names)",
};

const ORDER: Group[] = ["props", "actions", "emotes", "expressions", "move_how", "sfx", "music", "camera_moves", "screen_effects", "transitions", "text_styles"];

/** Text for the prompts. `built` = names that are really drawn/coded per group (a name not in it is shown as NOT BUILT: choosing it costs new art). */
export function catalogText(groups: Group[] = ORDER, built: Partial<Record<Group, readonly string[]>> = {}): string {
  return ORDER.filter(g => groups.includes(g)).map(g => {
    const have = built[g];
    const lines = Object.entries(CATALOG[g]).map(([name, what]) => `- ${name}: ${what}${have && !have.includes(name) && !/NOT BUILT/.test(what) ? " [NOT BUILT yet]" : ""}`);
    return `${TITLE[g]}\n${lines.join("\n")}`;
  }).join("\n\n");
}

/** Problems between the catalog and the menus (empty = fine). */
export function catalogProblems(): string[] {
  const out: string[] = [];
  for (const g of ORDER) {
    const menu = GROUP_MENU[g], cat = CATALOG[g];
    for (const n of menu) if (!cat[n] || !cat[n].trim()) out.push(`catalog.ts: ${g} "${n}" is in the menu but has no description. Add one line saying what the viewer sees or hears.`);
    for (const n of Object.keys(cat)) if (!menu.includes(n)) out.push(`catalog.ts: ${g} "${n}" has a description but is not in the menu any more (renamed or removed?). Delete or rename the line.`);
  }
  return out;
}

// ---------- what the app can NOT do (the WAM designs stories inside these walls) ----------
export const LIMITS = `WHAT THE APP CAN AND CANNOT SHOW (design every story inside these walls; they are facts, not preferences)
- CAN: a cute animal with a big face that talks, walks between named spots, stands, enters or leaves through a door or screen edge, shows one of 16 faces, does ONE body action at a time, shows a small icon beside its head, carries ONE prop, picks up / puts down / gives / reveals a prop (a pocket needs an apron; a bag needs a backpack). Scenery stays still. Sound effects, music, camera moves and screen effects add feeling.
- CAN ALSO: show ONE prop big in the middle of the screen for two seconds (a CLOSE-UP, at most 2 per episode). Use it for the thing the story turns on.
- NEVER write a turn that needs an object or a body to LOOK DIFFERENT: blank or stamped paper, ink or wetness, upside down, a black or marked paw, writing that appears, a detail on a thing. The picture cannot change. Tell a change with a DIFFERENT listed thing appearing, leaving or being given.
- CANNOT: animate a prop or the scenery (nothing opens, breaks, spills, flips, grows, glows, counts itself or moves by itself; a character's action never touches an object). Show a crowd or any extra character (only the cast, at most 3 on screen). Show more than 2 props at one spot. Show writing a viewer must read (on-screen text is 1 to 5 words). Show anything far away, tiny or fast: a picture is a flat side view. Show two things happening in two places at once.
- A prop is ONE still picture, a bit bigger than a bunny's hand. "Forty-three jars" cannot be shown: the story can show ONE jar, or two, and the words say the number. A joke that needs the viewer to count, read or compare small things on screen will fail.
- A prop never appears by itself in mid-scene: it lies at a spot from the moment we first see that place, or a character brings it (put_down, give, reveal). A "discovery" is a face, an icon and the camera finding it.
- Time: every episode is about 90 seconds, in ONE place and ONE time of day where possible. Each new place or time jump costs the viewer attention.
- What the viewer sees must match what is said. A character may only talk about something as visible if it is a prop of the story or part of the PLACE (see PLACES). Never mention scenery that is not listed there (no "that window", "that awning", "the clock on the wall" unless it is listed).
- Anything not in the lists below costs new art (it goes on a BUILD LIST). The story still comes first, but only a twist, a finale or a cliffhanger is worth a new thing.`;

// ---------- the built places: exactly what is drawn and which spots exist ----------
export const PLACES = `THE BUILT PLACES (what each really shows). Scenery is BACKGROUND ONLY: a character may stand at it, walk to it or point toward it, but nothing in it can break, open, be climbed, be hoisted, be hung, change or be the subject of a plot point. Only props and characters carry the story. Scenery not listed here does not exist and must not be talked about.
burrow_village (daylight village of bunny burrows, three screens wide): a bench under a tree (tree_bench), a bakery with a window (bakery_window) and a door (bakery_door), a well (well), a flower cart (flower_cart), a stretch of path just past it (path), a house with a door (house_door) and a window (house_window), a wooden signpost on the far right (signpost). Moving clouds and chimney smoke.
bakery_inside (a warm bakery, two screens wide): a street door (street_door), flour sacks (flour_sacks), a glass display case (display_case), a shop counter (counter), a big oven with fire (oven), a kitchen door (kitchen_door). Pendant lamps; steam on the window sill.
market (a cobbled market street in front of town houses, two screens wide): a barrel and drain (cobbles), a cart wheel (wheel), a rickety cart stall with a counter and a patched striped awning over it (cart), a small table (ledger_table), the bakery shopfront with its red door, loaf sign and bread in the window (bakery_door), a stack of crates (crate_stack). One swinging lantern. The spots are named for the first story that used them: the names are only places to stand.
park (a sunny green park, two screens wide): an arched wooden gate (park_gate), a big old tree (oak_tree), a wooden bench (park_bench), a red checked picnic blanket with a basket (picnic_blanket), a lamp post (lamp_post), a small pond with lily pads and reeds (pond). White fence, bunting, flowers and hills behind.
home_living (a cosy home, two screens wide): the front door (front_door), a sofa (sofa), a window with curtains (window), a table with a cloth (table), a bookshelf (bookshelf), a bed (bed). Floor lamp and pictures.
NOT DRAWN YET (choosing one costs a whole new backdrop: only if the story cannot work in a built place): street, cafe_inside, shop_inside, home_bedroom, pond, forest_path, beach, rooftop.
SPECIES: drawn = bunny, rat, chimp. NOT drawn = cat, dog, bear, fox, pig (they would show as a bunny in their own colors).
ACCESSORIES drawn = head: bow_red, bow_blue, top_hat, sun_hat, bandana, crown, flower_crown; face: glasses_round, glasses_sun; neck: scarf_red, scarf_blue, necklace, bowtie; body: apron, cape; back: backpack. Everything else in the accessory menus is NOT drawn yet. Pockets exist only with an apron (sweater and raincoat are not drawn); a bag exists only with a backpack.`;
