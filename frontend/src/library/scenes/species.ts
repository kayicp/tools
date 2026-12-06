/**
 * Review scenes for the species kit (T6). Not stories. Everything comes from the registry,
 * so a new character added at "ADD HERE" in registry.ts shows up here by itself.
 * cast-species: every character, 3 per row, stepping through all faces (1.4 s each).
 * cast-palettes: every character in all its color variants (happy face).
 */
import { H, W, defineScene, g } from '../../engine';
import { makeMeadow } from '../backgrounds/meadow';
import { EXPRESSIONS } from '../characters/critter';
import { CHARACTERS } from '../registry';

export const castSpecies = defineScene({
  id: 'cast-species',
  title: 'Cast: all species, every face (1.4s each)',
  duration: EXPRESSIONS.length * 1.4,
  build() {
    const bg = makeMeadow();
    const ids = Object.keys(CHARACTERS);
    const cols = 3;
    const rows = Math.ceil(ids.length / cols);
    const cellW = W / cols;
    const rowH = H / rows;
    const k = Math.min(cellW / 400, rowH / 640);
    const cast = ids.map((id, i) => {
      const c = CHARACTERS[id].make();
      c.root.set({ x: cellW * ((i % cols) + 0.5), y: rowH * (Math.floor(i / cols) + 0.9), scale: k, important: true });
      return c;
    });
    const root = g({ name: 'root' }, [bg.root, ...cast.map((c) => c.root)]);
    return {
      root,
      background: '#7fd3f5',
      update(t: number) {
        bg.update?.(t);
        const e = EXPRESSIONS[Math.min(EXPRESSIONS.length - 1, Math.floor(t / 1.4))];
        for (const c of cast) c.apply({ expr: e }, t);
      },
    };
  },
});

export const castPalettes = defineScene({
  id: 'cast-palettes',
  title: 'Cast: color variants (one row per species)',
  duration: 4,
  build() {
    const bg = makeMeadow();
    const ids = Object.keys(CHARACTERS).filter((id) => (CHARACTERS[id].palettes ?? []).length > 0);
    const cols = 3; // default + 2 variants
    const cellW = W / cols;
    const rowH = H / Math.max(ids.length, 1);
    const k = Math.min(cellW / 400, rowH / 640);
    const cast = ids.flatMap((id, r) =>
      ['default', ...(CHARACTERS[id].palettes ?? [])].slice(0, cols).map((pal, c) => {
        const ch = CHARACTERS[id].make({ palette: pal });
        ch.root.set({ x: cellW * (c + 0.5), y: rowH * (r + 0.92), scale: k, important: true });
        return ch;
      }),
    );
    const root = g({ name: 'root' }, [bg.root, ...cast.map((c) => c.root)]);
    return {
      root,
      background: '#7fd3f5',
      update(t: number) {
        bg.update?.(t);
        for (const c of cast) c.apply({ expr: 'happy' }, t);
      },
    };
  },
});
