# STATE — the board (single agent; max 90 lines)

## Creator TODO
1. DONE 2026-12-17: install + typecheck + prompts all pass (npm warns: 3 moderate vulns, esbuild install script; harmless so far).
2. Copy the whole p08 reply (series + episode blocks), run `cd ~/Projects/tools/storyvid/app && npm run check -- --clip`, paste the output to me.
   The "Example" reply is fine for this: BUILD LIST is printed BEFORE validation (load.ts), so anchor-word errors do not hide it.
   Expect: BUILD LIST + anchor errors (ignore those). Real story words are only needed to test a fully clean `check` and later renders.
   Seen in the earlier run: p08 left a trailing comma (extract.ts tolerates it); p04 invented a "held" slot (prompt fixed).
   STILL WAITING (2026-12-17 session 2): no output received yet. Queue item 1 stays blocked until you paste it.
3. Decided: relay rule (SPEC/04). Each prompt has one paste slot `MY PASTE` = all replies of the chat before it; last replies carry what later chats need.
   Chat AIs cannot touch the project files by design: story text travels by clipboard (--clip) only. No p09 needed for the build list (app does it).
4. Tell me if p01-p03 replies are long enough to need "continue" parts too (I assumed they are not).
5. Bunny feedback received earlier: dark-fur contrast done; looks AI-made, revisit with flat style later.
6. Look-check the new candy-layer bunny (nose + pale rim were fixed after your feedback): `cd ~/Projects/tools/storyvid/app && npm run typecheck`, then a preview render.
   Questions: (a) rim thickness ok? (b) highlight blob ok or crescent? (c) pale cream readable now?
7. Look-check rat v4 (smaller ears, buck teeth) + shading pass on bunny and rat (noses, inner ears, blush, tears, heart eyes, tongue, glasses):
   `cd ~/Projects/tools/storyvid/app && npm run typecheck`, then a preview render.
   Questions: (a) reads as a rat now? (b) teeth ok while talking? (c) any part still looks flat?
8. Run `cd ~/Projects/tools/storyvid/app && npm run prompts` to build prompts/dist/p10-posting.md. Then, when you have a story, try p10 in your WAM.
   Questions: (a) are caption/pinned comment good TikTok text to you? (b) is the 12-word caption limit too tight? (c) want the cover text in ALL CAPS?
## Queue (top = next)
1. [app] verify Creator TODO 2 output. If `check` fails oddly on the Example reply (rat, no art yet), fix examples or validator.
2. [spec] WAM prompts: p01-p03 untouched (single reply). p04-p08 rewritten 2026-12-17 (parts, split p07/p08), untested in a WAM.
   p10-posting DONE 2026-12-17 (8 turns, same paste as p08; needs `npm run prompts`, TODO 8). No prompt work left until WAM tests give feedback.
3. [art] DONE 2026-12-17: rat (candy style, same rig). Waiting for creator look-check (TODO 7) before any other species.
4. [audio] bring the music generator into `assets/audio/tools/`; deliver `street_bouncy` + `home_cozy`
   + `music.manifest.json`; creator listen check: does the loop click? bouncy or sleepy? cozy pet game feel?
   (soundfonts: default-GM.sf2, FluidR3_GM.sf2, TimGM6mb.sf2 in /usr/share/sounds/sf2/; fluidsynth can be used)
5. [app] M1: Whisper on the T430 (speed + compatibility, model tiny/base). If bad: tap-along sync fallback.
   Needs the creator to run a test command.
6. [art/audio] remaining ~30 SFX; backdrop `street` first, then others; props; emotes.
7. [app] remaining camera moves, actions, emotes, transitions, screen effects, caption styles;
   music/sfx mixing + ducking.

