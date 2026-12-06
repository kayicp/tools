/**
 * Review scene for the sound kit (T14). Not a story. Press play WITH SOUND ON in the Studio:
 * it plays every new sound (sfx2.ts) one by one with its name on screen, then each ambience bed for 6 seconds.
 * Use the name you hear in a script row as `sfx:<name>` or `ambience:<name>`.
 */
import { AMBIENCE_NAMES, H, W, defineScene, g, rect, shape, text, type AmbCue, type SfxCue } from '../../engine';
import { SFX2_NAMES } from '../../engine/audio/sfx2';

const STEP = 1.7; // seconds per sound (the longest sound is 1.65 s)
const BED = 6; // seconds per ambience bed
const SOUNDS_END = SFX2_NAMES.length * STEP;
const TOTAL = SOUNDS_END + AMBIENCE_NAMES.length * BED;

export const soundSheet = defineScene({
  id: 'sound-sheet',
  title: 'Sounds: every new sound and ambience (turn sound on)',
  duration: TOTAL,
  build() {
    const sfx: SfxCue[] = SFX2_NAMES.map((name, i) => ({ t: i * STEP + 0.1, name }));
    const ambience: AmbCue[] = AMBIENCE_NAMES.map((name, i) => ({ t: SOUNDS_END + i * BED, name }));
    const head = text('', { x: W / 2, y: 520, size: 48, fill: '#9fd9ef' });
    const name = text('', { x: W / 2, y: 700, size: 110, fill: '#ffffff' });
    const sub = text('', { x: W / 2, y: 860, size: 44, fill: '#9fd9ef' });
    const root = g({ name: 'root' }, [shape(rect(0, 0, W, H), { fill: '#1d3a4a' }), head, name, sub]);
    return {
      root,
      background: '#1d3a4a',
      sfx,
      ambience,
      update(t: number) {
        if (t < SOUNDS_END) {
          const i = Math.min(SFX2_NAMES.length - 1, Math.floor(t / STEP));
          head.text = `sound ${i + 1} / ${SFX2_NAMES.length}`;
          name.text = SFX2_NAMES[i];
          sub.text = `next: ${SFX2_NAMES[i + 1] ?? 'ambience beds'}`;
          name.set({ scale: 1 + 0.12 * Math.exp(-(t - i * STEP) * 7) });
        } else {
          const i = Math.min(AMBIENCE_NAMES.length - 1, Math.floor((t - SOUNDS_END) / BED));
          head.text = `ambience ${i + 1} / ${AMBIENCE_NAMES.length}`;
          name.text = AMBIENCE_NAMES[i];
          sub.text = `loops for ${BED} s, then the next one`;
          name.set({ scale: 1 });
        }
      },
    };
  },
});
