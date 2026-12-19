// Reads and writes app/wishlist.json (the long-run wishlist, src/wishes.ts). Only names of things, no story text.
import fs from "node:fs";
import path from "node:path";
import { root } from "./load";
import { emptyWishlist } from "../src/wishes";
import type { Wishlist } from "../src/wishes";

// Set STORYVID_WISHLIST=/some/file.json to use another file (for tests: the demo wishes must not land in the real list).
export const WISHLIST_FILE = process.env.STORYVID_WISHLIST ? path.resolve(process.env.INIT_CWD ?? process.cwd(), process.env.STORYVID_WISHLIST) : path.join(root, "wishlist.json");

export function readWishlist(): Wishlist {
  if (!fs.existsSync(WISHLIST_FILE)) return emptyWishlist();
  try {
    const j = JSON.parse(fs.readFileSync(WISHLIST_FILE, "utf8")) as Partial<Wishlist>;
    return { items: j.items ?? {}, seen: j.seen ?? [] };
  } catch (e) {
    console.log(`${WISHLIST_FILE} is not valid JSON (${(e as Error).message}). Fix or delete it, then run again. Nothing was changed.`);
    process.exit(2);
  }
}

export function writeWishlist(list: Wishlist): void {
  fs.writeFileSync(WISHLIST_FILE, JSON.stringify(list, null, 1) + "\n");
}
