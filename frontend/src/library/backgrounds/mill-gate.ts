/** A tall iron gate with vertical bars, a small gate hut with a chalk board beside it, a long lane running away. Moods dawn morning. */
import { W, g, organic, rect, shape, type Component } from '../../engine';
import { tones } from '../style';
import { box, ground, lump, pick, placeGrade, placeSky, GROUND } from './place-kit';

export const MILL_GATE_MOODS = ['dawn', 'morning'];

export function makeMillGate(o: { mood?: string; seed?: number } = {}): Component {
  const mood = pick(o.mood, MILL_GATE_MOODS);
  const c = placeGrade(mood);
  const root = g({ name: 'mill-gate' }, [placeSky(mood, 520, 18)]);
  // far mill and the lane running away to a point
  root.add(shape(lump(400, 470, 280, 90, 21, 4), { fill: c('#7c7c74') }), shape(lump(560, 430, 70, 130, 22, 3), { fill: c('#6a6a62') }));
  const lane = tones(c('#b8b8a8'));
  root.add(shape(rect(0, 556, W, GROUND - 556 + 20), { fill: c('#9a9a8e') }), shape(`M520 556L560 556L860 ${GROUND + 20}L220 ${GROUND + 20}z`, { fill: lane.base }), shape(`M520 556L530 556L400 ${GROUND + 20}L220 ${GROUND + 20}z`, { fill: lane.light, opacity: 0.5 }));
  // the gate: posts, top rail, vertical bars, bottom rail
  const iron = tones(c('#5a5a5a'));
  root.add(shape(rect(250, 250, 30, GROUND - 250), { fill: iron.dark }), shape(rect(800, 250, 30, GROUND - 250), { fill: iron.dark }), shape(organic(26, 14, 3, 0.05), { x: 265, y: 250, fill: iron.base }), shape(organic(26, 14, 4, 0.05), { x: 815, y: 250, fill: iron.base }));
  for (let x = 290; x < 800; x += 44) root.add(shape(rect(x, 300, 14, GROUND - 300), { fill: iron.base }), shape(rect(x, 300, 4, GROUND - 300), { fill: iron.light }), shape(`M${x - 4} 300l11 -26l11 26z`, { fill: iron.dark }));
  root.add(shape(rect(250, 330, 580, 26), { fill: iron.dark }), shape(rect(250, 820, 580, 26), { fill: iron.dark }));
  // gate hut (left) and chalk board (right)
  box(root, 10, 600, 220, 360, '#8a8a82', c, 31, 4);
  root.add(shape(`M-20 610L120 520L250 610z`, { fill: c('#4a4237') }), shape(lump(60, 700, 80, 100, 32, 3), { fill: c('#3a3226') }), shape(lump(150, 690, 60, 60, 33, 3), { fill: c('#bfe6f7') }));
  root.add(shape(rect(918, 760, 12, 200), { fill: c('#4a3a2a') }), shape(rect(988, 760, 12, 200), { fill: c('#4a3a2a') }));
  box(root, 880, 640, 170, 150, '#2f3a34', c, 41, 3);
  for (let i = 0; i < 4; i++) root.add(shape(rect(900, 668 + i * 28, 90 - (i % 2) * 24, 5), { fill: '#e8e6dc', opacity: 0.85 }));
  ground(root, '#9a9a8e', c);
  return { root };
}
