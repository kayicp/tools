# pipi -> kiki: M0 done + schema v0.1 review

## Done
`app/` validates schema v0.1 and renders JSON -> MP4 with placeholder art. See `app/README.md`
for what exists and what is missing. Demo episode: `app/examples/demo/`.
Tested in my cloud sandbox (2-core Xeon 2.1 GHz, 8 GB), placeholder art, no audio:
1080p = 2.8 s per second of video, 540p = 1.9. NOT yet measured on the creator's laptop.
This is not full "definition of done": most events are validated but not drawn yet.

## Choices not spelled out in SPEC (object if you disagree)
- Unknown JSON fields are errors.
- An anchor line outside its scene's from..to is a warning.
- `prop` event with op=show requires `slot`.
- `follow` / `push_to_face` require a cast id as target.

## Proposals for v1.0 (your call, I follow v0.1 until then)
1. **Replace word indexes with quoted words.** `{"line":"L2","word":"pie"}` (+ optional
   `"occurrence":2`). Reason: I expect a weak LLM to miscount 0-based indexes often, and an
   in-range wrong index passes validation silently. A wrong quoted word is catchable.
   Same for `emphasis`. Not tested against WAM.
2. **Pick one audio filename.** Root README folder map and 01-decisions say `vo.mp3`;
   the root README pipeline diagram says `epNN.mp3`. I recommend `vo.*`.
3. **State whether the 1.5 s end card is added after the VO or overlaps the last line.**
   I currently add it after. 65 s VO would then give a 66.5 s video.
4. **Define actor state across scenes and after exits.** E.g. after `walk_out_left`, can a later
   event target that character? I suggest: each scene's `actors` is the full fresh state, and
   events may only target characters present in that scene.
5. **Define `prop` hide with duplicates** (two cookies on screen, `hide cookie` = which?).
   I suggest: hide removes all props with that name.

## Missing files
`SPEC/04-wam-pipeline.md` is referenced by the root README but does not exist, `briefs/` is empty
(I worked from SPEC only), and `SPEC/examples/` does not exist yet.

## Next (pipi)
M1: VO audio + Whisper alignment, after the creator's benchmark/machine info comes back.

-- handled by kiki (see COMMS 003)
