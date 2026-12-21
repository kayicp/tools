// Kawaii caption font: Fredoka (round, bubbly). Remotion waits for it before rendering a frame.
// Two ways to get it:
//  1. BUNDLED (best): `npm run vendor-font` writes src/fontdata.ts; the font then lives inside the project and renders work offline.
//  2. Google Fonts (default until you run it): needs internet each render. To try another font, change the import:
//     "@remotion/google-fonts/Baloo2", ".../Sniglet", ".../Chewy" or ".../MochiyPopOne" (weights must exist for that font).
import { loadFont } from "@remotion/google-fonts/Fredoka";
import { continueRender, delayRender } from "remotion";
import { FONT_DATA } from "./fontdata";

const LOCAL = "Fredoka Bundled";
let fontFamily: string;
if (FONT_DATA) {
  fontFamily = LOCAL;
  if (typeof document !== "undefined") {   // not in Node (scripts that only import components)
    const handle = delayRender("Fredoka (bundled)");
    Promise.all(Object.entries(FONT_DATA).map(([weight, b64]) =>
      new FontFace(LOCAL, `url(data:font/woff2;base64,${b64}) format("woff2")`, { weight }).load().then(face => { (document.fonts as unknown as { add(f: FontFace): void }).add(face); })))
      .catch(e => console.error("Bundled Fredoka failed to load; the fallback font is used:", e))
      .finally(() => continueRender(handle));
  }
} else {
  fontFamily = loadFont("normal", { weights: ["500", "600", "700"], subsets: ["latin"] }).fontFamily;
}

export const KAWAII = `${fontFamily}, "Baloo 2", "Comic Sans MS", system-ui, sans-serif`;
