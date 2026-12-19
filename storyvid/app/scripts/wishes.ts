// Prints the long-run wishlist: the things the WAM wanted but skipped to keep the season small (see src/wishes.ts). Read-only.
import { wishlistText } from "../src/wishes";
import { readWishlist, WISHLIST_FILE } from "./wishlist-io";

console.log(wishlistText(readWishlist()));
console.log(`\n(file: ${WISHLIST_FILE})`);
