import type { SceneDef } from '../../engine';
import { castMotion, castSheet } from './cast';
import { bgSheet } from './bg-sheet';
import { castAccessories } from './accessories';
import { demo } from './demo';
import { duo } from './duo';
import { musicSheet } from './music-sheet';
import { propSheet } from './prop-sheet';
import { soundSheet } from './sound-sheet';
import { castPalettes, castSpecies } from './species';
import { stage } from './stage';

/** Every scene listed here shows up in the Studio dropdown. Add new scenes to this array. */
export const scenes: SceneDef[] = [stage, duo, castSheet, castMotion, demo, propSheet, bgSheet, castSpecies, castPalettes, castAccessories, soundSheet, musicSheet];
