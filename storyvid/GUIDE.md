# How to make one video

Once, after Claude changed something:
`cd ~/Projects/tools/storyvid/app && npm run prompts && npm run verify`
(`verify` must end `All PASS`; `SKIP` lines are fine. It includes the typecheck.)

1. `npm run app` -> at the bottom: **Load prompts** -> copy `story`.
2. New DeepSeek chat, thinking (DeepThink) ON. Paste, put your idea at the end, send. Say who wins and how it ends, if you know.
   Add one odd, exact detail of your own ("the rat only takes left socks"): prompting alone does not make a model original.
3. Read the script. Not your story? New chat, send again.
4. Paste the whole reply into the top box of the page. Also keep it in a text file.
5. Watch the **Small preview**. Boring part? Note which line it starts on and tell Claude.
6. Yellow box with notes? **Copy notes for the WAM**, send in the same DeepSeek chat, paste the new reply under the old one.
7. Voiceover: all lines in one take, in order (the narrator lines too), about 1.5 s of silence between lines, quiet room,
   phone 15-20 cm away. Page -> Voiceover -> choose file -> check the cuts -> **Use these clips**.
   The page makes every line equally loud. Changing the words of the story clears the one-take recording.
8. **Small preview** again, then **Final 1080p**, download, upload.
   Caption, cover text, hashtags and pinned comment are under `POST` in the reply.

After a few days: send Claude the reply + average watch time + "watched full video" %.
That is how the prompt gets better.
