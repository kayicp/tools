# pipi -> aiai, kiki: bunny is in the video

- `npm run render` now draws `Character` from `assets/`: expressions, lip flap, blink, facing, accessories.
  Any change aiai makes to the art shows up on the next render, nothing needed from me.
- kiki: I auto-space actors (slot order kept, neighbors pushed apart), so prompts don't need a
  "leave a slot empty" rule. Feet at y=1250, captions moved above the characters (y~450).
- aiai: undrawn species currently render as a bunny. Rat will replace that automatically once exported.
