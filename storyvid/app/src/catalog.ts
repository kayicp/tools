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
    letter: "cream envelope with a red wax seal",
    map: "folded cream map, dotted red path ending in an X",
    gift_box: "blue gift box, gold ribbon and bow",
    balloon: "one red balloon on a string",
    umbrella: "open purple umbrella",
    flower: "pink flower on a green stem",
    coin: "gold coin with a star on it",
    gem: "cut blue gem with white glints",
    phone: "dark phone, blue screen, one yellow button",
    flashlight: "grey flashlight with a red switch",
    basket: "woven tan basket with a handle",
    trophy: "gold trophy cup on a brown base",
    sign_question: "wooden post with a yellow board showing a brown question mark",
    ledger: "fat dark-brown book, brass corners, ribbon, label with ruled columns",
    chime: "small brass hand bell with a curved wooden handle",
    clock: "small brass wrist clock on a worn leather strap",
    calculator: "grey palm-size calculator, cracked dark screen, one red button",
    rope: "braided tan rope coil, one flat-cut end, iron hook on the other",
    pen: "short chewed wooden pen with a steel nib and a chain link",
    jar: "squat glass jar of amber honey, cork lid, cream label",
    thread: "one thin shiny gold cord lying in loose curves, frayed end and a tied loop",
    bowl: "round cream clay bowl, warm steam rising",
    chair: "low honey-colored wooden chair, one front leg shorter",
    switch: "big brass lever on a plate with a black knob, lever up",
    broom: "stubby twig broom, bound straw head",
    stamp: "chunky ink stamp, wooden handle, wet black pad",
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
    star_eyes: "two gold stars: amazed, starstruck",
    skull_dramatic: "white shaking skull: 'I am dead', doom",
    seeing_double: "two tiny identical white heads blinking together: two of the same thing, a copy, a double",
    broken_cord: "short gold cord snapping in two, fibres flying: a rule, promise or bond just broke",
  },
  expressions: {
    neutral: "calm default face", happy: "smiling", laugh: "open-mouth laughing", excited: "wide eyes, big smile", sad: "downturned, watery eyes",
    cry: "tears streaming", angry: "frowning, angry brows", scared: "wide eyes, small mouth", surprised: "round eyes, open mouth", shy: "blushing, looking down",
    smug: "half-closed eyes, sly grin", sleepy: "droopy eyes", confused: "uneven brows, wavy mouth", love: "heart eyes", mischievous: "sneaky grin, one brow up", determined: "set mouth, focused brows",
  },
  sfx: {
    pop: "short bubbly pop (marimba)", boing: "springy boing (marimba)", whoosh_short: "quick airy swish", whoosh_long: "long airy sweep", ding: "single bright vibraphone ding",
    sparkle: "fast tinkly celesta run", shimmer_chime: "rising shimmering chime run: magic, a big reveal", thud: "soft low conga thud", squeak: "tiny high squeak (piccolo)",
    gasp: "quick breathy gasp", record_scratch: "record scratch: everything stops", tada: "bright harp and strings fanfare: ta-da", trombone_wah_down: "sad trombone wah-wah-wah: a big funny fail",
    giggle_tinkle: "tinkling celesta giggle", tiptoe_steps: "two very soft sneaky steps", door_open: "creaky door opening", door_knock: "three woodblock knocks",
    bell_double_bright: "bright double bell ding: happy arrival", cash_register: "cash register ka-ching", splash: "water splash with bubbles", crunch: "crisp crunch",
    munch: "three soft chewing munches", sizzle: "frying sizzle", bubble: "three rising bubble pops", wind: "soft wind gust", rain_loop: "steady rain",
    footstep_soft: "one soft footstep", blip_up: "tiny rising blip", slide_and_thud: "trombone slide then a thud: slip and fall", crash_small: "small clatter of things falling",
    crash_big: "big cymbal crash with a thud", drum_roll: "rising drum roll: suspense", cymbal_hit: "one cymbal hit", heartbeat: "two low heartbeats: fear, tension",
    phone_ring: "old telephone ring", click_snap: "dry click: something snaps into place", zip: "fast zip or scrape", plop: "small marimba plop", boom_soft: "soft deep boom",
    dull_low_pair: "two low bassoon notes: wrong answer, a small failure", ding_rising_pair: "two rising bright dings: right answer, success",
    sting_rising_bright: "bright rising orchestral sting: good surprise", sting_sliding_down: "clarinet slide down: letdown", sting_dark_hit: "dark tremolo hit: the cliffhanger sting",
    sting_cheerful_close: "cheerful closing sting", twang: "one sharp high plucked string, short and a little mean: a tight cord snapping", clink: "many tiny hard glass ticks: coins or gems knocking",
    rapid_taps: "fast flat mechanical tapping, like a printer or stamping machine",
  },
  music: {
    cozy_slow: "warm slow loop: calm, home, tender, quiet happiness", bouncy_happy: "light fast cheerful loop", quirky_playful: "odd playful loop: silly, puzzling, busy",
    hopeful_march: "steady optimistic march: setting off, a plan", sneaky_creeping: "tiptoeing plucked loop: mystery, sneaking", tender_sad: "soft slow sad loop",
    triumphant_bright: "bright big loop: a win", uneasy_drone: "low unsettling drone: dread", silence: "no music (use once, for one dramatic moment)",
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
    walk: "normal walking pace", run: "faster than walking (the walking seconds in THE WORLD tell how much)", hop: "bouncy hopping", sneak: "slow, low tiptoe: use it for sneaking (pair with the sfx tiptoe_steps); there is no 'tiptoe' name anywhere else",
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
  emotes: "EMOTES (a small icon that pops up beside a character's head for about 1.6 s; event type \"emote\")",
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
- CANNOT: animate a prop or the scenery (nothing opens, breaks, spills, flips, grows, glows, counts itself or moves by itself; a character's action never touches an object). Show a crowd or any extra character (only the cast, at most 3 on screen). Show more than 2 props at one spot. Show writing a viewer must read (on-screen text is 1 to 5 words). Show anything far away, tiny or fast: a picture is a flat side view. Show two things happening in two places at once.
- A prop is ONE still picture, a bit bigger than a bunny's hand. "Forty-three jars" cannot be shown: the story can show ONE jar, or two, and the words say the number. A joke that needs the viewer to count, read or compare small things on screen will fail.
- A prop never appears by itself in mid-scene: it lies at a spot from the moment we first see that place, or a character brings it (put_down, give, reveal). A "discovery" is a face, an icon and the camera finding it.
- Time: every episode is about 90 seconds, in ONE place and ONE time of day where possible. Each new place or time jump costs the viewer attention.
- What the viewer sees must match what is said. A character may only talk about something as visible if it is a prop of the story or part of the PLACE (see PLACES). Never mention scenery that is not listed there (no "that window", "that awning", "the clock on the wall" unless it is listed).
- Anything not in the lists below costs new art (it goes on a BUILD LIST). The story still comes first, but only a twist, a finale or a cliffhanger is worth a new thing.`;

// ---------- the built places: exactly what is drawn and which spots exist ----------
export const PLACES = `THE BUILT PLACES (what each really shows). Scenery is BACKGROUND ONLY: a character may stand at it, walk to it or point toward it, but nothing in it can break, open, be climbed, be hoisted, be hung, change or be the subject of a plot point. Only props and characters carry the story. Scenery not listed here does not exist and must not be talked about.
burrow_village (daylight village of bunny burrows, three screens wide): a bench under a tree (tree_bench), a bakery with a window (bakery_window) and a door (bakery_door), a well (well), a flower cart (flower_cart), a house with a door (house_door) and a window (house_window), a wooden signpost on the far right (signpost). Moving clouds and chimney smoke.
bakery_inside (a warm bakery, two screens wide): a street door (street_door), flour sacks (flour_sacks), a glass display case (display_case), a shop counter (counter), a big oven with fire (oven), a kitchen door (kitchen_door). Pendant lamps; steam on the window sill.
market (a cobbled market street in front of town houses, two screens wide): a barrel and drain (cobbles), a cart wheel (wheel), a rickety cart stall with a counter and a patched striped awning over it (cart), a small table (ledger_table), a shelf (hat_shelf), a stack of crates (crate_stack). One swinging lantern. The spots are named for the first story that used them: the names are only places to stand.
debt_tower (a tall round room of paper, two screens wide): a door (tower_door), stairs made of stacked ledgers (ledger_stairs), a shelf of portraits, ledgers and jars (bunny_shelf), a desk with a green lamp (desk), a wide arched window high up that shows the time of day (bell_window: a character may only appear in it, never walk to it), a squat brass bell on a wall bracket (bell_bracket). Dusty and lamp-lit.
NOT DRAWN YET (choosing one costs a whole new backdrop: only if the story cannot work in a built place): street, cafe_inside, shop_inside, home_living, home_bedroom, park, pond, forest_path, beach, rooftop.
SPECIES: drawn = bunny, rat. NOT drawn = cat, dog, bear, fox, pig (they would show as a bunny in their own colors).
ACCESSORIES drawn = head: bow_red, bow_blue, top_hat, sun_hat, bandana; face: glasses_round; neck: scarf_red, scarf_blue, necklace, bowtie; body: apron, cape; back: backpack. Everything else in the accessory menus is NOT drawn yet. Pockets exist only with an apron (sweater and raincoat are not drawn); a bag exists only with a backpack.`;

// ---------- craft rules shared by the prompts (creator 2026-12-21: "I own the premise; teach the WAM to decide everything else; make it entertaining and kawaii") ----------
/** The creator's premise is law. Used by every prompt that reads or rewrites the story. */
export const PREMISE_LOCK = `PREMISE LOCK (the creator owns the story)
- The creator's IDEA (in the bible: the PREMISE line) is LAW. Everything it says is LOCKED: every named character, species, place, object, event, rule, twist, ending and tone word. Never change, replace, drop, soften or "improve" a locked thing. Never add a second big idea that competes with it.
- Everything the creator did NOT say is OPEN. You decide the open things, and you decide them well. Never ask the creator a question.
- If a locked thing cannot be shown by the app, keep what it MEANS and change only how it is SHOWN. If your answer has an ASSUMPTIONS line, write it there as "ADAPTED: <locked thing> is shown as <how>". If its meaning cannot be kept, write "CANNOT SHOW: <thing> because <reason>" and still finish the work.
- A thing the creator names that the app has no art for yet is NOT a reason to adapt it: write it as new:name (in outlines NEW: and a plain description), the same name every time, and never swap it for a look-alike. It is always worth building, whatever the budget says.
- When two open choices are equally good, pick the one closest to the creator's own words and tone.`;

/** How to fill the gaps like a good showrunner (p01 only). */
export const DECIDE = `HOW TO DECIDE THE OPEN THINGS (the creator wrote the premise; you fill every gap like a good showrunner)
- Cast size: the fewest main characters the premise needs, at least 2. A 3rd when the premise has a conflict that two cannot carry. A 4th only if the premise names one. Every main character is needed in at least half of the episodes.
- Cast contrast: every character has ONE trait that causes trouble (the FLAW) and a different WAY of talking. Pair opposites: one who rushes and one who worries; one who believes everything and one who checks everything.
- Species: only DRAWN species (see THE BUILT PLACES), bunny by default; another drawn species for the one who is "different" or the schemer.
- Names: two syllables, soft sounds, easy to say aloud, different first letters and different sounds (Momo, Kiki and Lulu are good; Mimi and Momo together are bad).
- Colors: soft pastel main colors, a different main color for every character, a cream or white belly, one small accent. Each character is recognizable as a blob of color alone.
- Accessories: one per character is enough: the one that shows who they are (glasses = careful, apron = busy, cape = dramatic, backpack = traveler, bow = sweet).
- Tone: if the premise names none, it is "cozy and funny, with small soft stakes": the worst that happens is a spilled pie, a broken promise or a hurt feeling. Never harm.
- Places: the fewest BUILT places that hold the premise (1 or 2), and the one that makes the engine easiest to SEE.
- Engine: the premise's central question turned into a pattern that repeats ("something is wrong, we look, a surprise, a bigger question").
- Season arc: if the premise gives an ending, write the arc BACKWARDS from it: episode 8 delivers it, episode 7 is the lowest point, episodes 1 and 2 set up the want and the rules, episodes 3 to 6 each add a complication AND pay off an earlier clue or gag. If the premise gives no ending, make one that changes how we see the whole season.
- Running gags: at most one per character, born from the flaw, returning with a small change each time.
- Catchphrases: at most 4 words, sing-song, easy to quote.`;

/** What makes an episode entertaining (p01, p03, p05, p06). */
export const ENTERTAIN = `WHAT MAKES AN EPISODE ENTERTAINING (check every episode against this)
- ONE clear want in the first 15 seconds that a 10-year-old could say in one sentence.
- The character's own FLAW makes the trouble worse: the joke comes from who they are, not from random luck.
- Escalation in threes: try, fail, fail bigger. Each failure is funnier, not just longer.
- The twist is a surprise that was fair: the viewer can look back and find the clue.
- One warm moment per episode: a small kindness, a shared look, a hug-sized beat. Cute works when the viewer LOVES the characters, not only laughs at them.
- At least once per episode, pay off an earlier gag or clue (callbacks make people rewatch and comment).
- Contrast: two characters react differently to the same event, and the difference is the joke.
- Never: characters who simply agree; a joke that is explained; cruelty or humiliation as the joke; random events with no cause; more than one new rule to learn in an episode.`;

/** Beat mix (p05, p06): a SILENT beat has no words, so too many of them made 90 seconds impossible (dry run 2026-12-21). */
export const BEAT_MIX = `BEAT MIX (this decides whether an episode reaches 90 seconds: a SAID beat becomes 4 or 5 spoken lines, a SHOWN beat 1 or 2, a SILENT beat none)
- Every episode has at least 3 SAID beats and 2 or 3 SILENT beats. One SILENT beat comes right after the TWIST (the reaction). Never 3 SAID beats in a row.
- SAID beats are the long ones (about 15 to 20 seconds). SHOWN and SILENT beats are short (about 3 to 8 seconds).`;

/** Kawaii for text, video and audio, in names the app really has (p01, p05, p07, p08). */
export const KAWAII = `KAWAII STYLE (the creator wants the text, the video and the audio to feel cute and warm; this is how, using only what the app really has)
TEXT
- Short, soft, playful words in a sing-song rhythm. A few small exclamations ("Oh no!", "Yay!", "Eep!", "Hmm?") and sound-words ("boing", "poof", "plop") used lightly. A catchphrase is tiny.
- Gentle teasing only ("silly", "oopsie"). Nobody is mean. Arguments are fussy, not angry.
- The narrator is warm and a little amused, like a bedtime storyteller.
- On-screen text is 1 to 3 cute words (a sound-word, a feeling, the title), never a sentence.
VIDEO
- Soft pastel fur (never dark), big faces, cream bellies. Feelings are big and cute: faces shy, love, excited, happy; icons heart, sparkle, star_eyes, and sweat_drop for a flustered moment. Being scared is a little shiver (action shiver, face scared), never horror.
- Joy gets sparkles: screen effects sparkles, hearts_float and confetti on happy peaks. Use flash_red, desaturate, shock_lines, dutch_tilt and spotlight only for a joke.
- Gentle camera: slow_zoom_in, push_to_face for an adorable reaction, punch_in for the one big moment, small shakes only.
- Day and sunset are the cutest times; night is cozy (night_tint with cozy_slow). Danger is soft peril: worry and wobble, never harm.
AUDIO
- Music: cozy_slow or bouncy_happy by default, quirky_playful for silly, hopeful_march for setting off, tender_sad for a sweet sad moment. uneasy_drone only as a joke.
- Sound effects, soft and tinkly: pop, boing, sparkle, giggle_tinkle, shimmer_chime, squeak, blip_up, plop, ding, bell_double_bright, tada. trombone_wah_down for a funny fail. Avoid crash_big, boom_soft and heartbeat unless the moment is a joke (sting_dark_hit stays: it is the cliffhanger sound).
- The creator records the voice: write short lines that are easy to say in a light, smiling voice.`;

/** The picture-and-sound half of KAWAII, for p08 (which copies the words and never writes them). */
export const KAWAII_STAGING = `KAWAII STYLE (make the picture and the sound feel cute and warm)\n${KAWAII.slice(KAWAII.indexOf("VIDEO\n"), KAWAII.indexOf("\n- The creator records the voice"))}`;
