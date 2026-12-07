/**
 * Stage size and TikTok layout.
 *
 * IMPORTANT: TikTok publishes NO official numbers for normal posts. Its UI moves
 * with caption length, ads, shop anchors and app updates. Third-party guides
 * disagree: top 108-260px, bottom 320-672px, right rail 120-185px.
 * These values are deliberately CONSERVATIVE. Verify on a real phone
 * (upload as a private draft) and change the numbers here only, in one place.
 */

export const W = 1080;
export const H = 1920;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export interface Zone extends Rect {
  id: string;
  label: string;
}

/** Areas the TikTok UI may cover. Nothing important may touch these. */
export const UI_ZONES: Zone[] = [
  { id: 'top', label: 'Top bar (tabs, search)', x: 0, y: 0, w: W, h: 260 },
  { id: 'bottom', label: 'Username, caption, sound', x: 0, y: 1400, w: W, h: 520 },
  { id: 'rail', label: 'Like / comment / share rail', x: 920, y: 880, w: 160, h: 520 },
  { id: 'left', label: 'Left margin', x: 0, y: 260, w: 60, h: 1140 },
  { id: 'right', label: 'Right margin', x: 1020, y: 260, w: 60, h: 620 },
];

/** Safe everywhere. Put characters, text and key objects inside this. */
export const SAFE: Rect = { x: 60, y: 260, w: 860, h: 1140 };
/** Full width is OK, but only above the right rail. */
export const SAFE_WIDE: Rect = { x: 60, y: 260, w: 960, h: 620 };
/** Where captions go: just below the middle of the screen, clear of the caption area. */
export const CAPTION_BAND: Rect = { x: 60, y: 1020, w: 860, h: 300 };
/**
 * The human adds captions later in CapCut, usually in the caption band.
 * So faces and key action live ABOVE it, in this zone. Scenery may continue behind the band.
 */
export const ACTION_ZONE: Rect = { x: 60, y: 260, w: 860, h: 740 };

export const center = (r: Rect): { x: number; y: number } => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** Stage layout for characters. Feet stand on GROUND_Y. Air things float at AIR_Y. */
export const GROUND_Y = 980;
export const AIR_Y = 640;
/** Default character scale: a ~570 tall critter becomes ~456 tall, inside ACTION_ZONE. */
export const CHAR_SCALE = 0.8;
/**
 * Character centers. SAFE is x 60..920 (center 490). Characters are wider than their bodies (tails, ears, wool).
 * far-left/far-right were 150/830 and made EVERY character touch the left margin / right rail (S21 audit);
 * 240/740 is the narrowest spacing at which every character standing there passes the audit.
 * Three in a row (far-left, center, far-right) are 250 apart.
 */
export const SLOT_X = { 'far-left': 240, left: 320, center: 490, right: 660, 'far-right': 740 } as const;
export type SlotName = keyof typeof SLOT_X;
