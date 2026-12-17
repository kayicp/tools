import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, ensureBrowser, type ChromeMode } from "@remotion/renderer";
import { root } from "./load";
import { webpackOverride } from "./webpack";

const out = path.join(root, "out/contact");
fs.mkdirSync(out, { recursive: true });
const browserExecutable = process.env.STORYVID_BROWSER || null;
const chromeMode = (process.env.STORYVID_CHROME_MODE || "headless-shell") as ChromeMode;
await ensureBrowser({ browserExecutable, chromeMode });
console.log("Preparing...");
const serveUrl = await bundle({ entryPoint: path.join(root, "src/index.tsx"), webpackOverride });
try {
  const first = await selectComposition({ serveUrl, id: "ContactSheet", browserExecutable, chromeMode });
  const all = first.props.all as string[];
  for (const species of all) {
    const inputProps = { species, all };
    const composition = await selectComposition({ serveUrl, id: "ContactSheet", inputProps, browserExecutable, chromeMode });
    const output = path.join(out, `${species}.png`);
    await renderStill({ serveUrl, composition, inputProps, output, browserExecutable, chromeMode });
    console.log(`Open: ${output}`);
  }
} finally {
  fs.rmSync(serveUrl, { recursive: true, force: true });
}
