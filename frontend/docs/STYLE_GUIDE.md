# STYLE GUIDE: flat 3-tone, hand-cut shapes

This is the look of the whole series. It was corrected by the human after a first attempt used gradients and outlines. Do not drift back.

References: the human's 3 reference images (cute pet game: blue cat, brown dog, pink bunny, pig, fox, town street). Ask the human to keep copies in `docs/reference/` (Claude cannot copy images into the project). Read them before making any art.

## The rule

1. **Flat colors only.** No gradients. No outlines. No blur. No shadows with soft edges. (Engine supports them; this series does not use them.)
2. **Every volume is 3 flat shapes** (use `vol()` in `src/library/style.ts`):
   - DARK: the biggest shape, the silhouette.
   - BASE: the main color, a bit smaller, shifted UP-LEFT inside the dark one. This leaves a dark rim at the bottom and right.
   - LIGHT: a small highlight or patch (top-left of the volume, or a muzzle/belly patch).
3. **Shapes are never perfect.** Use `organic()` (a lumpy ellipse with a seed). Different seed for each shape, so left and right ears differ a little. wobble 0.02 for coins/eyes, 0.03-0.05 for bodies, 0.07-0.12 for blotches.
4. **Colors come from `tones(base)`.** It makes dark (slightly more saturated, hue shifted a bit, darker) and light (lighter). Override when a color needs care (white things need a blue-lavender dark).
5. **Ground shadows** are one flat dark-green lumpy ellipse with opacity ~0.4.
6. **Backgrounds** use the same idea: flat hills, a lighter band along each crest, darker lumpy blotches, flat clouds with a pale blue-grey dark underside, stepped flat sun (no glow).

## Face anatomy (see characters/critter.ts)

- Eyes: white sclera (lumpy ellipse), big dark-brown iris (nearly fills it, a thin white ring shows), a lighter-brown patch at the bottom of the iris, ONE white highlight dot at the top-left. Eyelids are flat head-color shapes clipped to the eye.
- Brows: thick dark-brown arcs with round ends (these are lines, not outlines).
- Blush: flat pink lumpy ovals under the eyes.
- Nose: small 3-tone volume. Mouth: dark shapes with a flat pink tongue.

## Checklist before saying "done"

- [ ] No gradient, no outline, no blur anywhere in the new asset.
- [ ] Each volume has dark rim (bottom/right), base, light.
- [ ] No two shapes are identical; nothing is a perfect circle except tiny dots.
- [ ] Rendered and looked at (docs/VISUAL_QA.md), next to a reference.
- [ ] Reads at phone size: shrink the render to 270px wide and look again.
- [ ] Nothing important sits in the TikTok zones or the caption band.