## Resume here
Session 2 (2026-12-17): wrote prompts/src/p10-posting.md + SPEC/04 rows. Not built or tested (dist needs `npm run prompts`). Next unblocked: Queue 4 (audio, music generator location unknown: ask creator) or Queue 5 (needs creator command).
Rig is now Rayman-style (Character.tsx): floating hands + feet, no arms/legs, smaller raised body, tails moved. Creator to typecheck + look. Raised-hand poses will need tuning when actions are built.
`held` cause: schema has no way for a character to hold/carry anything (props only sit in scene slots), so the WAM invented a field. p04 bans it now; p08 copies series JSON verbatim.
Creator picked real support; DONE (not yet typechecked): accessories.held in schema, needs.ts, HeldItem in accessories.tsx (carrot drawn, others placeholder; add new art there AND to the list in needs.ts),
p04 src + SPEC/03 updated (dist needs `npm run prompts`). Hands now smaller, overlapping the body. Next: creator typecheck + check --clip, then backdrop burrow_village alone for a style check.
Creator approved the look incl. the rim shadow (do NOT switch to inner crescent). Mockups must include ALL parts (arms were missed once).
Episode 1 build list received. Proposed order: 1) 4 backdrops 2) carrot, scroll, sun_hat 3) entrances, transitions, camera moves
4) episode actions, emotes, speed_lines 5) sfx + music. Its `species: rat` line looks stale (rat is in implemented.ts); re-run check to confirm.
Episode JSON still has 3 `held` accessory errors (creator to fix). New art must be added to menus.ts / `built` lists in app/src/needs.ts.
Done 2026-12-17 (latest): rat v4 + shading pass. Creator direction: species = bunny base + silhouette changes; Pet Society-like highlight/base/shadow on EVERY visual
(backdrops, props, emotes too). Exceptions that looked bad shaded: blush (highlight only), dark-fur eye halos (flat), teeth (thin lower shadow only).
Checked only as a rough sandbox SVG mockup; NOT typechecked or rendered from the real code. Waiting on TODO 7.
STYLE CHANGE done 2026-12-17: bunny now uses candy layering (shadow shape behind, base, highlight in front, no outlines) via `Shaded` in
assets/src/shade.tsx; same look for ALL future art. Rat built 2026-12-17 (species.tsx RAT, implemented.ts). Creator look-checks pending (TODO 6, 7).
Next after look-check: backdrops (4 new:), props carrot+scroll, then actions/camera/transitions.
BUILD LIST received 2026-12-17 (Example-text reply; `check` prints line ids only, no story text). Needs: 4 backdrops, props carrot+scroll,
actions paint_number/nose_twitch/ears_stiff/sign_scroll/stack_pages, sfx creak, rat species, sun_hat, ~25 known-but-unbuilt items.
`check` also errors on the old `held` accessory slot (3x): creator must delete those lines before any render. Next: [art] rat, then creator look-check.
Video render is NOT next: rat art and the new: props/backdrops/actions do not exist yet.
Last done (2026-12-17): kawaii caption font. `app/src/fonts.ts` loads Fredoka via @remotion/google-fonts (change the import to try
Baloo2 / Sniglet / Chewy / MochiyPopOne); Episode.tsx uses it for everything (weights 500-700). `captionStyle` is still not used by the renderer.
Then: creator ran install + typecheck + prompts OK. Not run or looked at yet: `check --clip` on a real reply, a preview render.
Earlier today: un-merged p07/p08 -> `p07-script.md` + `p08-episode-json.md`; p04/p05/p06 answer in parts ("continue");
relay rule: p03, p05, p06, p07 end with CARRY blocks, every prompt has one `MY PASTE` slot;
every p08 reply repeats the series JSON; app reads one reply from `--clip` / `--stdin` (no stored story files, `--ep` optional);
SPEC/04 + READMEs updated; old merged prompt moved to trashbin.

## Done (short)
- SPEC 00-05 + two test fixtures; schema v1.0 (quoted-word anchors).
- App (Remotion, React+TS): validator, JSON -> MP4 with audio mux, prompt builder, contact sheet,
  auto-spacing; T430 bench: 1080p renders at 2.0x realtime, 540p 1.3x. Chrome 243 MB on disk.
- Art: palette, bunny v0 (16 expressions, 5 accessories), pure-function TSX components (react only).
- Audio: make_sfx.py + 10 SFX. Music generator exists but is not in the repo yet.
- Prompts: p01-bible, p02-fix-bible, p03-pitch, p04-pick (2 turns), p05-outline (2), p06-fix-outline (2),
  p07-script (2), p08-episode-json (8). All untested in a WAM since the 2026-12-17 rewrite.
- Safe zones (third-party numbers): text/faces in x 120..960, y 240..1260; avoid x>780 below y 840.
- Species order: bunny, rat, then look-check. Machine: i5-3320M, 11 GB, fluidsynth + ffmpeg present.

## Notes not yet in SPEC
- Music: ORIGINAL, cozy pet-social-game feel (tinkly, bouncy, loopable); never copy existing melodies.
  Deliver as OGG/MP3 via ffmpeg to keep the repo small. 3 listen-check questions per milestone.
- Components must be pure functions of props (Remotion renders frames out of order): no hooks, timers, random.
- Whisper on an Ivy Bridge CPU: speed/compatibility UNKNOWN; test before committing.
- `--stdin` reads /dev/stdin; a terminal may cut very long single lines (about 4000 characters). UNVERIFIED on the T430: if
  it happens, use `--clip`.
