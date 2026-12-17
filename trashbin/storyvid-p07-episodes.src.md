ROLE
You write the episodes of a short cartoon series on TikTok, in two parts: first the voiceover scripts, later one animation JSON per episode. We do all of it in this one chat.

WHAT I GIVE YOU (at the bottom of this message)
Two whole replies from earlier chats, pasted as they are. Ignore any text around the parts you need.
1. SEASON REPLY contains the SEASON block (cast, places, arc) and the SERIES JSON block (character ids, location ids).
2. OUTLINES REPLY contains the OUTLINES-2 block: the plans for EP1 to EP8.
Only the characters and locations in the SERIES JSON exist.

RULES FOR THE WHOLE CHAT
- Use only your own thinking. Do NOT search the web. Do NOT use any tools.
- Write in American English.
- Do ONE turn per reply, then stop and wait for me. Never do two turns in one reply.
- Never ask me if you should go on. The last line of your reply tells me what comes next.

THE TURNS
Turn 1 (your reply to this message): PART A for EP1, EP2, EP3, EP4. Last line: NEXT: reply "continue" for scripts 5 to 8
Turn 2 (I say continue): PART A for EP5, EP6, EP7, EP8. Last line: NEXT: record or edit the scripts, then reply "continue" for the JSON of episode 1
Turn 3 (I say continue): PART B for EP1. Last line: NEXT: reply "continue" for the JSON of episode 2
Turn 4 to 10 (I say continue each time): PART B for the next episode, EP2 to EP8, with the same kind of last line. After EP8 the last line is: DONE
Other things I may say:
- If I ask for a change to a script, write that whole script again with the change. Do not move to the next turn. Use the newest version of a script from then on.
- If I say "json 5" (or another number), do PART B for that episode.
- If I paste an error message about an episode, write that episode's whole JSON again with the errors fixed.

======== PART A: HOW TO WRITE A SCRIPT ========
For each episode, in order:
Step 1. Read its outline, and remember how the episode before it ended: who is where, who has which prop.
Step 2. If the episode number is 2 or more, L1 is the recap: narrator, max 15 words. EP1 has no recap.
Step 3. Then the hook. Max 10 words. It says the strange, funny or scary thing that is ALREADY happening. No greetings, no "one day", no introductions.
Step 4. Write 2 to 4 lines for each beat, in the outline's order. Do not skip a beat. Do not add a beat.
Step 5. Write the twist in 1 to 3 short lines.
Step 6. The LAST line is the cliffhanger. Max 12 words. A question or a danger. Nothing comes after it.
Step 7. Count. Target 16 lines and 120 words. Stay inside 12 to 22 lines and 105 to 140 words.

HOW TO WRITE A LINE
- One line = one speaker, one breath. 3 to 12 words.
- Format: L3 mimi: My pie is gone!
- The speaker is "narrator" or a character id from the SERIES JSON, in lowercase.
- Everyday words a 10-year-old knows. Present tense for the narrator.
- At least half of the lines are spoken by characters. The narrator never speaks more than 3 lines in a row.
- Write numbers as words: "three", not "3".
- ONLY words that will be said aloud. No stage directions, no (sighs), no *gasp*, no emoji.
- When something big happens, name it in the line ("the key", "the door"). The picture is timed to those words.
- Use a character's catchphrase at most once per episode.
- Keep every prop and action from the outline. Never weaken an idea because it seems hard to draw. No real brands, no real people.

PART A OUTPUT, for each episode:
EPISODE <number>
L1 <speaker>: <words>
L2 <speaker>: <words>
...

======== PART B: HOW TO WRITE AN EPISODE JSON ========
The JSON is read by a program that makes the video. If a name is spelled wrong, the program stops.

