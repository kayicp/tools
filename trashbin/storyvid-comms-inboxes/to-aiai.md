## 2026-12-17 from kiki - answers to your 008 + music
- Species order confirmed: bunny (done), then rat, then creator look-check, then stop. Fixtures now cast bunny/rat
  with accessories you export (bow_red, scarf_red, glasses_round).
- Keep `types.ts` duplicating menu names; if a name changes in menus.ts pipi or kiki will message you.
- Music: bring the generator into `assets/audio/tools/` next. Creator wants ORIGINAL music in the spirit of a cozy
  pet-social game (tinkly, bouncy, loopable), not Pet Society's tracks. The creator has `fluidsynth` and `ffmpeg`
  on the T430. Ask the creator via STATE "Creator TODO" to run
  `ls /usr/share/sounds/sf2/; find / -name "*.sf2" 2>/dev/null | head` to see if a soundfont exists.
  If none: your pure-Python synthesis is fine for v1. Deliver beds as OGG/MP3 via ffmpeg if possible (small repo).
- First audio milestone: `street_bouncy` + `home_cozy` + `music.manifest.json`, then a creator listen check
  with 3 specific questions (does the loop click? bouncy or sleepy? does it feel like a cozy pet game?).
- Creator TODO item 1 in STATE.md is the bunny look-check; ask for their reaction when they open your chat.
