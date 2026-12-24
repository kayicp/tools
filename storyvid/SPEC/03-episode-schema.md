# 03 — Episode & Series schema (v1.0)

Authoritative code: `app/src/schema.ts` (shape), `app/src/menus.ts` (every allowed menu name) and
`app/src/pace.ts` (every length/pace number). If this document and the code disagree, the CODE wins:
fix this document and note it in `STATE.md`. (Old docs say kiki/pipi/aiai/COMMS: read those as "the one agent"; COMMS no longer exists.)
The menu lists are NOT duplicated here (lean project): read `menus.ts`.

Principles
1. WAM only writes story prose, voiceover lines, and **choices from fixed menus**. Never
   coordinates, pixels, seconds, hex colors.
2. Timing is anchored to voiceover **line ids and quoted words**. The app resolves real
   times from the recorded audio. Re-recording never requires editing the JSON.
3. Unknown menu names and unknown fields are validation errors with a "did you mean". Exception:
   `new:snake_case_name` is a request to build that thing (see SPEC/04 and `app/src/needs.ts`).
4. Defaults everywhere so a minimal JSON still renders.
5. The app stores no story data. The creator pastes or selects files each time.

Changes from v0.1: `word` is a quoted word (was a number); every scene's actors list is
a fresh full state; `prop hide` removes all props with that name; end card is added AFTER the
voiceover; `posting` block removed (posting kit is plain text from WAM step P10) and
`coverLine` moved to `episode.coverLine`; audio file naming is not fixed (selected by path).

---

## A. `series.json` (once per series; lives only in the WAM chats and wherever the creator saves it)

```jsonc
{
  "schemaVersion": "1.0",
  "series": {
    "title": "Crumbs & Clues",
    "slug": "crumbs-and-clues",          // lowercase, digits, hyphens. Used in output file names
    "logline": "One sentence.",
    "handle": "@yourhandle",             // watermark text; "" = none
    "captionStyle": "bouncy_pop",        // CAPTION_STYLES
    "themeColors": { "primary": "sunset_orange", "accent": "sky_blue" }   // COLORS
  },
  "cast": [                              // 2 to 6 characters, aim 3-4
    {
      "id": "mimi",                      // lowercase letters, digits, underscore
      "displayName": "Mimi",
      "species": "cat",                  // SPECIES
      "colors": { "main": "sunset_orange", "belly": "cream", "accent": "sky_blue" },
      "accessories": { "head": "baker_hat", "neck": "scarf_red" },   // slot -> ACCESSORIES[slot]. Max 1 per slot
      // accessories may also have "held": "carrot" = something this character always carries (free name, drawn in the right hand)
      "traits": ["curious", "brave"],    // story use only, not rendered
      "speechTag": "Mimi"
    }
  ],
  "locations": [
    { "id": "main_street", "backdrop": "street", "label": "Maple Street" }   // BACKDROPS
  ]
}
```

## B. `episode.json` (one per episode)

```jsonc
{
  "schemaVersion": "1.0",
  "episode": {
    "number": 1,
    "title": "The Missing Pie",
    "recap": "",                         // "" for episode 1. For N>1 the recap is ALSO written as the first voiceover line(s)
    "coverLine": "L2",                   // the app exports the frame where this line starts as the cover
    "endCard": { "show": true, "nextTeaser": "Who took it?" }
  },

  "voiceover": [                         // what the creator records. 16-24 lines, 135-160 words total (pace.ts PACE)
    { "id": "L1", "speaker": "narrator", "text": "Someone stole Mimi's pie!" },
    { "id": "L2", "speaker": "mimi",     "text": "My pie! It was right here!", "pause": 1.5 }   // pause = silent beat after this line (optional, 0.5-4 s)
  ],

  "scenes": [
    {
      "id": "S1",
      "from": "L1", "to": "L2",           // inclusive. Scenes cover every line once, in order, no gaps
      "location": "main_street",
      "timeOfDay": "day",
      "music": { "track": "bouncy_happy", "volume": 2 },   // optional; omit = keep previous
      "actors": [                         // FULL list of who is on screen in THIS scene (fresh state each scene)
        { "character": "mimi",  "slot": "center_left", "facing": "right", "expression": "happy", "enter": "hop_in_left" },
        { "character": "bruno", "slot": "right",       "facing": "left",  "expression": "neutral" }
      ],
      "props": [ { "name": "pie", "slot": "center", "enter": "pop_in" } ],
      "camera": { "move": "slow_zoom_in", "target": "mimi", "intensity": 1 },
      "events": [
        { "at": { "line": "L2", "word": "my" },    "type": "expression", "character": "mimi", "value": "surprised" },
        { "at": { "line": "L2", "word": "my" },    "type": "emote",      "character": "mimi", "name": "exclaim" },
        { "at": { "line": "L2", "word": "it" },    "type": "action",     "character": "mimi", "name": "shiver" },
        { "at": { "line": "L2", "word": "right" }, "type": "sfx",        "name": "pop" },
        { "at": { "line": "L2", "word": "right" }, "type": "camera",     "move": "punch_in", "target": "mimi", "intensity": 2 },
        { "at": { "line": "L2", "edge": "end" },    "type": "screen",     "name": "shock_lines" }
      ],
      "onScreenText": [
        { "at": { "line": "L1", "word": "someone" }, "text": "THE PIE IS GONE", "style": "title", "durationMs": 1500 }
      ],
      "transitionOut": "slide_left"
    }
  ],

  "emphasis": [ { "line": "L2", "word": "right", "style": "red_big" } ]
}
```

