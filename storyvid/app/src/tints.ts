// "a yellow umbrella" in the script -> that item is drawn yellow for the whole episode (first colour said wins).
// Only items with one main colour can change (assets/src/items.tsx MAIN).
const COLOUR: Record<string, string> = { red: "rose_red", yellow: "honey_yellow", golden: "honey_yellow", blue: "sky_blue", green: "leaf_green", pink: "bubblegum_pink", purple: "grape_purple", violet: "lavender", orange: "sunset_orange", white: "snow_white", brown: "cocoa_brown", black: "charcoal", mint: "mint" };
const THING: Record<string, string> = { umbrella: "umbrella", balloon: "balloon", flower: "flower", cup: "cup", mug: "cup", gift_box: "gift_box", "gift box": "gift_box", present: "gift_box", gift: "gift_box", apple: "apple", book: "book", ball: "ball" };
const SAID = new RegExp(`\\b(${Object.keys(COLOUR).join("|")})[ _-](?:(?:little|big|small|old|new|paper|shiny)[ _-])?(${Object.keys(THING).join("|")})s?\\b`, "gi");

export function tintsOf(texts: readonly string[]): Record<string, string> | undefined {
  const out: Record<string, string> = {};
  for (const m of texts.join("\n").matchAll(SAID)) out[THING[m[2]!.toLowerCase()]!] ??= COLOUR[m[1]!.toLowerCase()]!;
  return Object.keys(out).length ? out : undefined;
}
