// Kawaii caption font: Fredoka (round, bubbly). Remotion waits for it before rendering a frame.
// Needs internet the first time it renders. To try another font, change the import:
// "@remotion/google-fonts/Baloo2", ".../Sniglet", ".../Chewy" or ".../MochiyPopOne" (weights must exist for that font).
import { loadFont } from "@remotion/google-fonts/Fredoka";

const { fontFamily } = loadFont("normal", { weights: ["500", "600", "700"], subsets: ["latin"] });

export const KAWAII = `${fontFamily}, "Baloo 2", "Comic Sans MS", system-ui, sans-serif`;
