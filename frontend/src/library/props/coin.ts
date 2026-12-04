/** Flat 3-tone gold coin. Origin = center. r = radius. */
import { g, organic, shape, star, type Item } from '../../engine';
import { tones } from '../style';

const gold = tones('#ffc933', { dark: '#e08a00', light: '#fff1a6' });

export function makeCoin(r: number): Item {
  return g({ name: 'coin' }, [
    shape(organic(r, r, 5, 0.015), { fill: gold.dark }),
    shape(organic(r * 0.9, r * 0.9, 6, 0.015), { x: -r * 0.03, y: -r * 0.04, fill: gold.base }),
    shape(organic(r * 0.7, r * 0.7, 7, 0.015), { x: -r * 0.03, y: -r * 0.03, fill: '#f5ae1d' }),
    shape(organic(r * 0.62, r * 0.62, 8, 0.015), { x: -r * 0.04, y: -r * 0.05, fill: gold.base }),
    shape(star(0, 0, r * 0.4, r * 0.18, 5), { x: r * 0.02, y: r * 0.03, fill: gold.dark }),
    shape(organic(r * 0.3, r * 0.1, 9, 0.04), { x: -r * 0.42, y: -r * 0.5, rotation: -38, fill: gold.light }),
  ]);
}
