# How to make one video

1. `cd ~/Projects/tools/storyvid/app && npm run app`
2. Top of the page: type your idea, press **Copy**. Say who wins and how it ends, if you know.
   Add one odd, exact detail of your own ("the rat only takes left socks").
3. New DeepSeek chat, thinking (DeepThink) ON. Paste and send.
4. Read the script. Not your story? New chat, send again.
5. Copy the whole reply into the **DeepSeek's reply** box. Also keep it in a text file.
6. Watch the preview. Boring part? Note which line it starts on and tell Claude.
7. Yellow box with notes? **Copy notes for DeepSeek**, send them in the same chat, paste the new reply under the old one.
8. Voiceover: all lines in one take, in order (the narrator too), about 1.5 s of silence between lines, quiet room,
   phone 15-20 cm away. Page -> Voiceover -> choose file -> check the cuts -> **Use these clips**.
   Changing the words of the story clears the one-take recording.
9. **Small preview** again, then **Final 1080p**. The video, cover and posting text save to Downloads by themselves
   (a soft sound says it is done; if the browser asks about several downloads, allow it). Upload.
   The **For posting** box has copy buttons for the caption, hashtags, cover text and pinned comment.

After a few days: send Claude the reply + average watch time + "watched full video" %.

Checking the project (optional): `npm run verify` in `app/`, must end `All PASS`.
