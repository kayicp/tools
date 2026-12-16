# V5 SPEC: SHOTS + STUDIO V2 (written by aiai, 2026-12-16)

Read this whole file before you build. Owners are in section 9. If this file and another doc disagree, this file wins for v5 work.

## 1. WHY (the problem in 5 lines)
- Stories (P1 to P5) work. The weak AI ("sam") fails at P6 to P8: it must write a language with hidden memory (props stay, faces stay, camera stays, slot written once, delay leaks). Then a second chat checks it.
- The human does 8 chats of copy-paste, CONTINUE loops, request books, and records one voice clip per row.
- STUDIO.md is 16 KB and contradicts itself (section 13 says "cannot", NEW THINGS says "can").

## 2. THE IDEA (one rule)
**Sam writes WHAT IS ON SCREEN during each narration line. Code works out what CHANGES.**
Sam never writes enter, exit, vanish, slot, cam:reset, ambience:off, +seconds, timing, or a caption.
A program (the COMPILER) turns shots into the old `caption // direction` rows. The old engine, art and director keep working.
A program (the VALIDATOR) checks every word and prints exact errors. It replaces the P8 chat.

## 3. WHAT STAYS, WHAT IS NEW
STAYS: P1 to P5 prompts. `frontend/src/engine/*` (renderer, timeline, audio, exporter). `frontend/src/library/*` (art, characters, props, backgrounds, director, actions). The art style and music style. `tools/golden` as the regression net.
NEW: `src/v2/` (language, compiler, validator, words.json export), `src/studio2/` (project folders, one-voice sync, batch export, contact sheet), prompt P6 v5, generated manual.
MOVES TO `tobedelete/` only AFTER v5 passes section 10: `src/studio/` (old UI), old P6, P7, P8, STUDIO.md, FOLLOWUPS.md, BUILDERS.md, CREATE_WORDS.md, HANDOFF_PROMPTS.md. Never touch `backend/`.

## 4. FILES ON DISK (one folder per series, chosen by the human)
```
my-series/
  cast.txt            CHARACTER lines + NARRATOR line (from P6 v5)
  ep01/
    narration.txt     one narration line per row, no numbers (from P5 FINAL EPISODE)
    shots.txt         the shots (from P6 v5)
    voice.wav         ONE recording of the whole episode (or .mp3 .m4a .webm)
    cuts.json         start and end second of every narration line (made in the Studio)
    out.mp4           export
  ep02/ ...
```

## 5. THE SHOT LANGUAGE (this is what sam writes)

### 5.1 cast.txt
```
NARRATOR: outside            (or: NARRATOR: Dot   = first person, Dot may be "talking")
CHARACTER Dot = mouse body:#c99a72 outfit-color:#3f8fe8 size:small glasses:black
CHARACTER Bo = pig body:#b4b0c4 hat:red
```
Names are the REAL story names (one capitalized word, letters and digits). The compiler maps them to engine ids. A name must not be any word in words.json (validator checks). The keys after the animal are the existing Create keys (create/character.ts).

### 5.2 shots.txt
A file is a list of SCENE blocks. A SCENE has a header and then SHOT blocks. SHOT n = narration line n (numbers run 1..N across the whole episode, no gaps, no repeats). Sam never copies narration.

```
SCENE
PLACE: room
TIME: day
MUSIC: cozy
AMBIENT: none

SHOT 1
ON: Dot shocked
PROPS: letter
SOUND: ding

SHOT 2
ON: Dot smug
PROPS: none
DO: Dot nod
CAM: close

SHOT 3
ON: Dot thinking
PROPS: question-mark above Dot
MUSIC: curious

SHOT 4
ON: Dot scared
PROPS: letter in-hands Dot
SOUND: heartbeat

SHOT 5
ON: Dot shocked
PROPS: key
FX: sparkle
DO: Dot hop @middle
JINGLE: reveal

SHOT 6
ON: Dot scared, Bo angry
PROPS: key
CAMFX: shake

SCENE
PLACE: room
TIME: night
MUSIC: dread
AMBIENT: crickets
FROM: fade

SHOT 7
ON: Dot scared
PROPS: door
SOUND: creak

SHOT 8
ON: Dot shocked
PROPS: door
SOUND: knock
CAMFX: punch @middle

NEEDS:
- lantern | prop | small glass lantern, warm yellow glass, brass cap and base | stand-in: lightbulb
```
(8 shots here because the narration has 8 lines.)