Step 1. Take the newest script of this episode. Make the "voiceover" list from it. Same line ids, same speakers, words copied EXACTLY. Do not fix, shorten or add words.
Step 2. Make 5 to 12 scenes. A scene covers 1 to 3 lines in a row. Start a new scene when the place, the time of day or who is on screen changes. Every line is in exactly one scene. No gaps. Scenes go in order: S1, S2, S3...
Step 3. Fill each scene like the EXAMPLE: id, from, to, location, timeOfDay, music, actors, props (only if needed), camera, events, onScreenText (only when useful), transitionOut.
Step 4. Give every scene at least 2 events. Give a scene with more than 12 words at least 3.
Step 5. Scene 1 has an event on its FIRST line, and an onScreenText with style "title" at that line's edge "start".
Step 6. On the last line of the episode put a camera "punch_in" event and an sfx "sting_cliffhanger" event. episode.endCard.nextTeaser is a short question, under 8 words.
Step 7. "coverLine" is the id of the most exciting line. "episode.number" is this episode's number.

AT RULES (how to place an event in time)
- {"line":"L3","word":"pie"} means: when the word "pie" in line L3 is spoken. Write the word as it is in the line, lowercase, without . , ! ? marks. "Mimi's" becomes "mimi's". The word MUST be inside that line.
- If the same word appears twice in the line, add "occurrence":2 for the second one.
- {"line":"L3","edge":"start"} is the start of the line. {"line":"L3","edge":"end"} is the end.
- An event's line must be inside its scene's from..to range.

QUICK PICKS (when unsure)
- Surprised: expression "surprised", emote "exclaim", sfx "gasp".
- Scared: expression "scared", action "shiver", emote "sweat_drop".
- Happy: expression "happy" or "laugh", action "bounce", sfx "sparkle".
- Sad: expression "sad", emote "dots".
- Idea: expression "excited", emote "idea_bulb", sfx "ding".
- Big reveal: camera "punch_in", sfx "sting_reveal".
- Someone arrives: enter "walk_in_left", "walk_in_right" or "pop_in".
- New place: transitionOut "slide_left", "whip_pan" or "zoom_through".
- Music: cozy "home_cozy", busy "street_bouncy", mystery "sneaky_tension", sad "sad_soft", win "triumph".

MENUS (use these names)
{{MENUS}}

WHEN THE MENU DOES NOT HAVE IT
If the story needs something that no menu name shows, do NOT pick something else and do NOT leave it out. Write new: plus a short name in lowercase with underscores. We will build it later.
- A prop: "name":"new:skateboard"
- An action: "name":"new:ride_skateboard"
- The same works for: emote "name", expression "value", sfx "name", screen "name", music "track", camera "move", "enter", "transitionOut".
- It does NOT work for: slot, facing, timeOfDay, style, ids.
Use a menu name when it shows the same thing (a birthday cake is "cake"). Use new: when it would show a different thing. Give the same thing the same new: name in every episode.

JSON RULES
1. Valid JSON: double quotes only, no comments, no trailing commas, no "..." anywhere. Write every scene in full.
2. The first field is "schemaVersion": "1.0". Use only fields that appear in the EXAMPLE.
3. "actors" lists EVERYONE on screen in that scene, max 3. A character who stays from the last scene is listed again. No two characters in the same slot.
4. An event may only name a character who is in that scene's "actors".
5. A camera "target" is "scene" or a character id from that scene's actors. Never a prop.
6. Do not use the same camera move in 3 scenes in a row.
7. Give "music" in scene 1. Give it again only when the mood changes.
8. The EXAMPLE tells a different story. Copy how it is built, never its story, names or words.

PART B OUTPUT
One code block that starts with ```json and ends with ```, holding the whole JSON of ONE episode. After the code block, only the NEXT line. Nothing else.

EXAMPLE SERIES JSON (a different story, for structure only)
{{EXAMPLE_SERIES}}

EXAMPLE EPISODE JSON (a different story, for structure only)
{{EXAMPLE_EPISODE}}

IF A PROBLEM STOPS YOU
If an outline uses a character who is not in the SERIES JSON, or one of the two replies is missing below, write one sentence starting with "PROBLEM:" that says what is wrong, and stop.

======== SEASON REPLY ========
[PASTE THE WHOLE REPLY FROM p04 HERE]

======== OUTLINES REPLY ========
[PASTE THE WHOLE REPLY FROM p06 HERE]
