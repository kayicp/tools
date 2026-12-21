# Your first season, step by step (plain language; the contract is SPEC/04)

You do the WAM chats (the weak model) and the recording. The prompts now teach the WAM what the app can really draw (a catalog of every prop, action, emote and sound, plus what each place shows and what the app cannot do), so most stories need little or nothing new. When a story really needs something new, I (Claude) build it. Nothing about the story is saved in this project: it lives in your WAM chats.

## Before you start (2 minutes)
1. `cd ~/Projects/tools/storyvid/app && npm run prompts && npm run verify` -> must say "All PASS". (Run `npm run prompts` again whenever I tell you the app changed: the prompts contain the catalog, so an old prompt teaches the WAM old facts.)
2. `npm run app` -> your browser opens the page. Its **Prompts** tab has p01 ... p10 with copy buttons (they are rebuilt fresh every time you open it).

## The WAM chats (a NEW chat for each step; the last reply of each chat tells you what to do next)
| Step | Prompt | You paste | Chat ends with |
|---|---|---|---|
| 1 | p01 bible | your story idea (a few sentences is fine) | DONE |
| 2 | p02 fix bible | ALL replies of chat 1 | DONE |
| 3 | p03 pitch | ALL replies of chat 2 | DONE |
| 4 | p04 pick (2 turns) | ALL replies of chat 3, then say "continue" | DONE |
| 5 | p05 outline (2 turns) | ALL replies of chat 4 | DONE |
| 6 | p06 fix outline (2 turns) | ALL replies of chat 5 | DONE |
| 7 | p07 script (2 turns, ends with a PALETTE) | ALL replies of chat 6 | DONE |
| 8 | **Season check** (page tab) | ALL replies of chat 7 | a BUILD LIST |
| 9 | p08 episode JSON (8 turns, one episode per reply) | ALL replies of chat 7 (edit scripts first if you like) | one episode per reply |
| 10 | p10 posting kit | same paste as p08, only when you post | caption, hashtags |

"ALL replies" = copy the whole chat, never a selection. If a WAM stops mid-way it says `NEXT: reply "continue"`.

## After step 8 (this is where I come in)
- In the Season check, paste ALL replies of the p07 chat, including the ART BRIEF reply (ask the p07 chat for the ART BRIEF if it has not written one). The page prints a **For Claude** block: click **Copy for Claude** and paste it as your first message in a new chat with me. It has the BUILD LIST, the budget, the wishes, the ART BRIEF and the PALETTE.
- Also click **Save season for Claude** (once per season, again if the story changes; only the CURRENT season is kept, saving a new one replaces the old one: older seasons live in your WAM chats). It keeps the names, places and ART BRIEF (not the scripts) in `season/current`, so I can change the app later without breaking your written story. `npm run verify` re-checks it every time.
- I build the missing art/sounds while you record your voice.
- Optional: save wishes (`--save-wishes` in the Season check) so the most-wanted things get built first (`npm run wishes`).

## Each episode
1. Copy ONE p08 reply -> page **Check** (or `npm run check -- --clip`). The page fixes small slips by itself and lists them in a green "Auto-fixed" box (nothing for you to do). If red text remains, click **Copy ALL for the WAM** (errors and warnings in one paste) and paste it into the p08 chat; it fixes the JSON. Yellow warnings alone are optional: the video still renders.
2. Preview in the page (with music and effects). Final video: `npm run render -- --clip` (preview: add `--preview`).
3. Voice: record one clip per line (phone WAV, quiet room). The page's **Voice** panel trims them; "Small preview" and the final render then send your clips to the video and its timing follows them (a line with no clip is silent; the music ducks under the voice). Record ONE clip first and run `npm run voice-check -- yourfile.m4a`, paste me the output, so I learn your phone's format and room. A whole-episode recording can still go in on the command line with `--audio file`, or per-line clips with `--clips <folder of L1.wav, L2.wav, ...>`.

## When something is red or confusing
Paste the exact text to me. If you do not know what you want, say what you saw and what felt wrong; I will turn it into options with trade-offs.
