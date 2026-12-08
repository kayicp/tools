# Make a video (for the human)

Written by S29 from the Studio's source code (`src/studio/main.ts`, `scriptPanel.ts`, `engine/script.ts`). Button names are the real ones. Nobody has followed this page in a browser yet: if a step is wrong, tell a Claude "fix MAKE_A_VIDEO.md: step X".

## Start
1. `cd /home/t430/Projects/tools/frontend && npm run studio`, open the address it prints (desktop Chrome).
2. Left panel, **Scene**: pick `Stage (any character; the script directs)`. It is the first one. Use it for real videos. (`duo` only has bun and rat.)
3. Your script, voice clips and music are saved in the browser and come back when you reopen the page. Use the same browser each time. **Clear all** wipes the script and the clips.

## The script (right panel)
One row per line. Each row has: a start-time box (grey number = automatic), a **Caption text** box, a **Direction** box, and buttons **+ voice**, **go**, **set now**, **delete**.
- Paste many lines at once into a caption box: each line becomes a row. Format of a pasted line: `[2.5] caption // direction`. The `[2.5]` start time and the `// direction` are both optional.
- Direction = who does what, for example `cat:orange@left happy talk wave, set:meadow`. Open **Direction words** under the script for every word that works. That list is generated from the code, so it is always right.
- A row with a direction and no caption is a silent beat (nothing is shown as text).
- Characters: name them on the first row that uses them, with palette, accessories and place: `pig:grey+hat:red+glasses@right`. Two characters: use `@left` and `@right`. Three: use `@far-left`, `@center`, `@far-right`. Wrong places give a warning in the log box.
- **Import text/srt** loads a .txt, .srt or .json file into rows. **Add line** adds an empty row.

## Voice
- One recording per row. Name the files `01`, `02`, `03`... so the order is the row order.
- **Add voice clips** (bottom of the script, pick many files at once): clips go to the rows that have no voice yet, in file-name order (1, 2, 10). Extra clips make new rows.
- Or press **+ voice** on one row. After that the button shows the file name; press it again to replace. **no voice** removes it.
- If a row has a clip and `talk` in its direction, the mouth follows how loud you speak.
- A row lasts as long as its clip. Without a clip it lasts the estimated reading time (about 2.5 words per second).
- Rows with no typed time start right after the previous row (0.25 s gap). The first row starts at 0.3 s. Type a time in the left box (or press **set now** while paused) to force a start. If two voices overlap you get a warning.

## Length
Automatic: the end of the last row plus 0.8 s, never shorter than the scene's minimum (5 s for `Stage`). To force a length, type seconds in **Video length in seconds**. Anything after that time is cut, and the log box warns you.

## Music and sound
- **Music**: pick a file. **remove** takes it out. **Music volume** (starts at 25) and **Effects volume** (starts at 50) change the mix. Music gets quieter under the voice by itself.
- Sound effects come from moves and from `sfx:name` words. `ambience:rain` (or wind, crickets, birds) plays a bed under the video; `ambience:off` stops it.
- Nobody has listened to the new sounds yet. Do HUMAN_TODO step 4 first and tell a Claude which ones are bad.

## Check before you export
1. Play it. Space = play/pause. Left/Right = one frame. Shift+Left/Right = one second. **Preview** can be `Draft 540p (fast)` on a slow computer; it does not change the export.
2. **Overlay**: `Safe zones` or `TikTok mock` shows where TikTok covers the screen (key `O` switches). The overlay is NEVER in the exported video.
3. Press **Audit safe zones**. Clean = "No important item touches a TikTok UI zone". If it lists something, change the script (for example fewer characters with `cam:push-in`) and audit again.
4. Read the log box (left panel, bottom): warnings about bad words appear there.

## Export
1. **Export MP4**. The log box shows the percent and about how many seconds are left. **Cancel export** (under Export MP4) stops it and saves no file. (Added by S32, never tried in a browser yet.)
2. When done it downloads `stage.mp4` (named after the scene) and the log says `Done. Video codec: ... Audio: yes`. 1080x1920, 30 fps, captions burned in. If it says `Audio: no`, check that you have a voice, music or effects.
3. **Save cover PNG (current frame)**: move the playhead to the frame you like first. The cover has no captions. It downloads as `stage-cover.png`.
4. Play the mp4 once with sound before you upload.

## If the video codec is not H.264
Linux Chrome sometimes cannot make H.264. The Studio then falls back to VP9 and says so in the log. AAC audio is added by a built-in encoder. If TikTok refuses the file, convert it (I have not tested this): `ffmpeg -i stage.mp4 -c:v libx264 -c:a aac out.mp4`.

## If something is wrong
- Yellow/plain warnings in the log: read them, they say the fix.
- Studio slow: use `Draft 540p`, and see HUMAN_TODO A step 7 (speed test).
- Anything else: give the exact message to a Claude.
