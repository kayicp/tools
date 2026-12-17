import { AbsoluteFill } from "remotion";
import { Character, IMPLEMENTED_SPECIES, IMPLEMENTED_ACCESSORIES } from "../../assets/src";
import type { CharacterProps, ColorName, Species } from "../../assets/src";
import { EXPRESSIONS } from "./menus";

// One PNG per species with everything aiai has drawn, labeled, so the creator can point at what's wrong.
type Cell = { label: string; flip?: boolean } & Partial<CharacterProps>;
type Section = { title: string; cells: Cell[] };
const COLS = 6, W = 270, H = 370, HEAD = 80;
const colors = (main: ColorName, belly: ColorName = "cream", accent: ColorName = "bubblegum_pink") => ({ main, belly, accent });

function sections(): Section[] {
  return [
    { title: "Expressions", cells: EXPRESSIONS.map(e => ({ label: e, expression: e as CharacterProps["expression"] })) },
    { title: "Talking and blinking", cells: [
      ...(["closed", "open_small", "open_wide"] as const).map(m => ({ label: `mouth: ${m}`, mouth: m })),
      { label: "blink", blink: true },
    ] },
    { title: "Accessories", cells: Object.entries(IMPLEMENTED_ACCESSORIES).flatMap(([slot, names]) =>
      names.map(n => ({ label: n, accessories: { [slot]: n } }))) },
    { title: "Colors", cells: (["snow_white", "caramel", "cocoa_brown", "silver", "lavender", "charcoal"] as const)
      .map(c => ({ label: c, colors: colors(c) })) },
    { title: "Can it move?", cells: [
      { label: "wave", expression: "happy", pose: { armRRot: -150 } },
      { label: "head tilt", expression: "confused", pose: { headRot: 20 } },
      { label: "lean", pose: { bodyRot: 15 } },
      { label: "squash", expression: "surprised", pose: { squashX: 1.25, squashY: 0.8 } },
      { label: "stretch", expression: "excited", pose: { squashX: 0.85, squashY: 1.2 } },
      { label: "facing left", flip: true },
    ] },
  ];
}
const rows = (s: Section) => Math.ceil(s.cells.length / COLS);
export const sheetSize = () => ({
  width: COLS * W,
  height: 90 + sections().reduce((h, s) => h + (s.cells.length ? HEAD + rows(s) * H : 0), 0),
});

export type SheetProps = { species: string; all: string[] };
export const sheetDefaults: SheetProps = { species: IMPLEMENTED_SPECIES[0], all: IMPLEMENTED_SPECIES };
export const ContactSheet: React.FC<SheetProps> = ({ species }) => (
  <AbsoluteFill style={{ background: "#cfe9f7", fontFamily: "sans-serif", color: "#333" }}>
    <div style={{ height: 90, lineHeight: "90px", textAlign: "center", fontSize: 48, fontWeight: 800 }}>{species}</div>
    {sections().filter(s => s.cells.length).map(s => (
      <div key={s.title}>
        <div style={{ height: HEAD, lineHeight: `${HEAD}px`, paddingLeft: 30, fontSize: 34, fontWeight: 700 }}>{s.title}</div>
        <div style={{ display: "flex", flexWrap: "wrap" }}>
          {s.cells.map(({ label, flip, ...p }) => (
            <div key={label} style={{ width: W, height: H, textAlign: "center" }}>
              <div style={{ width: 250, height: 312, margin: "10px auto 0", transform: flip ? "scaleX(-1)" : undefined }}>
                <Character species={species as Species} colors={colors("snow_white")} accessories={{}} expression="neutral" {...p} />
              </div>
              <div style={{ fontSize: 24, marginTop: 8 }}>{label}</div>
            </div>
          ))}
        </div>
      </div>
    ))}
  </AbsoluteFill>
);
