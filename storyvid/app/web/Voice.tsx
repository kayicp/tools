// Voiceover panel (SPEC/01 v1.1): upload ONE long phone recording (auto-split at pauses, fix cuts by hand) or one file per line.
// Everything stays in this tab's memory. Output = trimmed per-line clips (blob URLs) for the preview.
import * as React from "react";
import { autoCuts, envelope, levelled, mono, peaks as mkPeaks, threshold, trimRange, wav } from "../src/voice";
import type { Clip } from "../src/timing";
import { oddLines, readingScript, takeNotes } from "../src/takes";

type Line = { id: string; speaker: string; text: string };
const CUTS_KEY = "storyvid-cuts"; // the dragged cuts of the last recording, so a reload does not lose them
type Decoded = { samples: Float32Array; sr: number; seconds: number; name: string };

const btn: React.CSSProperties = { font: "inherit", padding: "6px 12px", borderRadius: 10, border: "2px solid #6b5646", background: "#2b2420", color: "inherit", cursor: "pointer", marginRight: 8 };
const panel: React.CSSProperties = { border: "2px solid #6b5646", borderRadius: 14, padding: "12px 16px", margin: "14px 0", background: "#1f1a17" };
const W = 900, H = 120, GRAB = 10; // canvas pixels

let ctx: AudioContext | undefined;
const audio = () => (ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)());

async function decode(file: File): Promise<Decoded> {
  const buf = await audio().decodeAudioData(await file.arrayBuffer());
  return { samples: mono(buf), sr: buf.sampleRate, seconds: buf.duration, name: file.name };
}

/** Add cuts (splitting the longest piece in half) until there are `want`, so the person only has to nudge them. */
function fillCuts(cuts: number[], total: number, want: number): number[] {
  const c = [...cuts];
  while (c.length < want) {
    const b = [0, ...c, total];
    let k = 0;
    for (let i = 1; i < b.length - 1; i++) if (b[i + 1] - b[i] > b[k + 1] - b[k]) k = i;
    c.push((b[k] + b[k + 1]) / 2);
    c.sort((x, y) => x - y);
  }
  return c;
}

const clipOf = (id: string, d: Decoded, a: number, b: number, thr: number): Clip => {
  const [s0, s1] = trimRange(d.samples, d.sr, a, b, thr);
  const part = levelled(d.samples.slice(s0, Math.max(s0 + 1, s1)), d.sr); // every line at the same speaking level
  return { id, src: URL.createObjectURL(new Blob([wav(part, d.sr)], { type: "audio/wav" })), seconds: part.length / d.sr };
};

