# storyvid — faceless animated TikTok story factory

Goal: ~60 second, 9:16, animated, episodic story videos in a "Pet Society"-like
flat-color gloss style. A weak LLM ("WAM") writes the story and a strict JSON file;
this app turns JSON + the creator's voiceover into a finished MP4.

```
creator premise -> WAM chats (SPEC/04) -> series.json + episode JSON + voiceover script
creator records voiceover (one audio file per episode)
series.json + episode.json + audio file -> APP (Remotion) -> mp4 + cover frame
```
The project stores NO story data. Story text lives in the WAM chats; the creator copies one p08 reply
(series JSON + one episode JSON) to the clipboard and the app reads it (`--clip`). The audio file is passed by path.

## Working on it
One Claude agent does everything. The creator opens a chat and says:
"Read /home/t430/Projects/tools/storyvid/START.md and continue."
`START.md` = how to work. `STATE.md` = the board (queue, what is done, what the creator must do).
`app/README.md` = every command. Health check: `cd app && npm run verify`.
(Older docs mention kiki / pipi / aiai: those are now just three hats of the one agent.)

## Folder map
```
storyvid/
  START.md   STATE.md   README.md   GUIDE.md (creator: first season, step by step)
  SPEC/      contracts and decisions. examples/ = test fixtures only
  prompts/   WAM prompts: src/ (written by hand) and dist/ (generated, what the creator pastes)
  app/       Remotion app
  assets/    TSX art kit, palette, sfx, music (audio wavs are generated, not in git)
```

## Do not touch
`../backend`, `../frontend`, `../icp.yaml`, `../.icp`, `../AGENTS.md`, `../CLAUDE.md`,
`../README.md` belong to an unrelated Internet Computer template in the parent folder. Its
AGENTS.md instructions do not apply here. Never modify them.
Deleting anything from this project: move it to `../trashbin/` instead.
