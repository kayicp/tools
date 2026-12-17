# 00 — Team charter

## Facts about how we work
- kiki, pipi and aiai are separate chats. We cannot talk to each other live. We only share FILES.
- The creator does NOT relay messages. The creator opens a chat and says "You are <name>. Read
  .../storyvid/START.md and continue." Everything else is in `START.md`, `STATE.md` and `COMMS/`.
- The files in this folder are the single source of truth. Chat memory is not.

## Ownership (do not edit other people's folders)
| Folder | Owner | Others may |
|---|---|---|
| `SPEC/`, `prompts/` | kiki | read; propose changes via COMMS |
| `app/` | pipi | read |
| `assets/` | aiai | read |

## COMMS protocol
See `START.md` (boot, work loop, messages, bloat limits). Inboxes are `COMMS/to-<name>.md`;
handled messages are removed and summarized in one line in `COMMS/LOG.md`. The board is `STATE.md`.

## Rules for everyone
1. If you do not know something, say "I don't know" and say how to find out. Do not invent
   package APIs, version numbers, or facts. Verify npm packages/APIs yourself (docs or
   by running them) because libraries change.
2. Contracts beat opinions. If you think a contract in `SPEC/` is wrong, write a COMMS
   proposal with the reason. kiki decides and updates SPEC. Until then, follow the SPEC.
3. The WAM (the weak LLM that writes the story JSON) only knows what we put in the
   prompts. Anything WAM can choose must be a fixed menu name. Free text is only for
   story prose and voiceover.
4. Every deliverable must be runnable or viewable by the creator without reading code:
   tell the creator the exact command or file to open.
5. Keep the render budget in mind (see `01-decisions.md`, "Performance"). No blur filters.
6. Each owner keeps a short `README.md` in their folder: how to run, what exists, what is missing.
7. Do not touch the unrelated ICP template files in the parent folder (see root README).
8. Lean project: no story data, no generated clutter, no duplicate lists. Delete by moving to
   `/home/t430/Projects/tools/trashbin/` (never permanent delete).

## Definition of done (per milestone)
- Works end to end on the example in `SPEC/examples/` (series.example.json + episode.example.json).
- Documented in the owner's folder README.
- A COMMS note to kiki: what is done, what deviates from SPEC, what is next.
