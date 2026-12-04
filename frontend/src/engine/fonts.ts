/**
 * Canvas text silently falls back to a default font if the real one is not
 * loaded yet. Always await this before drawing or exporting.
 * Specs look like '700 40px Fredoka'. Import the font CSS first
 * (e.g. import '@fontsource/fredoka/700.css').
 */
export async function loadFonts(specs: string[]): Promise<void> {
  await Promise.all(specs.map((s) => document.fonts.load(s)));
  await document.fonts.ready;
}
