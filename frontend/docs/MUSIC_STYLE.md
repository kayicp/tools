# MUSIC STYLE (S67). Measured from the human's 5 reference mp3 files (pet_audio1..5). NOBODY HEARD THEM: Claude cannot listen; these are numbers from librosa (tempo, key, spectrum). The human must listen to anything built and say what is wrong.

| file | length | tempo | key (guess) | sound (from numbers) | loop shape (root note per 2 s) |
|---|---|---|---|---|---|
| 1 | 65 s | ~117 bpm | C major | warm, soft, quite tonal, mid dynamics | G G E E G C E E G C A D ... (I-vi-IV-V style, bouncy) |
| 2 | 80 s | ~108 bpm | C minor | dark, quiet, big swells (dynamics 0.74) | C C G D# C C G G F G# G# ... (i, III, VI, v: sneaky) |
| 3 | 40 s | ~100 bpm (199 = double count) | C major | VERY tonal (music box / piano / mallet like), soft, steady | C G G F F C G F F F (I V IV IV loop, 4 bars) |
| 4 | 54 s | ~108 bpm | C major, one drone | almost no melody, sparse, a held C pedal | C C C C ... (drone: dread / ambient) |
| 5 | 83 s | ~117 bpm | A# major wandering | wide pitch range (C#3..G#5), more movement | G C F A# F D# B D ... (adventurous, modulating) |

## What the numbers say (use as the style target)
- Tempo 100 to 117 bpm. Keys: C major and C minor (so everything can share one key and crossfade cleanly).
- Spectral centre 500 to 1000 Hz = WARM and SOFT, not bright or harsh. Mostly sustained / plucked tones, little drum.
- 4-chord loops (C G F F), one chord per 2 bars. Loops must repeat cleanly; no ending needed (the mixer fades).
- Quiet beds with moving dynamics; the voice-over sits on top (the mixer already ducks music under speech).
- Mood families found: cozy (3), sneaky/dark (2), dread/drone (4), curious/adventure (1, 5).

## Contract for the music words (decided in S67, so builders and prompt writers agree)
Same way as `sfx:` and `ambience:`; names are the truth in code (`engine/audio/music.ts`, to be created):
- `bgm:<name>` a looping music bed from this row on. `bgm:<name>:60` = 60 percent loudness. `bgm:off` stops it. A new `bgm:` replaces the old one with a crossfade. Persists until `bgm:off` (like `ambience:`).
- `jingle:<name>` a short one-shot (1 to 4 s) like an sfx. The bed ducks under it.
- Starter bgm: cozy, curious, hopeful, bright, sneaky, tense, sad, dread.
- Starter jingle: win, fail, reveal, twist, question, sneak, sad, cozy.
- Missing name = the writing model sends a REQUEST CARD (TYPE: music) like any other missing thing; a builder Claude composes it in code and adds the word to NEW THINGS in STUDIO.md.
