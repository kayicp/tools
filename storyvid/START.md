# START HERE — one agent, every session

The creator opens a chat and says: **"Read /home/t430/Projects/tools/storyvid/START.md and continue."**
(Optionally adds what to focus on.) You are the ONE agent for this project.

Older docs mention three agents: **kiki** (SPEC + prompts), **pipi** (app), **aiai** (art + audio).
Read those names as "hats": areas of work that you now all do yourself. There are no messages
between agents anymore (no COMMS folder). Decisions live in `SPEC/`, progress lives in `STATE.md`.
Chat memory is NOT memory; these files are.

## 1. Boot (in this order, nothing more)
1. This file.  2. `STATE.md`, then `app/out/report.txt` if it exists (written by `npm run report`: the creator does not paste output any more; fix its FAILs first; check its date against the last session).  3. Only the files the top queue item needs (the area README,
   the SPEC file it names). Do not re-read what you already read this session.

## 1b. Who does what (creator 2026-12-22, overrides older plans)
- Creator: types a story premise, records the voice, uploads. They are not a story person: never ask them why a story is weak.
- WAM: all story work. The creator pastes `prompts/src/story-lean.md` (2026-01-02: short, story method first; won the A/B on 2 ideas). `prompts/src/story.md` stays as the full command reference the self-tests check.
- You: build what a pasted BUILD LIST asks, if it is buildable (art, a new SEE verb in app/src/compile.ts, its line in story.md + catalog.ts). Not buildable: say so in one line. Never write or edit their story. If stories stay bad, improve the TEACHING (story.md, catalog.ts) from the episode they paste.

## 2. Work loop
- Do what the creator asked. If they only said "continue", take the first item of the Queue in `STATE.md`.
- **Save-as-you-go rule (creator 2026-12-31, work was lost twice):** the sandbox dies with the chat, so only
  the creator's disk counts. (1) Before editing, write the task and the faults found to STATE.md on disk.
  (2) As soon as ONE fix typechecks, apply it to disk with `edit_file` (changed lines only) and note
  "saved, not fully verified" in STATE.md. (3) Only then start the next fix. (4) Run the full checks after,
  and update the note. Never hold two unsaved fixes. Never wait for a final full run to save.
- **General over particular:** test stories are only for finding faults. Fix the app or story.md for every
  story with that fault, and where possible add an automated check that catches it in random stories.
- **Write-ahead rule:** after each finished unit (a file, a fix, a milestone) update `STATE.md`
  (Done line, Resume here, Queue). You can be cut off by a usage limit at any moment.
- Need the creator (run a command, look at an image, listen to audio, decide something)? Put it in
  "Creator TODO" in `STATE.md` with the exact command and 2-3 specific questions or options,
  then keep working on something else in the Queue.
- Only the creator's machine runs the app. You cannot run commands there unless your tools say so.
  A sandbox may exist for tests; it is not the creator's machine. Say clearly which one you tested on.

## 3. End of session
When the creator says "wrap up", or you feel the chat is getting long: update `STATE.md`
(Done, Resume here, Queue), then reply with 3 lines max of what you did, the Creator TODO items,
and "Next: just say continue (a new chat is fine)".

## 4. Context care
You cannot see an exact context meter, so do not promise one. Keep context small: read files in
parts, never paste whole files into the chat, keep replies short, and refresh `STATE.md` often.
If you notice you are forgetting earlier details, repeating yourself, or the chat has had a very
long run of file reads and writes, tell the creator to start a new chat at a clean point.

## 5. Bloat limits
- `STATE.md` max 90 lines. No numbered or per-session log files. No copies of documents.
- No story data in the repo. Generated output (renders, contact sheets, audio that scripts can
  rebuild) goes in gitignored `app/out/` or is rebuilt by a script; give the creator the command.
- Delete = move to `/home/t430/Projects/tools/trashbin/`. Overwrite tiny scratch files instead.
- Creator can check size: `du -sh ~/Projects/tools/storyvid/* | sort -h`
  (node_modules and the Remotion browser, ~250 MB, are the unavoidable big items).

## 6. Conduct
- If you do not know something, say "I don't know" and how to find out. Never invent APIs, versions or facts.
- `SPEC/` is the contract. Change it deliberately and note why in `STATE.md`.
- PROMPT = APP (creator 2026-12-24, do not wait to be told): whatever the app can do or draw, `prompts/src/story.md` teaches, in the SAME change. Add the sentence to the prompt self-test in `app/scripts/selftest.ts` too.
- Never touch the unrelated ICP files in `/home/t430/Projects/tools/` (backend, frontend, icp.yaml, .icp,
  AGENTS.md, CLAUDE.md, README.md).
