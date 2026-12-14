# HANDOFF: rewrite of Prompt 6 onward (session S55, started 2026-12-14)

The human's request (their words, short): P1 to P5 are used and fine. From P6 on, the prompts were wrong.
They want prompts where DeepSeek KNOWS HOW TO USE THE STUDIO (taught inside the prompts, DeepSeek is weak).
If the Studio cannot do what DeepSeek's story needs, DeepSeek REQUESTS it, and a Claude builds it
(features, backgrounds, transitions, props, vfx, sfx, characters, attires, customizables, anything).

Human style: honest, short, simple words. Say your role and why. Questions = options + tradeoffs + recommendation.
"I don't know" when you don't. No story in frontend/ (the studio knows no story).

## The design (decided, do not redesign)
- `STUDIO.md` = ONE manual that teaches DeepSeek the Studio (single source of truth; builders add new words there).
- `P6.md` = plan: learn, cast (CHARACTER lines), stage plan per episode, REQUEST BOOK (no story) for builders.
- `P7.md` = write the scripts (parts of 5), may request more.
- `P8.md` = check and polish the scripts.
- Each step = ONE message in a new DeepSeek chat: STUDIO.md, then Pn.md, then the input. No "Direction words" paste any more.
- Old `CREATE_WORDS.md` is no longer pasted (its content moves into STUDIO.md). Builders still keep it or point it to STUDIO.md.

## Who does what if the first Claude stops early
- Claude 2: finish the missing files among STUDIO.md, P6.md, P7.md, P8.md, README.md, FOLLOWUPS.md, BUILDERS.md (see State).
- Claude 3 (needs a shell): do NOT edit while Claude 2 writes the same file. Prove STUDIO.md is true: run every example
  row and CHARACTER line through the real parser (clone github.com/kayicp/tools, `cd frontend && npm ci`,
  `node tools/shot.mjs <out> <jobs.json>`), LOOK at the stills, fix wrong facts in STUDIO.md, list them for the human.

## State (update after each step)
- Read and understood: director.ts, stage.ts, create/*, actions, cameras, transitions, propmotions, effects, critter.ts.
- GitHub clone 0dfc58e matches the disk (no PLACE/PROP composer on disk).
- STUDIO.md: not written yet. P6/P7/P8: old versions still on disk (do not use them).
