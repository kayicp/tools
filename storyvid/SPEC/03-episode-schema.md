# 03 — Episode & Series schema (v1.0)

Owner: kiki. Authoritative code: `app/src/schema.ts` (shape) and `app/src/menus.ts` (every
allowed menu name). If this document and the code disagree, tell kiki through COMMS.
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

  "voiceover": [                         // what the creator records. 12-22 lines, 105-140 words total
    { "id": "L1", "speaker": "narrator", "text": "Someone stole Mimi's pie!" },
    { "id": "L2", "speaker": "mimi",     "text": "My pie! It was right here!" }
  ],

  "scenes": [
    {
      "id": "S1",
      "from": "L1", "to": "L2",           // inclusive. Scenes cover every line once, in order, no gaps
      "location": "main_street",
      "timeOfDay": "day",
      "music": { "track": "street_bouncy", "volume": 2 },   // optional; omit = keep previous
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
        { "at": { "line": "L2", "word": "right" }, "type": "sfx",        "name": "gasp" },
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
- Optional `"offsetMs"` (-200 to 1000), default 0.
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
  music uses `street_bouncy`.

### Timing facts
- Total video length = voiceover length + end card (up to 1.5 s). The end card is added AFTER
  the last line. Target voiceover: 50-58 s, so the finished video lands at about 52-60 s.
- Lip flap is automatic: while a line plays, the speaker's mouth moves (narrator: nobody).
- Estimated speech speed when no audio is available: 2.5 words per second.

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

Warnings (render anyway, shown in a red box): voiceover words outside 100-160; estimated
scene length > 5 s with fewer than 2 events; no event within the first 2 s (weak hook); same
camera move 3 scenes in a row; empty `nextTeaser` on a non-final episode; fewer than 5 or more
than 12 scenes; ambiguous word without `occurrence`.

Error report format, so the creator can paste it straight to WAM:
```
FIX THESE PROBLEMS IN YOUR JSON, THEN RETURN THE FULL CORRECTED JSON ONLY:
1. scenes[2].events[1].name: "dramatic_gasp" is not allowed. Allowed sfx: gasp, ... Did you mean "gasp"?
2. ...
```

## D. Examples
`SPEC/examples/series.example.json` and `SPEC/examples/episode.example.json` are TEST FIXTURES
(placeholder story). They are the only story-shaped data kept in the repo. pipi uses them for
tests; kiki uses them as few-shot examples inside the WAM prompts.
