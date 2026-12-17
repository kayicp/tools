// Source of truth for colors in code. ../palette.json is a copy for swatches.html: edit both together.
import type { ColorName, Tone } from "./types";
export const PALETTE: Record<ColorName, Tone> = {
  cream:          { base: "#FFF1D0", shadow: "#F2D9AA", highlight: "#FFF9EA", outline: "#B98F66" },
  snow_white:     { base: "#FBF8F4", shadow: "#E9DCE4", highlight: "#FFFFFF", outline: "#A98F8A" },
  sunset_orange:  { base: "#FF8A3D", shadow: "#D14925", highlight: "#FFC194", outline: "#8C2D14" },
  honey_yellow:   { base: "#FFC93C", shadow: "#D17B25", highlight: "#FFE194", outline: "#8C5013" },
  leaf_green:     { base: "#5CBF4A", shadow: "#339D3F", highlight: "#A9E296", outline: "#1E6927" },
  mint:           { base: "#8FE3C0", shadow: "#6BBAA7", highlight: "#C1F2D7", outline: "#437D6F" },
  sky_blue:       { base: "#5BC0F0", shadow: "#3F8AC5", highlight: "#A3EFF8", outline: "#255A84" },
  ocean_blue:     { base: "#2F7FD6", shadow: "#1C54AF", highlight: "#87CEED", outline: "#0E3676" },
  lavender:       { base: "#B9A3F0", shadow: "#927CC5", highlight: "#E0CCF8", outline: "#5F4F84" },
  grape_purple:   { base: "#8A4FC9", shadow: "#6C37A5", highlight: "#CD9AE7", outline: "#46206F" },
  bubblegum_pink: { base: "#FF8FB8", shadow: "#D1699B", highlight: "#FFC1D3", outline: "#8C4165" },
  rose_red:       { base: "#E5484D", shadow: "#BC3049", highlight: "#F39A98", outline: "#7E1B2D" },
  cocoa_brown:    { base: "#7A4A2E", shadow: "#642C20", highlight: "#C39B80", outline: "#431B13" },
  caramel:        { base: "#C98B4B", shadow: "#A55634", highlight: "#E7C197", outline: "#6F371E" },
  charcoal:       { base: "#4A4A58", shadow: "#3B3B48", highlight: "#A5A4B4", outline: "#272730" },
  silver:         { base: "#B8BEC8", shadow: "#959AA4", highlight: "#DCE0E6", outline: "#63676E" },
};
export const tone = (c: ColorName): Tone => PALETTE[c] ?? PALETTE.cream; // unknown name -> cream, never crash
export const INK = PALETTE.charcoal.outline;

/** WCAG relative luminance of "#RRGGBB" (0 = black, 1 = white). Used to keep faces readable on dark fur. */
export const luminance = (hex: string): number => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => { const s = v / 255; return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const isDark = (t: Tone): boolean => luminance(t.base) < 0.18;
