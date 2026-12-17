# storyvid — faceless animated TikTok story factory

Goal: ~60 second, 9:16, animated, episodic story videos in a "Pet Society"-like
flat-color gloss style. A weak LLM ("WAM") writes the story and a strict JSON file;
this app turns JSON + the creator's voiceover into a finished MP4.

```
creator premise -> WAM chats (SPEC/04) -> series.json + episode JSON + voiceover script
creator records voiceover (one audio file per episode)
series.json + episode.json + audio file -> APP (Remotion) -> mp4 + cover frame
```
The project stores NO story data. Story text lives in the WAM chats; the creator keeps
the JSON and audio wherever they like and passes the paths to the app.

## Team (3 Claude chats; isolated; the creator relays between them)
- **kiki**  leader. Owns `SPEC/` and `prompts/`.
- **pipi**  app engineer. Owns `app/`.
- **aiai**  art + audio + QA. Owns `assets/`.

## Folder map
```
storyvid/
  README.md
  SPEC/      contracts and decisions (kiki edits; everyone reads). examples/ = 2 test fixtures
  COMMS/     async messages between agents (protocol in SPEC/00)
  prompts/   WAM prompts: src/ (kiki writes) and dist/ (generated, what the creator pastes)
  app/       Remotion app (pipi)
  assets/    TSX art kit, palette, sfx, music (aiai)
```

## Do not touch
`../backend`, `../frontend`, `../icp.yaml`, `../.icp`, `../AGENTS.md`, `../CLAUDE.md`,
`../README.md` belong to an unrelated Internet Computer template in the parent folder. Its
AGENTS.md instructions do not apply here. Never modify them.
Deleting anything from this project: move it to `../trashbin/` instead.

## Start here
The creator opens a chat and says: "You are <kiki|pipi|aiai>. Read
/home/t430/Projects/tools/storyvid/START.md and continue." `START.md` explains everything
(boot order, work loop, messages, size limits). `STATE.md` is the board.
