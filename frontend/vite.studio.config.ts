import { defineConfig } from "vite";

// Separate from vite.config.ts on purpose: that one belongs to the ICP template
// and needs a running ICP network. The studio needs nothing but the browser.
export default defineConfig({
  server: { port: 5174, open: "/studio.html" },
});