### 5.3 Keys
| key | where | required | meaning | allowed values |
|---|---|---|---|---|
| PLACE | SCENE | yes | background | names in words.json `places` |
| TIME | SCENE | no (day) | mood | day, sunset, night (only those the place has) |
| MUSIC | SCENE or SHOT | SCENE: yes in scene 1. SHOT: only when the mood changes | the bed from now on. Music never stops, so "same as before" is the rule | words.json `beds` |
| AMBIENT | SCENE | no (none) | looping sound for the whole scene | rain, wind, crickets, birds, none |
| FROM | SCENE 2+ | no (cut) | how we get into this scene | cut, fade, wipe-left, wipe-right, slide, iris, pop-circle, curtain |
| ON | SHOT | yes | EVERY character on screen NOW, left to right: `Name face`. Add `talking` only if NARRATOR is that name | faces in words.json |
| PROPS | SHOT | yes | EVERY prop on screen NOW, or `none` | see 5.4 |
| DO | SHOT | no | one move per character: `Name move`. Several: separate with `;`. `Name walk-to right` | moves in words.json |
| FX | SHOT | no | one effect: `sparkle` or `sparkle at Dot` | effects |
| SOUND | SHOT | no | up to 2 sound effects, comma separated | sfx names |
| JINGLE | SHOT | no | one jingle, on a real turn only | jingles |
| CAM | SHOT | no (normal) | the camera DURING this shot: normal, close, closer, wide, pan-left, pan-right, follow Name | cams |
| CAMFX | SHOT | no | one camera hit: shake or punch | shake, punch |
| NEEDS | end of file | no | things the engine does not have (section 7) | |

Timing words (only after a DO, FX, SOUND, JINGLE or CAMFX item): `@start` (default), `@middle`, `@end`. The compiler turns them into seconds from the real line length.

### 5.4 PROPS grammar
`name [where] [size] ["TEXT"]`, comma separated.
- where (optional): `left center right far-left far-right` | `above Name` (a thought or wish over a head) | `in-hands Name` (a small thing) | `overhead Name` (a big thing). No where = the compiler picks a free spot that does not cover a character.
- size: `big` or `small`. TEXT: for sign and price-tag only, up to 3 words, in quotes.
- number boards: `counter 0>250`, `bar-chart 3/5/2/8`, `gauge 20>85`, `meter 10>90`, `stack 0>6`.
- A prop that appears in shot n+1 but not in shot n comes in. A prop in shot n and not n+1 goes out. A held prop follows its character.

### 5.5 Hard limits (validator ERRORS)
ON at most 3. PROPS at most 3. A name appears once in ON. A prop name once in PROPS. DO at most one move per character. SOUND at most 2. JINGLE at most 2 per episode and never in two shots in a row and never with SOUND in the same shot. Every number 1..N has exactly one SHOT. MUSIC in scene 1.
### 5.6 Soft rules (validator WARNINGS)
Same face in 4 shots in a row. No visible change between two shots (same ON, PROPS, DO, FX, CAM). A prop that stays 6+ shots. Shot has more than 9-word line and no DO/FX/CAMFX (flat).

