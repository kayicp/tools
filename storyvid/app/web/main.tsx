// The storyvid page (SPEC/03 G). Runs in the browser. The story lives ONLY in this tab's memory: nothing is saved anywhere.
import * as React from "react";
import { createRoot } from "react-dom/client";
import { Player } from "@remotion/player";
import { Preview, useSoundFiles } from "./PreviewSound";
import { checkPasted, checkEvery, reportEvery, buildEvery, notesEvery, postKit } from "../src/check";
import { allOf } from "../src/extract";
import { estimate, FPS } from "../src/timing";
import type { Clip } from "../src/timing";
import { Voice } from "./Voice";
import { Prompts, Gallery, Sounds } from "./Extras";
import { LEVELS_DEFAULT, clampDb, mixPlan } from "../src/mix";
import type { Levels } from "../src/mix";

/** Effects / Music balance sliders (dB). Remembered in this browser only (a convenience; it can come back empty). */
const LEVELS_KEY = "storyvid-levels-2"; // 2 = 2026-12-26: louder music files, so a remembered "+12" must not carry over into the video
function useLevels(): [Levels, (l: Levels) => void] {
  const [lv, set] = React.useState<Levels>(() => {
    try { const j = JSON.parse(localStorage.getItem(LEVELS_KEY) ?? ""); return { sfxDb: clampDb(j.sfxDb), musicDb: clampDb(j.musicDb) }; } catch { return LEVELS_DEFAULT; }
  });
  return [lv, (l: Levels) => { set(l); try { localStorage.setItem(LEVELS_KEY, JSON.stringify(l)); } catch { /* fine: just not remembered */ } }];
}

type Result = ReturnType<typeof checkPasted>;

/** Only the WAM's first reply carries the series JSON (cast and places). This browser remembers it, so a later "next" reply can be pasted alone. The story itself is not stored. */
const SERIES_KEY = "storyvid-series";
function withSeries(text: string): string {
  if (!text.trim()) return text;
  try {
    const own = allOf(text, "series")[0];
    if (own) { localStorage.setItem(SERIES_KEY, JSON.stringify(own)); return text; }
    if (/"schemaVersion"/.test(text)) return text; // it brings its own (even a broken one): never swap in an older cast silently
    const kept = localStorage.getItem(SERIES_KEY);
    return kept ? `${kept}\n${text}` : text;
  } catch { return text; } // no storage, or a strange paste: the checker says what is wrong
}
/** The pasted reply is kept in this browser, so a reload or crash does not lose it. Clear forgets it. */
const TEXT_KEY = "storyvid-text";
const readText = () => { try { return localStorage.getItem(TEXT_KEY) ?? ""; } catch { return ""; } };
const safeCheck = (text: string, ep?: number): Result => {
  try { return checkPasted(text, ep); }
  catch (e) { return { buildList: "", fixed: [], warnings: [], errors: [`Something unexpected broke while checking: ${(e as Error).message}`], series: undefined, episode: undefined }; }
};

const safeEvery = (text: string): ReturnType<typeof checkEvery> => {
  try { return checkEvery(text); }
  catch { return []; } // safeCheck then runs on the whole text and shows what broke
};

const DARK: Record<string, string> = { "#fff": "#241e1a", "#e6f7e1": "#1f3a24", "#ffe9e6": "#4a2420", "#fff4d6": "#4a3d1a", "#eef3ff": "#1f2a4a" };
const box = (bg: string, border: string): React.CSSProperties => ({ background: DARK[bg] ?? bg, border: `2px solid ${border}`, borderRadius: 14, padding: "12px 16px", margin: "14px 0" });
const pre: React.CSSProperties = { whiteSpace: "pre-wrap", margin: "8px 0", fontFamily: "ui-monospace, monospace", fontSize: 14, lineHeight: 1.45 };
const btn: React.CSSProperties = { font: "inherit", padding: "8px 14px", borderRadius: 10, border: "2px solid #6b5646", background: "#2b2420", color: "inherit", cursor: "pointer", marginRight: 8 };

