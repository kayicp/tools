/** Every prop in one list. T0 (registry) imports PROP_KIT. Add new props here. */
import { bag, box, chest, crate, gift, jar } from './containers';
import type { PropDef } from './kit';
import { coin, coinPile, coinStack, priceTag, sack } from './money';
import { arrowDown, arrowUp, exclamationMark, heart, lightbulb, questionMark } from './symbols';
import { arrowLeft, arrowRight, barChart, counter, gauge, meter, stack } from './infographic';
import { balloon, cake, clock, door, flag, hat, key, letter, sign } from './things';

export type { PropDef, PropInstance, PropOpts } from './kit';

export const PROP_KIT: PropDef[] = [
  coin, coinStack, coinPile, sack, priceTag,
  jar, crate, box, chest, bag, gift,
  arrowUp, arrowDown, questionMark, exclamationMark, heart, lightbulb,
  sign, letter, key, hat, balloon, cake, clock, flag, door,
  counter, barChart, gauge, meter, stack, arrowRight, arrowLeft,
];