## 6. WHAT THE COMPILER DOES (so sam does not have to)
Input: cast.txt, narration.txt, shots.txt, `durations[]` (seconds per line, from cuts or an estimate of words/2.5+0.3).
Output: `rows: {caption, dir}[]` in the OLD direction syntax, plus `issues[]`, `needs[]`, `notes[]`.
1. Caption = narration line n, untouched.
2. Slots: 1 character = center, 2 = left+right, 3 = far-left+center+far-right, in ON order. When the count changes, characters walk or slide to their new slots.
3. Enter and exit: a character new in ON enters (slide from the nearest edge; bounce if it appears in shot 1 of a scene 2+). A character missing from ON exits (slide). SHOT 1 of an episode: everyone is ALREADY there and no empty frame is shown (a TikTok hook must not start on an empty background).
4. Faces: the face written in ON is set in every shot (no leaking faces).
5. Props: pop in, vanish, held, lifted, above. Free-spot picker never puts a floor prop at or next to a character. Ordinary things on the floor; only `above` goes up (never above ^450, less if big).
6. Camera: emits cam:push-in etc. and cam:reset when CAM is missing or `normal`. Never zooms with 3 characters (validator warning, compiler uses `normal`).
7. Ambience on at scene start, off at scene end (or replaced).
8. Music: bed at scene start (and in a shot if MUSIC is written there). Jingles ducked by the engine.
9. Timing words to `+seconds` from `durations`. Put delayed words last in the row (old rule, handled here).
10. Moves longer than the line are shortened by dropping the later ones and a warning.
11. Transitions: FROM becomes trans:X and the set: in the same row.
12. NEEDS: stand-in is substituted in the output; the missing word list is returned.
13. Everything is deterministic: the same input gives the same rows. Add a `compile` golden test.

## 7. NEEDS (asking for new things)
`- id | kind | looks (max 30 words, no story names) | stand-in: <a real word>`
kind = prop, place, attire, animal, move, effect, sound, music, camera, other.
Validator: error if the stand-in is not a real word; warning if the looks text contains a cast name or a PLACE name.
A script `npm run requests <series>` collects all NEEDS of all episodes (dedupe by id) into `requests.md`: the cards for a builder, in the old section-14 card form, no story. The human gives that file to a builder Claude.

## 8. THE VALIDATOR (replaces P8)
`npm run check <series-folder> [ep]` in Node, and the same code in the Studio. Needs no browser.
Every message has the form:
`ep03 shot 4 ON: unknown face "mad". Faces: neutral, happy, laughing, sad, shocked, angry, smug, scared, thinking. Closest: angry.`
Rules: always say episode, shot, key. Always list the valid words (or the closest 3 if the list is longer than 20). Never say "invalid" alone.
Print a block at the end called `FIX THESE (paste to sam):` that has ONLY the errors, plain, with the file name of the shots, nothing else. Warnings are printed apart as `LOOK AT THESE (optional):`.
Exit code 1 when there are errors.
Words come from `words.json` (generated, section 9 pipi task 1). Never hand-write a word list.

## 9. THE STUDIO V2 (what the human sees)
Plain TypeScript like the old Studio. Chrome desktop. Opens a series FOLDER with the File System Access API (no browser-only storage). Remembers the last folder.
1. Left: episode list, each with a status dot: no shots / has errors / needs cuts / ready / exported.
2. Middle: the preview (use the existing player) and, under it, the WAVEFORM of voice.wav with the cut lines. Contact sheet button: one still per shot in a grid (so one look checks the whole episode).
3. VOICE: drop ONE file per episode. The Studio finds the pauses (silence longer than 0.35 s, threshold relative to the loudest part) and cuts the recording into N pieces for N narration lines. If the count is right, done. If not: show the waveform, the human drags, adds or deletes cut lines, or presses Tap mode (plays the audio; press Space at the start of every line). Saves cuts.json. Re-compile on every change.
4. Right: shots.txt (editable), the validator list (errors first, click an error to jump), the NEEDS list.
5. Buttons: Check, Contact sheet, Export this episode, Export ALL ready episodes (one after another, progress bar, files named `ep01.mp4`...), Safe-zone audit runs automatically before every export and BLOCKS the export on a real hit (human can override).
6. Cover: the first shot unless `COVER: n` is written in the episode header.
Do not copy old UI code unless it is shorter than writing it again.