const Copy: React.FC<{ text: string; label: string }> = ({ text, label }) => {
  const [done, setDone] = React.useState(false);
  const click = () => navigator.clipboard.writeText(text).then(
    () => { setDone(true); setTimeout(() => setDone(false), 1500); },
    () => alert("The browser would not let me copy. Select the text above with the mouse and press Ctrl+C."));
  return <button style={btn} onClick={click}>{done ? "Copied!" : label}</button>;
};

// Render + download (SPEC/03 G). The server (scripts/app.ts) runs the same renderer as `npm run render` in a temp folder; we poll its progress.
type JobInfo = { status: "running" | "done" | "failed"; progress: number; log: string[]; files: string[] };
// A final render takes minutes and its files are deleted by the next render, so they are saved to Downloads by themselves (can be switched off).
const AUTOSAVE_KEY = "storyvid-autosave";
const readAutosave = () => { try { return localStorage.getItem(AUTOSAVE_KEY) !== "off"; } catch { return true; } };
const saveFiles = (id: string, files: string[]) => files.forEach((f, i) => setTimeout(() => {
  const a = document.createElement("a"); a.href = `/api/file/${id}/${f}`; a.download = f; document.body.appendChild(a); a.click(); a.remove();
}, i * 700));
const saveText = (name: string, text: string) => {
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10_000);
};
/** A soft sound when a render ends (an existing effect, played low), so nobody has to sit and watch the bar. A browser that refuses is fine. */
const chime = () => { try { const a = new Audio("/api/sound/sfx/sparkle.wav"); a.volume = 0.6; void a.play().catch(() => {}); } catch { /* silent */ } };
const RenderPanel: React.FC<{ series: unknown; episode: unknown; hasNeeds: boolean; clips: Clip[]; lineCount: number; levels: Levels; postText: string }> = ({ series, episode, hasNeeds, clips, lineCount, levels, postText }) => {
  const [job, setJob] = React.useState<{ id: string } & JobInfo>();
  const [err, setErr] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [autosave, setAutosave] = React.useState(readAutosave);
  const final = React.useRef(false); // only the final video saves itself: small previews would fill Downloads
  const autosaveNow = React.useRef(autosave); autosaveNow.current = autosave;
  const sentPost = React.useRef(""); // the posting text of the episode that was sent to render (another may be picked meanwhile)
  const id = job?.id, status = job?.status;
  const began = React.useRef(0);
  const p = job?.progress ?? 0;
  const left = p >= 20 && began.current ? Math.ceil(((Date.now() - began.current) * (100 - p)) / p / 60000) : 0;
  React.useEffect(() => {
    if (!id || status !== "running") return;
    let stopped = false;
    const t = setInterval(async () => {
      try {
        const r = await fetch(`/api/job/${id}`);
        if (r.ok) {
          const info = await r.json() as JobInfo;
          if (stopped) return; // a slow earlier answer must not save or chime twice
          if (info.status !== "running") {
            stopped = true; chime();
            if (info.status === "done" && final.current && autosaveNow.current) {
              saveFiles(id, info.files);
              const video = info.files.find(f => f.endsWith(".mp4"));
              if (video && sentPost.current) saveText(video.replace(/(-final)?\.mp4$/, "-post.txt"), sentPost.current);
            }
          }
          setJob({ id, ...info });
        }
        else if (r.status === 404) { setJob(undefined); setErr("The render was lost (did you restart npm run app?). Start it again."); }
      } catch { /* the server may be busy: try again on the next tick */ }
    }, 1000);
    return () => clearInterval(t);
  }, [id, status]);
  const start = async (preview: boolean) => {
    setErr("");
    final.current = !preview;
    began.current = Date.now();
    sentPost.current = postText;
    try {
      // The recorded voice clips go to the local server first (one small request per line); the render then takes them by this id. The id is not a secret: the server only answers this computer.
      let clipsId: string | undefined;
      if (clips.length) {
        clipsId = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
        setSending(true);
        for (const c of clips) {
          const blob = await (await fetch(c.src)).blob();
          const u = await fetch(`/api/clips/${clipsId}/${c.id}`, { method: "PUT", headers: { "content-type": "audio/wav" }, body: blob });
          if (!u.ok) { setSending(false); setErr(`Could not send the voice clip for ${c.id}: ${((await u.json().catch(() => ({}))) as { error?: string }).error ?? u.status}`); return; }
        }
        setSending(false);
      }
      const r = await fetch("/api/render", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ series, episode, preview, levels, clips: clipsId }) });
      const j = await r.json() as { id?: string; error?: string };
      if (!r.ok || !j.id) { setErr(j.error ?? "The render could not start."); return; }
      setJob({ id: j.id, status: "running", progress: 0, log: [], files: [] });
    } catch (e) { setSending(false); setErr(`Could not reach the page's server: ${(e as Error).message}. Is npm run app still running?`); }
  };
  const running = status === "running" || sending;
  // A render takes minutes and the creator goes to another tab: the tab's title shows how far it is, then that it is done.
  React.useEffect(() => {
    document.title = status === "running" ? `${job?.progress ?? 0}% rendering · storyvid` : status === "done" ? "✓ video ready · storyvid" : status === "failed" ? "✗ render failed · storyvid" : "storyvid";
  }, [status, job?.progress]);
  const last = job?.log[job.log.length - 1] ?? "";
  return (
    <div style={{ ...box("#fff", "#6b5646"), width: 336, marginTop: 16 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>Make the video</div>
      <button style={{ ...btn, opacity: running ? 0.5 : 1 }} disabled={running} onClick={() => start(true)}>Small preview (fast)</button>
      <button style={{ ...btn, opacity: running ? 0.5 : 1 }} disabled={running} onClick={() => start(false)}>Final 1080p</button>
      <label style={{ display: "block", fontSize: 14, marginTop: 8 }}>
        <input type="checkbox" checked={autosave} onChange={e => { setAutosave(e.target.checked); try { localStorage.setItem(AUTOSAVE_KEY, e.target.checked ? "on" : "off"); } catch { /* just not remembered */ } }} /> Save the final video to Downloads by itself
      </label>
      {hasNeeds && <div style={{ color: "#b9a595", fontSize: 14, marginTop: 8 }}>The BUILD LIST has items: those show as placeholders or are left out. Look at the small preview before the final one.</div>}
      {clips.length > 0 && <div style={{ color: "#b9a595", fontSize: 14, marginTop: 8 }}>{sending ? "Sending your voice clips to the renderer..." : `Your recorded voice (${clips.length} of ${lineCount} lines) goes into the video, and the timing follows it.${clips.length < lineCount ? " Lines without a clip are silent." : ""}`}</div>}
      {err && <div style={{ color: "#ff9d8f", fontSize: 14, marginTop: 8 }}>{err}</div>}
      {job && (
        <div style={{ marginTop: 10, fontSize: 14 }}>
          {running && (
            <>
              <div style={{ height: 10, borderRadius: 5, background: "#3a2f28", overflow: "hidden" }}><div style={{ width: `${job.progress}%`, height: "100%", background: "#f4c542" }} /></div>
              <div style={{ color: "#b9a595", marginTop: 6 }}>{job.progress > 0 ? `${job.progress}%${left ? `, about ${left} min left` : ""}` : "Preparing (the first render downloads a browser: needs internet)"}</div>
            </>
          )}
          {status === "failed" && <div style={{ ...pre, color: "#ff9d8f" }}>The render failed. Copy this to Claude:{"\n"}{job.log.slice(-8).join("\n")}</div>}
          {status === "done" && (
            <div>Done. Download:
              {job.files.map(f => <div key={f}><a style={{ color: "#f4c542" }} href={`/api/file/${job.id}/${f}`} download>{f}</a></div>)}
              <div style={{ color: "#b9a595", marginTop: 6 }}>{final.current && autosave ? "Saved to your Downloads (if the browser asks to allow several downloads, say yes; a missing file can be clicked above)." : "These files live in a temp folder until the next render or until you stop npm run app. Save them now."}</div>
            </div>
          )}
          {running && last && <div style={{ color: "#8f7d6e", marginTop: 4, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{last}</div>}
        </div>
      )}
    </div>
  );
};

const App: React.FC = () => {
  const [text, setText] = React.useState(readText);
  React.useEffect(() => { try { localStorage.setItem(TEXT_KEY, text); } catch { /* just not kept */ } }, [text]);
  const [sel, setSel] = React.useState<number | undefined>();
  const [speed, setSpeed] = React.useState(1); // preview only: watch a whole story faster
  const [note, setNote] = React.useState("");
  const [clips, setClips] = React.useState<Clip[]>([]);
  // Every episode in the paste is checked; the one shown is the picked one, else the first with errors, else the first.
  const full = React.useMemo(() => withSeries(text), [text]);
  const all = React.useMemo(() => (full.trim() ? safeEvery(full) : []), [full]);
  const shown = all.find(x => x.num === sel) ?? all.find(x => x.errors.length > 0) ?? all[0];
  const res = React.useMemo(() => (full.trim() ? shown ?? safeCheck(full) : undefined), [full, shown]);
  const failing = all.filter(x => x.errors.length > 0).length;
  // Scripts: ONE build list and ONE set of notes for the whole season.
  const season = React.useMemo(() => {
    try { return buildEvery(full); }
    catch (e) { return { list: `Could not make the build list (tell Claude): ${(e as Error).message}`, undescribed: [] as string[], scripts: 0 }; }
  }, [full]);
  const notes = season.scripts ? notesEvery(all, season.undescribed) : "";
  const buildText = season.scripts ? season.list : res?.buildList ?? "";
  const post = React.useMemo(() => postKit(text, shown?.num), [text, shown?.num]);
  // TikTok has one caption field: the caption and the hashtags go in together.
  const postBoth = post.filter(p => p.label === "Caption" || p.label === "Hashtags").map(p => p.value).join("\n");
  // Errors, warnings and auto-fixes of everything pasted, always copyable.
  const reports = all.length ? all : res ? [{ ...res, num: undefined }] : [];
  const errorText = reportEvery(reports, "errors"), warningText = reportEvery(reports, "warnings"), reportText = reportEvery(reports, "all");
  const props = React.useMemo(() => (res?.series && res.episode ? { series: res.series, episode: res.episode, clips } : undefined), [res, clips]);
  const soundFiles = useSoundFiles();
  const [soundOn, setSoundOn] = React.useState(true);
  const [levels, setLevels] = useLevels();
  const playerProps = React.useMemo(() => (props ? { ...props, sound: soundFiles ? { on: soundOn, have: soundFiles, levels } : undefined } : undefined), [props, soundFiles, soundOn, levels]);
  const frames = props ? Math.max(1, Math.ceil(estimate(props.episode, clips.length ? Object.fromEntries(clips.map(c => [c.id, c.seconds])) : undefined).total * FPS)) : 0;
  const paste = async () => {
    try { setText(await navigator.clipboard.readText()); setNote(""); }
    catch { setNote("The browser would not let me read the clipboard. Click in the box and press Ctrl+V instead."); }
  };

  return (
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "flex-start", gap: 28, padding: 24, maxWidth: 1100, margin: "0 auto" }}>
      <div style={{ flex: "1 1 320px", minWidth: 0 }}>
        <h1 style={{ margin: "0 0 4px" }}>storyvid</h1>
        <div style={{ color: "#b9a595", marginBottom: 14 }}>Type your idea, then paste DeepSeek's reply. This browser keeps the reply until you press Clear.</div>
        <Prompts />
        <div style={{ fontWeight: 700 }}>2. DeepSeek's reply</div>
        <textarea value={text} onChange={e => { setText(e.target.value); setSel(undefined); }} rows={10} placeholder="Paste the reply here (Ctrl+V)"
          style={{ width: "100%", boxSizing: "border-box", font: "14px ui-monospace, monospace", padding: 10, borderRadius: 12, border: "2px solid #6b5646", background: "#241e1a", color: "inherit" }} />
        <div style={{ marginTop: 8 }}>
          <button style={btn} onClick={paste}>Paste from clipboard</button>
          <button style={btn} onClick={() => { setText(""); setNote(""); setSel(undefined); }}>Clear</button>
        </div>
        {all.length > 1 && (
          <div style={box("#fff", "#6b5646")}>
            <div style={{ marginBottom: 8 }}><b>{all.length} episodes found:</b> {failing ? `${failing} with problems.` : "all OK."} Click one to see it.</div>
            {all.map(x => (
              <button key={x.num} style={{ ...btn, marginBottom: 6, borderColor: x.errors.length ? "#e0786a" : "#7cc36a", background: x.num === shown?.num ? "#6b5646" : "#2b2420" }} onClick={() => setSel(x.num)}>
                EP{x.num} {x.errors.length ? `✗ ${x.errors.length}` : x.warnings.length ? `⚠ ${x.warnings.length}` : "✓"}
              </button>
            ))}
          </div>
        )}
        {note && <div style={box("#fff4d6", "#e0b84a")}>{note}</div>}

        {!res && <div style={box("#fff", "#e5d3c4")}>Waiting for a story.</div>}
        {res && res.errors.length === 0 && <div style={box("#e6f7e1", "#7cc36a")}>OK: no errors.</div>}
        {reportText && (
          <div style={box(errorText ? "#ffe9e6" : "#fff", errorText ? "#e0786a" : "#6b5646")}>
            <b>Errors, warnings and auto-fixes (all episodes)</b>
            <div style={{ ...pre, maxHeight: 260, overflow: "auto" }}>{reportText}</div>
            {errorText && <Copy text={errorText} label="Copy errors" />}
            {warningText && <Copy text={warningText} label="Copy warnings" />}
            <Copy text={reportText} label="Copy everything" />
          </div>
        )}
        {notes && (
          <div style={box("#fff4d6", "#e0b84a")}>
            <b>Notes for DeepSeek (one paste)</b>
            <div style={pre}>{notes}</div>
            <Copy text={notes} label="Copy notes for DeepSeek" />
            <div style={{ fontSize: 14, marginTop: 8 }}>Paste DeepSeek's new reply <b>under</b> the old one in the box above. Do not replace it: the newer copy of an episode wins.</div>
          </div>
        )}
        {post.length > 0 && (
          <div style={box("#fff", "#6b5646")}>
            <b>For posting</b>
            <div style={pre}>{post.map(p => `${p.label}: ${p.value}`).join("\n")}</div>
            {postBoth && <Copy text={postBoth} label="Copy caption + hashtags" />}
            {post.filter(p => p.label !== "Caption" && p.label !== "Hashtags").map(p => <Copy key={p.label} text={p.value} label={`Copy ${p.label.toLowerCase()}`} />)}
          </div>
        )}
        {props && <Voice key={props.episode.episode.number} pasted={text} lines={props.episode.voiceover.map(l => ({ id: l.id, speaker: l.speaker, text: l.text }))} clips={clips} onClips={setClips} />}
        {buildText && (
          <div style={box("#eef3ff", "#8aa4e0")}>
            <div style={pre}>{buildText}</div>
            <Copy text={buildText} label="Copy build list" />
          </div>
        )}
      </div>

      <div style={{ flex: "0 0 380px", maxWidth: "100%" }}>
        <div style={{ fontWeight: 700, marginBottom: 8 }}>Preview</div>
        {props ? (
          <>
            <Player key={`${frames}-${clips.length}`} component={Preview} inputProps={playerProps!} durationInFrames={frames} fps={FPS}
              compositionWidth={1080} compositionHeight={1920} controls loop playbackRate={speed} style={{ width: 360, height: 640, borderRadius: 12, overflow: "hidden" }}
              // every sound effect is its own <Html5Audio> mounted for 3 s; the player's default limit is small and a busy moment crashed the preview (creator 2026-12-23, at 17 s)
              numberOfSharedAudioTags={64} // 64: automatic sounds (voices, steps, birds) since 2026-12-24
              // never a bare warning sign: show what broke so it can be copied
              errorFallback={({ error }) => <div style={{ padding: 20, color: "#ff9d8f", background: "#2b2420", height: "100%", overflow: "auto", fontSize: 14 }}>The preview broke. Copy this to Claude:<div style={pre}>{error.message}</div></div>} />
            <div style={{ marginTop: 8, fontSize: 14 }}>
              Speed:{" "}
              {[0.5, 1, 2, 4].map(v => <button key={v} style={{ ...btn, padding: "4px 10px", marginRight: 6, background: v === speed ? "#6b5646" : "#2b2420" }} onClick={() => setSpeed(v)}>{v}x</button>)}
            </div>
            <label style={{ display: "block", marginTop: 8, fontSize: 14 }}>
              <input type="checkbox" checked={soundOn} onChange={e => setSoundOn(e.target.checked)} /> Sound in the preview{" "}
              <span style={{ color: "#b9a595" }}>{!soundFiles ? "(checking the sound files...)" : soundFiles.sfx.length + soundFiles.music.length === 0 ? "(no sound files yet: run npm run audio)" : "(click play on the bar; use its speaker button for volume)"}</span>
            </label>
            <div style={{ color: "#b9a595", marginTop: 6, fontSize: 14 }}>
              Music in this episode: {mixPlan(props.episode, undefined, clips, props.series.locations).music.map(m => `${m.track} ${Math.round(m.start)}-${Math.round(m.end)} s${soundFiles && !soundFiles.music.includes(m.track) ? " (FILE MISSING)" : ""}`).join(", ") || "none (the script asks for silence)"}
            </div>
            <div style={{ ...box("#fff", "#6b5646"), margin: "10px 0", fontSize: 14 }}>
              <div style={{ fontWeight: 700, marginBottom: 4 }}>Balance (use your ears)</div>
              {([["sfxDb", "Effects"], ["musicDb", "Music"]] as const).map(([k, label]) => (
                <label key={k} style={{ display: "flex", alignItems: "center", gap: 8, margin: "4px 0" }}>
                  <span style={{ width: 56 }}>{label}</span>
                  <input type="range" min={-12} max={12} step={1} value={levels[k]} onChange={e => setLevels({ ...levels, [k]: Number(e.target.value) })} style={{ flex: 1 }} />
                  <span style={{ width: 56, textAlign: "right" }}>{levels[k] > 0 ? "+" : ""}{levels[k]} dB</span>
                </label>
              ))}
              <button style={btn} onClick={() => setLevels(LEVELS_DEFAULT)}>Reset</button>
              <div style={{ color: "#b9a595", margin: "4px 0" }}>The preview cannot go past the file's own loudness: above about +3 (effects) or +4 (music) only the rendered video gets louder.</div>
              <span style={{ color: "#b9a595" }}>Tell Claude: effects {levels.sfxDb}, music {levels.musicDb}. The rendered video uses these too.</span>
            </div>
            <div style={{ color: "#b9a595", marginTop: 8, fontSize: 14 }}>{clips.length ? "Timing follows your recorded clips." : "Timing is estimated (no voiceover yet)."} Use the bar to scrub.</div>
            <RenderPanel series={props.series} episode={props.episode} hasNeeds={!!res?.buildList} clips={clips} lineCount={props.episode.voiceover.length} levels={levels} postText={post.map(p => `${p.label}: ${p.value}`).join("\n")} />
          </>
        ) : (
          <div style={{ width: 360, height: 640, borderRadius: 12, background: "#2b2420", display: "grid", placeItems: "center", color: "#b9a595", textAlign: "center", padding: 20, boxSizing: "border-box" }}>
            The preview appears here once the story has no problems.
          </div>
        )}
      </div>

      <div style={{ flex: "1 1 100%", minWidth: 0 }}>
        <Sounds />
        <Gallery />
      </div>
    </div>
  );
};

document.body.style.cssText = "margin:0;background:#171310;color:#f1e6dc;color-scheme:dark;font:16px system-ui,sans-serif";
createRoot(document.getElementById("root")!).render(<App />);
