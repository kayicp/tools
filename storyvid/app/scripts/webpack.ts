import path from "node:path";
import type { WebpackOverrideFn } from "@remotion/bundler";
import { root } from "./load";

// Art lives in ../assets, which has no node_modules of its own: let it find react in app/.
export const webpackOverride: WebpackOverrideFn = (config) => ({
  ...config,
  resolve: { ...config.resolve, modules: [...(config.resolve?.modules ?? ["node_modules"]), path.join(root, "node_modules")] },
});
