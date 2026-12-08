# Story pipeline v2: the story never leaves DeepSeek

Old files (P1..P4, ENGINE_LIMITS, BUILDER_CARD_TEMPLATES) are in the folder above and are NOT used by v2. Keep them until v2 is proven.

## Who knows what
- DeepSeek: the whole story, in its chats only. Nothing is saved to the project.
- Director Claude: NO story, NO captions. It gets only the parts marked FOR THE DIRECTOR (handles like `pig-1`, looks, moves, sounds, times).
- Builder Claudes: only the story-free requests the Director writes.
- You: the middle. You carry small pieces between them.

## Steps
1. **P1**: new DeepSeek chat. Paste ALL of `P1.md`. Fill STATEMENTS and OVERRIDES at the end. Send. (CONTINUE if cut off. Run twice in two chats for variety.)
2. **P2**: new chat. Paste ALL of `P2.md`, then paste the ENTIRE P1 chat under the last line. Send. CONTINUE until "SERIES DONE". Keep this chat open for the rest of the series.
3. **Message A** (from `PACKAGE.md`): paste it in the SAME chat. It prints a HANDLE KEY (keep it, show it to nobody) and ASSETS FOR THE DIRECTOR.
4. **Director setup**: new Claude chat with file access. Type `Read /home/t430/Projects/tools/story-prompts/v2/DIRECTOR.md. Job: SETUP.` and paste ONLY the section ASSETS FOR THE DIRECTOR. It answers with a MAP and story-free REQUESTS. Save both (the Director can write them to a file if you give a path).
5. **Builders**: for each request, start a builder Claude: `Read /home/t430/Projects/tools/frontend/docs/HANDOFF.md, then do this request:` + ONE request. They never see the story.
6. **Each episode**
   a. In the DeepSeek chat: **Message B** with the episode number. You get CAPTIONS, a DIRECTION SHEET, music and emphasis, pinned comments.
   b. New Director chat: `... DIRECTOR.md. Job: EPISODE.` then paste the MAP and ONLY the DIRECTION SHEET. It answers with `N // direction` lines.
   c. In the DeepSeek chat: **Message C**, with the Director's `N // direction` lines pasted under it. You get the Studio script rows (`caption // direction`).
   d. Studio scene `stage`: paste the rows, add ONE voice clip per row, press `Audit safe zones`, export. If the Studio shows yellow warnings, paste them to the Director. If a warning is about the story or a caption, handle it with DeepSeek yourself.
   e. Wrong length? Time the voice. If not 46 to 52 seconds, send **Message D** in the DeepSeek chat.

## What changed from the first v2
- No story files anywhere in the project. The `story-runs` idea is dropped.
- DeepSeek writes the story, the picture notes, and a story-free direction sheet. A Claude who knows the Studio turns the sheet into Studio words and finds out what must be built.
- Captions and directions meet again only in DeepSeek (Message C), so no Claude ever sees both.

## Fix-it phrases for DeepSeek
"You broke rule [n]. Redo only [section]." / "Your answer was cut off. Continue exactly where you stopped." / "Use the exact output format. Redo it." / "Lines over 14 words: shorten them." / "Your Director section contains story words. Redo it with only looks, moves and sounds."

## Not tested (honest)
- Nobody has run this on DeepSeek. I cannot tell if the stories or sheets are good. Test: run old P1 and v2 P1 on the same statements and compare pitches. Then run Messages A and B once and read the sheet for leaks.
- Leaks: DeepSeek may still put plot into the sheet. You are the last check: skim the sheet before you paste it. A leak is a name, a reason ("because"), or a quote.
- One chat for a 30-episode series may run out of room. If DeepSeek loses the thread, open a new chat, paste P2 plus the old chat's series text, and ask it to continue.
- The sheet's row lengths are DeepSeek's guesses (it counts badly). The voice clip decides the real length. The Director only uses them to decide when a second move starts inside a row.
- The Director prompt was written from CATALOG.md and HUMAN_TODO.md, not from the code. If a word it writes makes the Studio warn, tell it.
- Old `story-removed/story/README.md` is out of date. Ignore it.
- The old `story-prompts/` files may be committed to the public repo. If you want them private, add `story-prompts/` to the root `.gitignore`.