### Anchor object `at`
- `{ "line": "L3", "word": "pie" }`: at the start of the word "pie" in line L3.
  Matching rule: split the line on whitespace, strip punctuation from both ends of each
  word, compare lowercase. Inner apostrophes stay ("mimi's"). Write the word exactly as
  spoken in the line, without punctuation.
- Optional `"occurrence": 2` picks the 2nd time that word appears in the line (default 1).
- `{ "line": "L3", "edge": "start" | "end" }`: beginning or end of the line.
- Optional `"offsetMs"` (-200 to 4000), default 0. Up to 4000 so an event can land inside a silent beat: `{"line":"L9","edge":"end","offsetMs":500}` = 0.5 s into the pause after L9.
- `durationLines` (how many lines an effect lasts, default 1) or `durationMs`.
- Word not found: ERROR listing that line's words. Word appears more than once and no
  `occurrence`: WARNING, first one is used.
- An anchor whose line lies outside its scene's from..to: WARNING.
`emphasis` uses the same `line`, `word`, `occurrence` rules.

### Scene rules
- `actors` is the complete cast on screen for that scene. A character not listed is not on
  screen. A character that continues from the previous scene must be listed again.
- Events may only target characters listed in that scene's `actors`.
- `prop` event `op: "hide"` removes ALL props with that name. `op: "show"` needs `slot`.
- `follow` and `push_to_face` camera moves need a cast id as `target`.
- Defaults: actor `facing` toward center; `expression` neutral; `enter` none; camera
  `static`; `transitionOut` `pop_wipe` (last scene: `cut`); music continues; scene 1 without
  music uses `bouncy_happy`.

### Silence and visual beats (v1.2, creator decision 2026-12-18)
A voiceover cannot talk non-stop, and a cartoon should not say what the picture already shows.
- `voiceover[].pause` (0.5 to 4, seconds, optional) = SILENCE after that line. The app adds it to the timeline (timing.ts); nobody records it, so recordings stay one clip per line.
  Use it for a reaction after the twist, after a joke, before a surprise. Guide (pace.ts): 3 to 5 pauses per episode, about 12 s in total at most.
- A line that ends a scene fading through black (`fade_black` / `time_skip`) always gets at least 0.9 s of silence from the app (DARK_BEAT); the black starts 0.1 s AFTER the line ends. No `pause` needed for that.
- When the pause belongs to the LAST line of a scene, put one reaction event inside it (expression, emote, action or camera) anchored on that line's `edge: "end"` with `offsetMs` about 300 to 700 (never more than the pause). Silence is for the picture to tell the story.
- Captions fade out 0.3 s after a line ends, so a pause is really quiet and the viewer looks at the reaction.
- Story tags (prompts p05/p06): every outline beat is `SAID` (words carry it), `SHOWN` (picture carries it, at most one short line) or `SILENT` (no words, 1 to 3 s). Every episode has at least 3 SAID beats and 2 or 3 SILENT beats (catalog.ts BEAT_MIX), one SILENT right after the twist; never 3 SAID beats in a row. p07 turns SILENT into `PAUSE <seconds>` lines, p08 turns those into the `pause` field.
- A time jump: `transitionOut: "time_skip"`; the first line after it must start with the time cue ("Later that evening, ..."), because it is shown as a caption on the black screen. There is NO 'Later...' card.

### Timing facts
- Total video length = voiceover length + end card (up to 1.5 s). The end card is added AFTER
  the last line. Target: the finished video is 80-100 s (90 s target; pace.ts TARGET/MIN/MAX_SECONDS): lines + breaths (GAP 0.5 s, 0.65 s after a question) + pauses + end card.
