# BRIEF SPEC (draft v0)

A brief is one JSON file per episode. It says what to SHOW and WHEN. It contains no captions and no plot.
Captions are written separately by the story AI (numbered lines) and loaded into the Studio by the human.

## Shape

```json
{
  "brief": 0,
  "series": "bun-and-rat",
  "episode": 3,
  "title": "Why prices go up",
  "duration": 24,
  "fps": 30,
  "beats": [
    {
      "id": "b1",
      "t": 0,
      "says": "This is Bun",
      "set": "meadow-day",
      "transition": "cut",
      "camera": { "move": "push-in", "amount": 0.06 },
      "cast": [
        { "who": "bun", "slot": "center", "expr": "happy", "do": ["enter-bounce", "wave"] }
      ],
      "props": [
        { "what": "coin", "slot": "center-air", "do": ["pop", "float"], "count": 1 }
      ],
      "fx": ["sparkle"],
      "note": "Bun looks proud holding his one coin."
    }
  ],
  "requests": []
}
```

## Fields

Top level
- `brief`: spec version, currently 0.
- `series`, `episode`, `title`: labels.
- `duration`: seconds, total. `fps`: 30 unless told otherwise.
- `beats`: ordered list. `requests`: see below.

Beat (one visual moment; the picture stays valid until the next beat starts)
- `id`: unique, like `b1`.
- `t`: start time in seconds. REQUIRED. An estimate is fine: ~2.5 spoken words per second, plus 0.3s per pause.
- `says`: OPTIONAL anchor. The first 3 to 6 words spoken at this moment, copied exactly from the script. When the human provides an .srt, the beat start snaps to when those words are spoken. Without a match, `t` is used.
- `set`: background id. Stays until changed. Required on the first beat.
- `transition`: how this beat arrives. Default `cut`.
- `camera`: `{ move, amount }`. Optional.
- `cast`: characters on stage in this beat. A character not listed leaves the stage (or write `exit-*` in the previous beat for a nicer exit). Each: `who` (id), `slot`, `expr`, `do` (list of actions, run in order).
- `props`: things on stage. Each: `what` (id), `slot`, `do`, optional `count`, optional `label` (only for `price-sign`).
- `fx`: list of effect ids. Optional.
- `note`: free text, max 20 words, intent only (mood, emphasis, why). Never a coordinate or code.

Requests (things the catalog lacks)
```json
{ "type": "character", "id": "mayor-pig", "description": "round pink pig in a green top hat, pompous", "needs": ["happy", "angry"] }
{ "type": "prop", "id": "giant-vault", "description": "round steel bank door with a wheel handle" }
{ "type": "action", "id": "juggle", "applies_to": "bun", "description": "tosses three coins in an arc and catches them" }
{ "type": "background", "id": "bank-lobby", "description": "marble floor, tall columns, warm light" }
{ "type": "custom", "beat": "b7", "description": "coins flow in a spiral into the printer, 3 seconds" }
```
A request describes the LOOK and MOVEMENT only, never the plot. Use ids in beats as if they already exist.

## Rules for a valid brief

1. Every id in a beat exists in CATALOG.md or in this brief's `requests`.
2. `t` values strictly increase. Last beat starts before `duration`.
3. Keep at most 3 characters and 6 props on stage in a beat. Crowded frames are unreadable on a phone.
4. Change something visible at least every 4 seconds. The first beat must show something interesting at t = 0.
5. Max 60 seconds unless told otherwise.
6. Never place anything "at the bottom". The bottom of the screen belongs to TikTok and to captions.
7. Do not describe the plot or dialogue in `note`. Say what it should LOOK like.

## Not built yet

The loader, validator and phrase-anchor resolver are not implemented. Until they exist, a builder Claude reads the brief and writes the scene by hand using the same ids.
