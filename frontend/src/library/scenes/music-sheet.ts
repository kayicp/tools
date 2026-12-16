/**
 * Review scene for the music kit. Press play WITH SOUND ON in the Studio:
 * 1) each music bed plays for one loop and a quarter, so you hear the loop restart (the seam must be invisible); beds cross-fade;
 * 2) then every jingle plays over the `cozy` bed (the bed must go DOWN under each jingle and come back).
 * Use the name you hear in a script row as `bgm:<name>` or `jingle:<name>`. Music never stops, so there is no silent part.
 */
import { BGM_INFO, BGM_NAMES, H, JINGLE_NAMES, W, bgmBpm, bgmKey, bgmLoopSeconds, defineScene, g, jingleSeconds, rect, shape, text, type BgmCue, type JingleCue } from '../../engine';

const bedLen = (n: (typeof BGM_NAMES)[number]): number => bgmLoopSeconds(n) * 1.25;
const JINGLE_SLOT = 5; // seconds per jingle

export const musicSheet = defineScene({
  id: 'music-sheet',
  title: 'Music: every bed and jingle (turn sound on)',
  duration: BGM_NAMES.reduce((s, n) => s + bedLen(n), 0) + JINGLE_NAMES.length * JINGLE_SLOT + 2,
  build() {
    const bgm: BgmCue[] = [];
    const jingles: JingleCue[] = [];
    const slots: { t0: number; t1: number; head: string; name: string; sub: string[] }[] = [];
    let t = 0;
    BGM_NAMES.forEach((name, i) => {
      const len = bedLen(name);
      bgm.push({ t, name });
      slots.push({ t0: t, t1: t + len, head: `bed ${i + 1} / ${BGM_NAMES.length}`, name, sub: [`${bgmBpm(name)} bpm, ${bgmKey(name)}`, BGM_INFO[name], `loop ${bgmLoopSeconds(name).toFixed(1)} s, restarts at ${(t + bgmLoopSeconds(name)).toFixed(1)} s`] });
      t += len;
    });
    bgm.push({ t, name: 'cozy' });
    JINGLE_NAMES.forEach((name, i) => {
      jingles.push({ t: t + 0.8, name });
      slots.push({ t0: t, t1: t + JINGLE_SLOT, head: `jingle ${i + 1} / ${JINGLE_NAMES.length} over the cozy bed`, name, sub: [`plays once, ${jingleSeconds(name).toFixed(1)} s`, 'the bed must go down under it', ''] });
      t += JINGLE_SLOT;
    });

    const head = text('', { x: W / 2, y: 520, size: 44, fill: '#e8d3a8' });
    const name = text('', { x: W / 2, y: 700, size: 110, fill: '#ffffff' });
    const subs = [0, 1, 2].map((i) => text('', { x: W / 2, y: 840 + i * 70, size: 42, fill: '#e8d3a8' }));
    const root = g({ name: 'root' }, [shape(rect(0, 0, W, H), { fill: '#3a2a1d' }), head, name, ...subs]);
    return {
      root,
      background: '#3a2a1d',
      bgm,
      jingles,
      update(time: number) {
        const s = slots.find((x) => time >= x.t0 && time < x.t1) ?? slots[slots.length - 1];
        head.text = s.head;
        name.text = s.name;
        subs.forEach((x, i) => (x.text = s.sub[i] ?? ''));
        name.set({ scale: 1 + 0.1 * Math.exp(-(time - s.t0) * 6) });
      },
    };
  },
});
