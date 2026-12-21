// REUSE FIRST (creator's rule, 2026-12-20): before building anything new, see if something built already does the job.
// An ALIAS says "this name means that built thing": the story can use the new name and NO art, sound or code is made.
//   kind -> { wantedName: builtName }.  Kinds are the ones in needs.ts KINDS: species, backdrop, prop, action, emote, sfx, music, "screen effect", "camera move", transition.
// Order of preference when an ART BRIEF line has a `closest` that is not none (see STATE.md "REUSE FIRST"):
//   1. same job, same look            -> add an alias here (zero art).
//   2. same shape, other colour/size  -> give the EXISTING art a parameter (never copy it), then add an alias here.
//   3. mostly different               -> build new.
//   4. an existing name is too specific or badly named -> RENAME it to the general word everywhere (menus.ts, implemented.ts, the art, SPEC, prompts, fixtures) and keep NO alias for the old name.
//      Creator 2026-12-20: old demos/tests/fixtures never block a rename; new story needs come first. BUT a name the SAVED SEASON uses (season/current, checked by `npm run verify`) is NEVER renamed: that story is already written, and the story's names win. (chime -> bell was done and UNDONE on 12-20 for exactly this reason.)
// Both names must stay valid menu names (menus.ts). The target must be built (implemented.ts / effects.ts / transitions.ts).
export const ALIASES: Record<string, Record<string, string>> = {
  // example (not active): prop: { handbell: "bell" },
};

/** The built name a wanted name stands for, or undefined. */
export const aliasOf = (kind: string, name: string): string | undefined => ALIASES[kind]?.[name];