- Lip flap is automatic: while a line plays, the speaker's mouth moves (narrator: nobody).
- Estimated speech speed when no audio is available: about 2 words per second (pace.ts UNIT 0.24, about 120 wpm); a real clip replaces the estimate.

### Event shapes (all have `at`)
```
{ "type":"expression","character":ID,"value":EXPRESSION }
{ "type":"action","character":ID,"name":ACTION }
{ "type":"emote","character":ID,"name":EMOTE }
{ "type":"sfx","name":SFX }
{ "type":"camera","move":CAMERA_MOVE,"target":ID|"scene","intensity":1|2|3 }
{ "type":"screen","name":SCREEN_EFFECT,"target"?:ID }
{ "type":"prop","name":PROP,"op":"show"|"hide","slot"?:SLOT,"enter"?:PROP_ENTER }
{ "type":"music","track":MUSIC,"volume"?:1|2|3 }
```

---

## C. Validation (pipi implements; plain English, with the exact fix)

Errors (block rendering): invalid JSON; unknown field; unknown menu name; unknown id
(character, location, line); scenes not covering every line exactly once in order; word not
found in line; more than 4 actors in a scene; event targeting a character not in the scene;
more than 1 accessory per slot; speaker not `narrator` or a cast id; `coverLine` unknown.

Warnings (render anyway, shown in a red box; the numbers live in pace.ts and win over this list): voiceover words outside 135-160; estimated
scene length > 5 s with fewer than 2 events; no event within the first 2 s (weak hook); same
camera move 3 scenes in a row; empty `nextTeaser` on a non-final episode; fewer than 5 or more
than 8 scenes; ambiguous word without `occurrence`; silence audit (validate.ts, 2026-12-18): fewer than 3 or more than 5 lines with `pause`,
more than 12 s of pauses, a scene whose last line has a pause but no reaction event at its `end` + offset, an `end` offsetMs that overshoots the pause (lands in the next line),
more than half of the lines spoken by the narrator, 4 narrator lines in a row.

Error report format, so the creator can paste it straight to WAM:
```
FIX THESE PROBLEMS IN YOUR JSON, THEN RETURN THE FULL CORRECTED JSON ONLY:
1. scenes[2].events[1].name: "dramatic_pop" is not allowed. Allowed sfx: pop, ... Did you mean "pop"?
2. ...
```

## E. Side-scrolling areas (v1.1: approved by creator 2026-12-17; schema + validator DONE 2026-12-18, world model / camera / rendering NOT yet)
Replaces screen slots and "fresh actors list per scene" once built. Until the renderer uses it, v1.0 above is what is drawn.
Implemented choices (2026-12-18): actor `slot` now defaults to `center` and `at` (spot name) is optional, so old episodes stay valid; `move` has `how` (default walk), `enter` has none;
for validation "on screen" = listed in the scene's actors OR has an `enter` event in that scene; a speaker not on screen is a warning; a backdrop without spots in spots.ts makes `at`/move/enter a warning (ignored).

World
- One backdrop = one separate area = one horizontal strip, 1920 px tall. Width follows what the story needs, not indoors vs outdoors: 2 screens (2160, the default for new places) or 3 screens (3240, burrow_village only so far). The ART BRIEF `width` field says which. Areas are NOT joined into one world; a transition goes between them. Ground line y=1250.
- Each backdrop declares 5-8 named spots `{ name, x, kind: ground | door | window }` in its own code.
  burrow_village: tree_bench, bakery_window, bakery_door, well, flower_cart, path, house_door, house_window, signpost.

What the WAM writes (menus only, still no coordinates)
- Actor: `{ "character": "mimi", "at": "well" }`. Used when the character first appears in that area.
- Event: `{ "type": "move", "character": "mimi", "to": SPOT | "exit_left" | "exit_right", "how": walk | run | hop | sneak }`.
- Event: `{ "type": "enter", "character": "bruno", "from": DOOR_OR_WINDOW_SPOT | "left" | "right", "to": SPOT }`.

What the app decides
- Persistence: a character stays where they are until moved or exited, across scenes. Each area remembers its
  characters' positions, so cutting away and coming back shows them where they were left.
- Nobody appears or vanishes on screen: entering is via edge, door or window; leaving is via edge or door.
- One character size per area. Characters sharing a spot are spread apart by the app.
- Camera: frames the speaker, eased, with a dead zone (no pan for small moves). Two nearby talkers are framed
  together. Narrator lines follow whoever is moving, else hold. First visit to an area gets a short establishing pan.
- Facing: walking direction while moving, else toward the speaker; never derived from screen position.
- Screen direction: exiting an area to the right means entering the next one from the left.
- Always on: ambient motion (clouds, smoke, leaves) and a soft ground shadow under each character.
- Later: depth lanes (walking behind a fence or tree).

