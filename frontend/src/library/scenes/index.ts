import type { SceneDef } from '../../engine';
import { castMotion, castSheet } from './cast';
import { demo } from './demo';
import { duo } from './duo';

/** Every scene listed here shows up in the Studio dropdown. Add new scenes to this array. */
export const scenes: SceneDef[] = [duo, castSheet, castMotion, demo];