## 10. PROMPT P6 v5 (aiai writes it, after the compiler exists)
One chat, after P5. Input: P5 output (series card + final episodes with PICTURE notes). Pastes: the short generated manual (words only, from words.json, about 2k tokens), the FORMAT CARD (section 5 in 40 lines), the worked example, then the input.
Output: cast.txt, then for each episode (parts of 5): shots.txt. Nothing else. No request books, no stage plan, no self-check text. The human runs `check`, pastes `FIX THESE` back into the same chat, sam prints only the fixed episodes. Max 2 rounds. Then Export.
Follow-up messages shrink to 3: FIX (paste errors), NEEDS-BUILT (a word is now built: rerun with new words.json), MORE (change one shot).

## 11. WORK SPLIT (no two owners edit the same file)
- aiai: `story-prompts/v5/*` (P6, manual template, follow-ups), this SPEC.
- pipi: `frontend/src/v2/*`, `frontend/tools/export-words.ts`, `frontend/tools/check.ts`, `frontend/tools/requests.ts`, tests in `frontend/tools/v2-tests/*`.
- kiki: `frontend/src/studio2/*`, `frontend/studio2.html`, `vite.studio2.config.ts`, the voice cutting code, batch export, contact sheet. kiki may make SMALL edits in `engine/` (script.ts: lines with `at` + `end` from cuts; player/mix: one long voice clip). Log every engine edit in `frontend/docs/V5_LOG.md`.
- Shared interface (both code against it, change it only by editing this file):
```ts
// frontend/src/v2/index.ts (pipi)
export interface Issue { level: 'error'|'warning'; ep: number; shot: number|null; key: string; message: string }
export interface Need { id: string; kind: string; looks: string; standIn: string }
export interface CompileInput { cast: string; narration: string[]; shots: string; durations: number[]; ep: number }
export interface CompileOutput { rows: { caption: string; dir: string }[]; issues: Issue[]; needs: Need[]; notes: string[] }
export function compileEpisode(i: CompileInput): CompileOutput
export function exportWords(): WordsJson
```
kiki can start with a fake `compileEpisode` that returns rows from a fixture.
- Commit small. Branches: `pipi/v2`, `kiki/studio2`. aiai merges.

## 12. ACCEPTANCE TESTS (v5 is done when all pass)
1. `npm run golden` unchanged for old scripts.
2. The 8-shot example in section 5.2, with 8 narration lines, compiles with 0 errors, renders, and a person looking at the contact sheet says the pictures match the lines.
3. 20 deliberately broken shot files (unknown face, 4 characters, missing shot number, prop twice, jingle twice in a row, stand-in not real, ...) each give the exact message of section 8 and exit code 1.
4. A recording of 10 lines read with pauses, cut automatically into 10 pieces within 0.15 s of the true starts. A recording with a deliberate wrong count shows the waveform editor.
5. Export all 3 episodes of a fixture series with one click, 1080x1920, audio in sync.
6. SHOT 1 of every episode shows its characters at frame 0 (no empty frame). Test: render frame 0 and check that a character item is visible.
7. A real run with sam: premise to P5 (existing) to P6 v5 to check to export, for a 3-episode throwaway series. The human reports every failure. (Only the human can do this one.)

## 13. WHAT I DO NOT KNOW (honest)
- Whether sam follows this format. Only a real run (test 7) tells. Design choice: every shot lists the full state, so nothing depends on memory.
- How fast export is on the human's old laptop. kiki measures export time of a 50 s episode and reports it.
- Whether silence cutting works with the human's recording room. Fallback is Tap mode.
- Whether `src/library` can be loaded in Node for every word list. aiai checked `registry.ts`: it loads in Node with tsx (ACCESSORIES 11, BACKGROUNDS 18, CAMS 8, CHARACTERS 11, FX 20, PROPS 52, TRANSITIONS 7). Faces, moves, sfx, music names live in other files: pipi checks.