export const Voice: React.FC<{ lines: Line[]; clips: Clip[]; onClips: (c: Clip[]) => void; pasted: string }> = ({ lines, clips, onClips, pasted }) => {
  const [mode, setMode] = React.useState<"long" | "each">("long");
  const [rec, setRec] = React.useState<Decoded | undefined>();
  const [cuts, setCuts] = React.useState<number[]>([]);
  const [each, setEach] = React.useState<Record<string, Decoded>>({});
  const [msg, setMsg] = React.useState("");
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const drag = React.useRef<number>(-1);
  const playing = React.useRef<AudioBufferSourceNode | undefined>(undefined);
  const want = lines.length - 1;
  const pk = React.useMemo(() => (rec ? mkPeaks(rec.samples, W) : undefined), [rec]);

  // The story changed under us: old cuts/clips no longer match. Compared by the WORDS: every video numbers its lines L1, L2, ..., so the ids alone kept old recordings on a new story.
  // A one-file-per-line recording is filed under its words, so a line that did not change keeps it.
  const keyOf = (l: Line) => `${l.id}|${l.text}`;
  const key = lines.map(keyOf).join("\n");
  React.useEffect(() => { setCuts([]); setRec(undefined); onClips([]); setMsg(""); }, [key]);
  React.useEffect(() => () => { clips.forEach(c => URL.revokeObjectURL(c.src)); }, [clips]);

  React.useEffect(() => {
    const c = canvas.current;
    if (!c || !pk || !rec) return;
    const g = c.getContext("2d")!;
    g.clearRect(0, 0, W, H);
    g.fillStyle = "#2b2420"; g.fillRect(0, 0, W, H);
    g.fillStyle = "#c9a98c";
    for (let x = 0; x < W; x++) { const h = Math.max(1, pk[x] * (H - 8)); g.fillRect(x, (H - h) / 2, 1, h); }
    g.fillStyle = "#f1e6dc"; g.font = "13px system-ui";
    const bounds = [0, ...cuts, rec.seconds];
    cuts.forEach(t => { const x = (t / rec.seconds) * W; g.fillStyle = "#ff8a75"; g.fillRect(x - 1, 0, 3, H); });
    bounds.slice(0, -1).forEach((t, i) => { g.fillStyle = "#f1e6dc"; g.fillText(String(i + 1), (t / rec.seconds) * W + 5, 14); });
  }, [pk, cuts, rec]);

  const cutsOf = (d: Decoded) => `${d.name}|${d.seconds.toFixed(2)}|${key}`;
  React.useEffect(() => {
    if (rec && cuts.length === want) try { localStorage.setItem(CUTS_KEY, JSON.stringify({ of: cutsOf(rec), cuts })); } catch { /* not remembered */ }
  }, [cuts]);
  const notes = React.useMemo(() => (rec ? takeNotes(rec.samples, rec.sr) : []), [rec]);
  const script = readingScript(lines, pasted);
  const saveScript = () => {
    const a = document.createElement("a"), url = URL.createObjectURL(new Blob([script], { type: "text/plain;charset=utf-8" }));
    a.href = url; a.download = "reading-script.txt"; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const load = async (f: File | undefined) => {
    if (!f) return;
    setMsg("Reading the file...");
    try {
      const d = await decode(f);
      const guess = autoCuts(d.samples, d.sr, lines.length);
      setRec(d);
      let kept: number[] | undefined;
      try { const j = JSON.parse(localStorage.getItem(CUTS_KEY) ?? ""); if (j.of === cutsOf(d) && j.cuts.length === want) kept = j.cuts; } catch { /* none kept */ }
      setCuts(kept ?? fillCuts(guess, d.seconds, want));
      setMsg(kept ? "Your earlier cuts for this recording are back." : guess.length < want
        ? `I only found ${guess.length} clear pauses for ${want} cuts, so I guessed the rest. Drag the red cuts to the right places.`
        : `Found ${want} cuts at the longest pauses. Check them: drag a red cut to move it.`);
    } catch {
      setMsg("This browser could not read that file. Try an .m4a, .mp3 or .wav file (phone voice recorders usually make .m4a).");
    }
  };

  const tOf = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)) * rec!.seconds;
  };
  const near = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect(), x = e.clientX - r.left;
    let best = -1, d = GRAB;
    cuts.forEach((t, i) => { const dx = Math.abs((t / rec!.seconds) * r.width - x); if (dx <= d) { d = dx; best = i; } });
    return best;
  };
  const down = (e: React.PointerEvent) => {
    if (!rec) return;
    drag.current = near(e);
    if (drag.current >= 0) canvas.current!.setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const i = drag.current;
    if (!rec || i < 0) return;
    const lo = i > 0 ? cuts[i - 1] + 0.05 : 0.05, hi = i < cuts.length - 1 ? cuts[i + 1] - 0.05 : rec.seconds - 0.05;
    const t = Math.min(hi, Math.max(lo, tOf(e)));
    setCuts(cuts.map((c, k) => (k === i ? t : c)));
  };
  const up = () => { drag.current = -1; };

  const stop = () => { try { playing.current?.stop(); } catch { /* already stopped */ } playing.current = undefined; };
  const play = (d: Decoded, a: number, b: number) => {
    stop();
    const buf = audio().createBuffer(1, d.samples.length, d.sr);
    buf.copyToChannel(new Float32Array(d.samples), 0);
    const src = audio().createBufferSource();
    src.buffer = buf; src.connect(audio().destination);
    void audio().resume();
    src.start(0, a, Math.max(0.05, b - a));
    playing.current = src;
  };

  const apply = () => {
    clips.forEach(c => URL.revokeObjectURL(c.src));
    const out: Clip[] = [];
    if (mode === "long" && rec) {
      const thr = threshold(envelope(rec.samples, rec.sr)), b = [0, ...cuts, rec.seconds];
      lines.forEach((l, i) => out.push(clipOf(l.id, rec, b[i], b[i + 1], thr)));
    } else if (mode === "each") {
      for (const l of lines) {
        const d = each[keyOf(l)];
        if (d) out.push(clipOf(l.id, d, 0, d.seconds, threshold(envelope(d.samples, d.sr))));
      }
    }
    onClips(out);
    setMsg(out.length ? `Using ${out.length} clip(s) in the preview. Lines without a clip keep estimated timing.` : "Nothing to use yet.");
  };

  const bounds = rec ? [0, ...cuts, rec.seconds] : [];
  const odd = rec ? oddLines(lines.map(l => l.text), bounds.slice(1).map((b, i) => b - bounds[i])) : [];
  return (
    <div style={panel}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>Voiceover ({lines.length} lines)</div>
      <details style={{ marginBottom: 10 }}>
        <summary style={{ cursor: "pointer" }}>Reading script (send it to your phone before recording)</summary>
        <div style={{ whiteSpace: "pre-wrap", fontSize: 18, lineHeight: 1.5, margin: "8px 0" }}>{script}</div>
        <button style={btn} onClick={saveScript}>Download as text</button>
      </details>
      <div style={{ marginBottom: 8 }}>
        <button style={{ ...btn, borderColor: mode === "long" ? "#f1e6dc" : "#6b5646" }} onClick={() => setMode("long")}>One long recording</button>
        <button style={{ ...btn, borderColor: mode === "each" ? "#f1e6dc" : "#6b5646" }} onClick={() => setMode("each")}>One file per line</button>
      </div>

      {mode === "long" && (
        <>
          <div style={{ color: "#b9a595", marginBottom: 8 }}>Read all lines in order with a short pause (about 1.5 seconds) between lines. I cut at the longest pauses.</div>
          <input type="file" accept="audio/*,.m4a,.mp3,.wav,.ogg,.aac" onChange={e => void load(e.target.files?.[0])} />
          {rec && (
            <>
              <div style={{ margin: "8px 0 4px", color: "#b9a595" }}>{rec.name}, {rec.seconds.toFixed(1)} s</div>
              <canvas ref={canvas} width={W} height={H} onPointerDown={down} onPointerMove={move} onPointerUp={up}
                style={{ width: "100%", height: H, borderRadius: 10, touchAction: "none", cursor: "ew-resize" }} />
              <div style={{ marginTop: 8 }}>
                {lines.map((l, i) => (
                  <div key={l.id} style={{ display: "flex", gap: 8, alignItems: "center", margin: "4px 0", fontSize: 14 }}>
                    <button style={btn} onClick={() => play(rec, bounds[i], bounds[i + 1])}>Play {i + 1}</button>
                    <span style={{ color: "#b9a595", width: 90 }}>{bounds[i].toFixed(1)}-{bounds[i + 1].toFixed(1)} s</span>
                    <span>{l.text}</span>
                  </div>
                ))}
                <button style={btn} onClick={stop}>Stop</button>
                {[...notes, ...(odd.length ? [`Listen to line ${odd.join(", ")}: the length does not fit the words.`] : [])].map(n => <div key={n} style={{ color: "#ff9d8f", marginTop: 6 }}>{n}</div>)}
              </div>
            </>
          )}
        </>
      )}

      {mode === "each" && (
        <div>
          {lines.map((l, i) => (
            <div key={keyOf(l)} style={{ margin: "6px 0", fontSize: 14 }}>
              <div>{i + 1}. {l.text}</div>
              <input type="file" accept="audio/*,.m4a,.mp3,.wav,.ogg,.aac" onChange={async e => {
                const f = e.target.files?.[0];
                if (!f) return;
                try { const d = await decode(f); setEach(p => ({ ...p, [keyOf(l)]: d })); setMsg(""); }
                catch { setMsg(`Could not read the file for line ${i + 1}. Try .m4a, .mp3 or .wav.`); }
              }} />
              {each[keyOf(l)] && <> <button style={btn} onClick={() => play(each[keyOf(l)], 0, each[keyOf(l)].seconds)}>Play</button><span style={{ color: "#b9a595" }}>{each[keyOf(l)].seconds.toFixed(1)} s</span></>}
            </div>
          ))}
        </div>
      )}

      <div style={{ marginTop: 10 }}>
        <button style={btn} onClick={apply} disabled={mode === "long" ? !rec : !lines.some(l => each[keyOf(l)])}>Use these clips in the preview</button>
        {clips.length > 0 && <button style={btn} onClick={() => { onClips([]); setMsg("Back to estimated timing."); }}>Remove clips</button>}
      </div>
      {msg && <div style={{ marginTop: 8, color: "#e0b84a" }}>{msg}</div>}
    </div>
  );
};