Validation: spot must exist in that area's backdrop; `move` needs the character present in the area;
a speaker who is not in the area is a warning.

## F. Continuity rules (immersion breakers to design out; creator-confirmed marked *)
Environment: lamps lit in daytime*; time of day as a flat dim filter* (needs real per-time looks: sky colors, sun/moon, stars, lamp + window lights on only at dusk/night, shadow tone, rain for rainy);
no sun or moon at all; time of day may only move forward in one place, via a visible change, never jump day->night between scenes (validator warning);
background is lifeless (no leaf/flower sway, birds, butterflies); doors/windows never used; one door is narrower than a character (CHECK scale of door vs character);
ground line 1250 may put feet at the very back edge of the path (CHECK by overlay); camera shows 1/3 of the strip so sides are cut by design (the establishing pan teaches the place).
Characters: popping in*; replaced by other characters between scenes*; teleporting between scene slots; size changes with how many are on screen (must be one size per area);
facing flips from screen position; sliding with no walk/hop cycle; no ground shadow; not lit to match the time of day (stay bright at night); eyes/body do not turn toward the speaker;
props are labelled boxes that pop in and out; characters carry nothing; expression changes are instant; fallback bunny stands in for unbuilt species (a swap, creator dislikes).
Screen/sound: location label is always on screen (looks like debug text); no ambient sound, footsteps or door sounds; transitions between areas not built.

Continuity enforcement (app/src/continuity.ts, 2026-12-18; errors unless noted). Applies to everything that persists, not just characters:
- Characters (DONE): pop-in, teleport between areas, vanish between consecutive scenes of one area, reappear after leaving. Sudden magical appearances are explicit and animated:
  enter `from` poof | drop | dig, move `to` poof | zoom_up | dig (no bypass flag). Leaving = exit_left/right, a door spot, or a magic exit. Entering = door/window spot, edge, or magic.
- Area change (game style, creator idea 2026-12-18): leave through an edge or door spot at the end of the last scene in A (walk to the marker), then `transitionOut` fade_black (default for a change of place; pop_wipe stays for same-place cuts), then enter in B from the matching door/edge.
  Screen direction holds (exit right = enter from left): warning.
- Objects (WRITTEN 2026-12-18 in app/src/things.ts, T430 typecheck pending; item ART and BUILD LIST for items not done): things lie at a spot or are held; they never pop in or vanish.
  Declare a thing with `props.at` (spot) in the first scene at a place, otherwise it must come from a `reveal`. Events: pick_up (character must be AT the item's spot), put_down (needs a ground spot),
  give (both characters within 460 px), reveal (from a bag needs a backpack; from a pocket needs apron|sweater|raincoat). Limits: 1 item per character, 1 copy per item.
  Distance check runs on ESTIMATED timing: error if the character is >350 px from the item at the snap. Shown as labelled chips for now. Held items (`held`) stay with their owner unless given.
  Light cheats are NAMED CONVENTIONS only, no free-form exceptions (creator decision 2026-12-18, option A). `transitionOut` `time_skip` = fade through black, 0.5 s hold, no card (the caption of the first line after it carries the time cue); only after it may positions, time of day and new things change.
- Environment (PLANNED): time of day forward only (warning exists); lamps/window lights follow it; weather changes only with a visible cue; doors open/closed state persists.
- Character state (PLANNED): accessories fixed per series (already), expression carries over between scenes unless changed by an event, facing from movement/speaker (done in world.ts), speaker must be on screen (warning exists).
- Sound/camera (PLANNED): music never cuts mid-phrase without a transition; camera obeys screen direction; no jump cut of the same shot twice.

## G. Frontend (v1.1 decision 2026-12-18: creator asked for it)
One command starts a local page in the browser (`npm run app`). It replaces the terminal commands: paste story reply (validate + BUILD LIST), live scrubbable preview (Remotion Player),
pick voiceover file, render preview/final and download the MP4, copy-buttons for the WAM prompts, art gallery (old contact sheet).
Story rule: story text and audio live ONLY in the browser tab's memory (and the temp folder during a render). Nothing story-shaped is written into the project; renders are
downloaded through the browser. No localStorage unless the creator asks. Terminal stays for: install, typecheck, bench, the audio generator scripts.

## D. Examples
`SPEC/examples/series.example.json` and `SPEC/examples/episode.example.json` are TEST FIXTURES
(placeholder story). They are the only story-shaped data kept in the repo, used for tests. The few-shot pair inside the
WAM prompts is `series.world.example.json` + `episode.world.example.json` (90 s standard); older
fixtures are `*.test.json`.
