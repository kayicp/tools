import { AbsoluteFill, Html5Audio, staticFile, useCurrentFrame, spring, interpolate } from "remotion";
import { Character, PALETTE } from "../../assets/src";
import type { CharacterProps } from "../../assets/src";
import { estimate, anchorTime, FPS } from "./timing";
import type { EpisodeT, SeriesT } from "./schema";
import { KAWAII } from "./fonts";

export type Props = { series: SeriesT; episode: EpisodeT; audio?: { file: string; seconds: number } };
const SKY = { day: "#87cdee", sunset: "#f5a873", night: "#2f3a66", rainy: "#8c9bab" } as Record<string, string>;
const X = { far_left: 130, left: 267, center_left: 403, center: 540, center_right: 677, right: 813, far_right: 950 } as Record<string, number>;
const GROUND = 1250;
const FLAP = ["open_small", "open_wide", "open_small", "closed"] as const;

// Slots are closer together than a character is wide, so keep the order but push neighbors apart.
function layout(actors: { character: string; slot: string }[]) {
  const height = [560, 560, 560, 500, 420][actors.length] ?? 420;
  const gap = height * 0.6, min = height * 0.33, max = 1080 - min;
  const placed = actors.map(a => ({ id: a.character, x: X[a.slot] })).sort((a, b) => a.x - b.x);
  placed.forEach((p, i) => { p.x = Math.max(p.x, i ? placed[i - 1].x + gap : min); });
  for (let i = placed.length - 1; i >= 0; i--) placed[i].x = Math.min(placed[i].x, i < placed.length - 1 ? placed[i + 1].x - gap : max);
  return { height, x: Object.fromEntries(placed.map(p => [p.id, p.x])) };
}

// Art comes from assets/. Species that aren't drawn yet show up as a bunny in their own colors.
export const Episode: React.FC<Props> = ({ series, episode, audio }) => {
  const f = useCurrentFrame(), t = f / FPS;
  const tl = estimate(episode, audio?.seconds);
  const word = [...tl.words].reverse().find(w => w.start <= t) ?? tl.words[0];
  const line = episode.voiceover.find(l => l.id === word.line)!;
  const scene = episode.scenes.find(s => {
    const a = tl.lines[s.from].start, b = tl.lines[s.to].end + 0.15;
    return t >= a && t < b;
  }) ?? episode.scenes[episode.scenes.length - 1];
  const s0 = tl.lines[scene.from].start, s1 = tl.lines[scene.to].end;
  const zoom = scene.camera.move === "slow_zoom_in" ? interpolate(t, [s0, s1], [1, 1.08], { extrapolateRight: "clamp" }) : 1;
  const loc = series.locations.find(l => l.id === scene.location)!;
  const expr: Record<string, string> = Object.fromEntries(scene.actors.map(a => [a.character, a.expression]));
  for (const e of scene.events) {
    if (e.type !== "expression") continue;
    if (anchorTime(episode, tl, e.at) <= t) expr[e.character] = e.value;
  }
  const chunk = Math.floor(word.index / 4) * 4;
  const caption = tl.words.filter(w => w.line === line.id && w.index >= chunk && w.index < chunk + 4);
  const end = episode.episode.endCard.show && t >= tl.total - 1.5;
  const stage = layout(scene.actors);
  return (
    <AbsoluteFill style={{ background: SKY[scene.timeOfDay], fontFamily: KAWAII }}>
      {audio && <Html5Audio src={staticFile(audio.file)} />}
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 1180, bottom: 0, background: "#69b34c" }} />
        <div style={{ position: "absolute", left: 120, top: 260, fontSize: 38, color: "#fff" }}>{loc.label}</div>
        {scene.actors.map((a, i) => {
          const c = series.cast.find(c => c.id === a.character)!;
          const talking = line.speaker === c.id && t < tl.lines[line.id].end;
          const pop = a.enter === "none" ? 1 : spring({ frame: f - s0 * FPS, fps: FPS });
          const x = stage.x[a.character];
          const left = a.facing ? a.facing === "left" : x > 540;
          const breathe = Math.sin(f / 14 + i * 2) * 0.015;
          const bob = talking ? Math.sin(f / 3) : 0;
          const h = stage.height, w = h * 0.8, feet = h * 0.96;
          return (
            <div key={a.character} style={{ position: "absolute", left: x - w / 2, top: GROUND - feet, width: w, height: h,
              transformOrigin: `50% ${feet}px`, transform: `scale(${pop * (left ? -1 : 1)}, ${pop})`, zIndex: talking ? 1 : 0 }}>
              <Character species={c.species as CharacterProps["species"]} colors={c.colors as CharacterProps["colors"]} accessories={c.accessories as CharacterProps["accessories"]}
                expression={expr[a.character] as CharacterProps["expression"]}
                mouth={talking ? FLAP[Math.floor(f / 3) % FLAP.length] : "auto"}
                blink={(f + i * 37) % 105 < 4}
                pose={{ squashX: 1 - breathe, squashY: 1 + breathe, headRot: bob * 3, earLRot: bob * 4, earRRot: bob * -4 }} />
            </div>
          );
        })}
        {scene.props.map((p, i) => (
          <div key={i} style={{ position: "absolute", left: X[p.slot] - 90, top: 1280, width: 180, padding: "30px 0", borderRadius: 30, background: PALETTE.cream.base, textAlign: "center", fontSize: 32 }}>{p.name}</div>
        ))}
      </AbsoluteFill>
      {!end && (
        <div style={{ position: "absolute", left: 130, right: 300, top: 450, display: "flex", justifyContent: "center", gap: 20, flexWrap: "wrap" }}>
          {caption.map(w => (
            <span key={w.index} style={{ fontSize: 68, fontWeight: 700, color: w.index === word.index ? "#f4c542" : "#fff", WebkitTextStroke: "3px #333", paintOrder: "stroke fill" }}>{w.text}</span>
          ))}
        </div>
      )}
      {end && (
        <div style={{ position: "absolute", left: 120, right: 120, top: 330, padding: 40, borderRadius: 40, background: PALETTE[series.series.themeColors.primary as keyof typeof PALETTE].base, color: "#fff", textAlign: "center" }}>
          <div style={{ fontSize: 70, fontWeight: 700 }}>Part {episode.episode.number + 1}</div>
          <div style={{ fontSize: 42 }}>{series.series.title}</div>
          <div style={{ fontSize: 42 }}>{episode.episode.endCard.nextTeaser}</div>
        </div>
      )}
    </AbsoluteFill>
  );
};
