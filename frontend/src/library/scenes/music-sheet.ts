/**
 * Review scene for the music kit (Round 2). Press play WITH SOUND ON in the Studio:
 * 1) each music bed plays for one loop and a quarter, so you hear the loop restart (the seam must be invisible);
 * 2) each jingle plays alone;
 * 3) a ducking demo: a bed with a jingle on top (the bed must go down under the jingle).
 * Use the name you hear in a script row as `bgm:<name>` or `jingle:<name>`.
 */
import { BGM_INFO, BGM_NAMES, H, JINGLE_NAMES, W, bgmBpm, bgmKey, bgmLoopSeconds, defineScene, g, jingleSeconds, rect, shape, text, type BgmCue, type JingleCue } from '../../engine';

const GAP = 1; // silence after each piece
const bedLen = (n: (typeof BGM_NAMES)[number]): number => bgmLoopSeconds(n) * 1.25;

export const musicSheet = defineScene({
  id: 'music-sheet',
  title: 'Music: every bed and jingle (turn sound on)',
  duration: BGM_NAMES.reduce((s, n) => s + bedLen(n) + GAP, 0) + JINGLE_NAMES.reduce((s, n) => s + jingleSeconds(n) + GAP, 0) + 14,
  build() {
    // Timeline, in seconds.
    const bgm: BgmCue[] = [];
    const jingles: JingleCue[] = [];
    const slots: { t0: number; t1: number; head: string; name: string; sub: string[] }[] = [];
    let t = 0;
    BGM_NAMES.forEach((name, i) => {
      const len = bedLen(name);
      bgm.push({ t, name }, { t: t + len, name: 'off' });
      slots.push({ t0: t, t1: t + len + GAP, head: `bed ${i + 1} / ${BGM_NAMES.length}`, name, sub: [`${bgmBpm(name)} bpm, ${bgmKey(name)}`, BGM_INFO[name], `loop ${bgmLoopSeconds(name).toFixed(1)} s, restarts at ${(t + bgmLoopSeconds(name)).toFixed(1)} s`] });
      t += len + GAP;
    });
    JINGLE_NAMES.forEach((name, i) => {
      jingles.push({ t: t + 0.1, name });
      slots.push({ t0: t, t1: t + jingleSeconds(name) + GAP, head: `jingle ${i + 1} / ${JINGLE_NAMES.length}`, name, sub: [`plays once, ${jingleSeconds(name).toFixed(1)} s`, '', ''] });
      t += jingleSeconds(name) + GAP;
    });
    bgm.push({ t, name: 'hopeful' }, { t: t + 12, name: 'off' });
    jingles.push({ t: t + 5, name: 'win' });
    slots.push({ t0: t, t1: t + 14, head: 'ducking demo', name: 'bed + jingle', sub: ['bed: hopeful. jingle: win.', 'the bed must go DOWN under the jingle', 'and come back after it'] });

    const head = text('', { x: W / 2, y: 520, size: 48, fill: '#e8d3a8' });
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
