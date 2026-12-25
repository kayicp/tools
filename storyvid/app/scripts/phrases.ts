// Phrase probe: many ways a writer might word a SEE line. Prints the ones the app does NOT understand, or turns into a made-up thing.
// Never fails: it is a to-do list for the agent (read from app/out/report.txt), not a test. A phrase that gets fixed moves to selftest.ts.
import { compileScripts } from "../src/compile";

const PHRASES = `momo giggles|momo laughs loudly|momo smiles at kiki|momo grins|momo frowns|momo rolls her eyes|momo crosses her arms|momo scratches her head|momo covers her mouth|momo wipes a tear
momo looks down|momo looks up|momo looks away|momo looks around|momo stares|momo blinks|momo winks at kiki|momo glares at kiki|momo raises an eyebrow|momo hangs her head
momo stomps|momo claps her hands|momo waves goodbye|momo waves back|momo reaches for cookie|momo holds out cookie|momo offers cookie|momo shares cookie with kiki|momo splits cookie|momo hands cookie back
momo tiptoes to the bench|momo rushes to the bench|momo stands by the bench|momo stands next to kiki|momo moves closer to kiki|momo steps closer|momo follows kiki|momo turns away|momo turns back|momo walks over
momo gasps loudly|momo is very happy|momo looks very sad|momo starts to cry|momo bursts into tears|momo stops crying|momo calms down|momo panics|momo thinks|momo wonders
momo counts 3 coin|momo drops coin|momo picks cookie up|momo lifts the cup|momo looks at cookie|momo sniffs cookie|momo tastes cake|momo takes a bite of cake|momo blows out candle|momo pours tea
momo writes letter|momo gives kiki a hug|momo gives kiki a flower|momo kisses kiki|momo pats kiki|momo holds kiki's hand|momo high fives kiki|momo shakes kiki's hand|momo pulls kiki|momo tickles kiki
momo sits next to kiki|momo lies down|momo wakes up|momo stretches|momo yawns|momo kneels|momo ducks|momo hides behind the bench|momo peeks|momo searches
momo catches cookie|momo kicks ball|momo rings the bell|momo sings|momo cheers kiki on|momo pats her tummy|momo licks ice_cream|momo closes the box|momo wraps the gift|momo digs
momo swings the umbrella|momo pops the balloon|momo counts the coins|momo wipes the table|momo holds her breath|momo covers her eyes|momo peeks into the box|momo falls to her knees|momo jumps back|momo freezes in place`.split(/[|\n]/);

const unknown: string[] = [], madeUp: string[] = [];
for (const see of PHRASES) {
  const c = compileScripts(`EPISODE 1: T\nSCENE: park | day | cozy_slow\nHERE: momo, kiki\nmomo: One.\nSEE: ${see}`, { cast: [{ id: "momo" }, { id: "kiki" }] })[0];
  if (!c?.episode || c.wanted.length) { unknown.push(see); continue; }
  const made = JSON.stringify(c.episode.scenes[0]).match(/new:[a-z0-9_]+/g);
  if (made) madeUp.push(`${see} -> ${[...new Set(made)].join(", ")}`);
}
console.log(`${PHRASES.length} phrases: ${unknown.length} not understood, ${madeUp.length} made up a thing.`);
if (unknown.length) console.log("NOT UNDERSTOOD: " + unknown.join(" | "));
if (madeUp.length) console.log("MADE UP A THING:\n" + madeUp.join("\n"));
