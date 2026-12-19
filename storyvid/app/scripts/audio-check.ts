// `npm run audio-check`: every sound effect and music track listed as built (assets/src/implemented.ts) must have its file.
// Make the files with:  python3 ../assets/audio/tools/make_sfx.py   and   python3 ../assets/audio/tools/make_music.py
import fs from "node:fs";
import path from "node:path";
import { IMPLEMENTED_SFX, IMPLEMENTED_MUSIC } from "../../assets/src/implemented";
import { SFX, MUSIC } from "../src/menus";
import { AUDIO_DIR } from "./mix-audio";

const miss = (kind: "sfx" | "music", names: string[]) =>
  names.filter(n => !(kind === "music" && n === "silence")).filter(n => {
    const f = path.join(AUDIO_DIR, kind, n + ".wav");
    return !fs.existsSync(f) || fs.statSync(f).size < 1000;
  });

const badSfx = miss("sfx", IMPLEMENTED_SFX), badMusic = miss("music", IMPLEMENTED_MUSIC);
const notListed = [...SFX.filter(n => !IMPLEMENTED_SFX.includes(n)).map(n => `sfx ${n}`), ...MUSIC.filter(n => !IMPLEMENTED_MUSIC.includes(n)).map(n => `music ${n}`)];
console.log(`Sound effects: ${IMPLEMENTED_SFX.length - badSfx.length} of ${IMPLEMENTED_SFX.length} listed ones have a file. Music: ${IMPLEMENTED_MUSIC.length - 1 - badMusic.length} of ${IMPLEMENTED_MUSIC.length - 1}.`);
if (badSfx.length) console.log(`MISSING sfx files: ${badSfx.join(", ")}\n  -> python3 ../assets/audio/tools/make_sfx.py`);
if (badMusic.length) console.log(`MISSING music files: ${badMusic.join(", ")}\n  -> python3 ../assets/audio/tools/make_music.py`);
if (notListed.length) console.log(`Not made yet (menu names without a sound): ${notListed.join(", ")}`);
if (badSfx.length || badMusic.length) process.exit(1);
console.log("OK: every listed sound has its file.");
