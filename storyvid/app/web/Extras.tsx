// Prompts + art gallery for the page (SPEC/03 G). Browser code. Nothing here is saved anywhere.
import * as React from "react";
import { Backdrop, Emote, Item, IMPLEMENTED_BACKDROPS, IMPLEMENTED_EMOTES, IMPLEMENTED_ITEMS, IMPLEMENTED_SPECIES } from "../../assets/src";
import { AREAS } from "../../assets/src/backdrops/spots";
import { ContactSheet, sheetSize } from "../src/ContactSheet";
import { seasonReport } from "../src/season";

const frame: React.CSSProperties = { background: "#2b2420", border: "2px solid #6b5646", borderRadius: 14, padding: "12px 16px", margin: "14px 0" };
const btn: React.CSSProperties = { font: "inherit", padding: "6px 12px", borderRadius: 10, border: "2px solid #6b5646", background: "#241e1a", color: "inherit", cursor: "pointer", marginRight: 8 };
const dim = "#b9a595";

const CopyBtn: React.FC<{ text: string }> = ({ text }) => {
  const [done, setDone] = React.useState(false);
  const click = () => navigator.clipboard.writeText(text).then(
    () => { setDone(true); setTimeout(() => setDone(false), 1500); },
    () => alert("The browser would not let me copy."));
  return <button style={btn} onClick={click}>{done ? "Copied!" : "Copy"}</button>;
};

// ---- season check: everything the WHOLE season needs (from the p07 chat), before any episode exists, + the new-thing budget (src/budget.ts) ----
type Report = ReturnType<typeof seasonReport>;
export const Season: React.FC = () => {
  const [text, setText] = React.useState("");
  const [note, setNote] = React.useState("");
  const [saved, setSaved] = React.useState<{ ok: boolean; text: string }>();
  const rep = React.useMemo((): Report | undefined => {
    if (!text.trim()) return undefined;
    try { return seasonReport(text); }
    catch (e) { return { text: `Something unexpected broke while checking: ${(e as Error).message}`, fix: "", needsBuilding: false, over: false, problems: [], handoff: "", artBrief: undefined, palette: undefined, needKeys: [], series: undefined, hasBrief: false }; }
  }, [text]);
  const paste = async () => {
    try { setText(await navigator.clipboard.readText()); setNote(""); setSaved(undefined); }
    catch { setNote("The browser would not let me read the clipboard. Click in the box and press Ctrl+V instead."); }
  };
  const save = async () => {
    setSaved(undefined);
    try {
      const r = await fetch("/api/season/save", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
      const j = await r.json() as { error?: string; dir?: string; files?: string[]; warnings?: string[] };
      if (j.error) setSaved({ ok: false, text: `Not saved: ${j.error}` });
      else setSaved({ ok: true, text: `Saved in ${j.dir} (${j.files?.join(", ")}). Claude reads it next session and keeps every change compatible with this story.${(j.warnings ?? []).map(w => `\nWarning: ${w}`).join("")}` });
    } catch (e) { setSaved({ ok: false, text: `Could not reach the page's server: ${(e as Error).message}` }); }
  };
  return (
    <div style={frame}>
      <b>Season check</b>
      <div style={{ color: dim, fontSize: 14, margin: "4px 0 8px" }}>Paste the whole reply of your p07 chat (plus any later replies, such as a "resume" one). You get the BUILD LIST for the whole season before any episode exists, a check that the new things are inside the budget, and ONE block to paste to Claude. Episode JSONs in the text are counted too.</div>
      <textarea value={text} onChange={e => { setText(e.target.value); setSaved(undefined); }} rows={5} placeholder="Paste the p07 reply here (Ctrl+V)"
        style={{ width: "100%", boxSizing: "border-box", font: "14px ui-monospace, monospace", padding: 10, borderRadius: 12, border: "2px solid #6b5646", background: "#241e1a", color: "inherit" }} />
      <div style={{ marginTop: 8 }}>
        <button style={btn} onClick={paste}>Paste from clipboard</button>
        <button style={btn} onClick={() => { setText(""); setNote(""); setSaved(undefined); }}>Clear</button>
      </div>
      {note && <div style={{ color: "#e0b84a", fontSize: 14, marginTop: 8 }}>{note}</div>}
      {rep && (
        <div style={{ marginTop: 10 }}>
          <div style={{ whiteSpace: "pre-wrap", fontFamily: "ui-monospace, monospace", fontSize: 14, lineHeight: 1.45 }}>{rep.text}</div>
          <div style={{ marginTop: 8 }}>Copy the report: <CopyBtn text={rep.text} /></div>
          {rep.fix && (
            <div style={{ marginTop: 10, borderTop: "1px solid #6b5646", paddingTop: 8 }}>
              <div style={{ whiteSpace: "pre-wrap", fontFamily: "ui-monospace, monospace", fontSize: 14, lineHeight: 1.45, color: "#f4c542" }}>{rep.fix}</div>
              <div style={{ marginTop: 8 }}>Copy this: <CopyBtn text={rep.fix} /></div>
            </div>
          )}
          {rep.handoff && (
            <div style={{ marginTop: 10, borderTop: "1px solid #6b5646", paddingTop: 8 }}>
              <b>For Claude</b>
              <div style={{ color: dim, fontSize: 14, margin: "4px 0 8px" }}>
                One block with everything I need: the BUILD LIST, the budget, the wishes, the ART BRIEF and the PALETTE (the names the written story uses, which I never rename). Paste it as your first message in a new chat with me.
              </div>
              {rep.needsBuilding && !rep.hasBrief && <div style={{ color: "#e0b84a", fontSize: 14, marginBottom: 8 }}>There is no ART BRIEF in the text you pasted, but there are things to build. Ask the p07 chat for it, add it to the pasted text, then copy again.</div>}
              <CopyBtn text={rep.handoff} /> Copy for Claude
              <button style={{ ...btn, marginLeft: 14 }} onClick={save} disabled={!rep.palette}>Save season for Claude</button>
              <div style={{ color: dim, fontSize: 14, marginTop: 6 }}>Saving keeps the names, the places and the ART BRIEF (not the scripts) in the project's season folder, so I can change things later without breaking your story.</div>
              {saved && <div style={{ whiteSpace: "pre-wrap", fontSize: 14, marginTop: 6, color: saved.ok ? "#9be39b" : "#ff9d8f" }}>{saved.text}</div>}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ---- the WAM prompts (prompts/src filled with the live menus and spots: the server runs scripts/build-prompts.ts) ----
// Where story-lean.md (what the creator pastes; story.md is the full command reference) leaves room for the idea. split/join, so a "$" in the idea stays as typed.
const IDEA_SLOT = "[PASTE YOUR STORY IDEA HERE]";
export const Prompts: React.FC = () => {
  const [files, setFiles] = React.useState<{ name: string; text: string }[]>();
  const [err, setErr] = React.useState("");
  const [idea, setIdea] = React.useState("");
  const load = async () => {
    setErr("");
    try {
      const r = await fetch("/api/prompts");
      const j = await r.json() as { files?: { name: string; text: string }[]; error?: string };
      if (j.files) setFiles(j.files);
      if (j.error) setErr(j.error);
    } catch (e) { setErr(`Could not reach the page's server: ${(e as Error).message}`); }
  };
  React.useEffect(() => { void load(); }, []); // ready before the first click
  const story = files?.find(f => f.name === "story-lean.md" && f.text.includes(IDEA_SLOT));
  return (
    <div style={frame}>
      <b>1. Your story idea</b>
      <div style={{ color: dim, fontSize: 14, margin: "4px 0 8px" }}>Type it here (any wording, any language), copy, and paste into a new DeepSeek chat. The idea is not saved.</div>
      <textarea value={idea} onChange={e => setIdea(e.target.value)} rows={3} placeholder="My story idea"
        style={{ width: "100%", boxSizing: "border-box", font: "14px ui-monospace, monospace", padding: 10, borderRadius: 12, border: "2px solid #6b5646", background: "#241e1a", color: "inherit", marginBottom: 8 }} />
      {story && idea.trim()
        ? <><CopyBtn text={story.text.split(IDEA_SLOT).join(idea.trim())} /> the whole prompt with your idea in it</>
        : <span style={{ color: dim, fontSize: 14 }}>{files ? "The Copy button appears when you have typed an idea." : "Loading the prompt..."}</span>}
      {err && <div style={{ color: "#ff9d8f", whiteSpace: "pre-wrap", fontSize: 14, marginTop: 8 }}>{err}</div>}
      <div style={{ marginTop: 8 }}><button style={btn} onClick={load}>Rebuild prompt</button></div>
    </div>
  );
};

// ---- sounds: listen to every sound effect and music loop that exists (the server lists assets/audio and streams the files) ----
export const Sounds: React.FC = () => {
  const [list, setList] = React.useState<{ sfx: string[]; music: string[] }>();
  const [err, setErr] = React.useState("");
  const load = async () => {
    setErr("");
    try { setList(await (await fetch("/api/sound")).json()); }
    catch (e) { setErr(`Could not reach the page's server: ${(e as Error).message}`); }
  };
  const row = (kind: "sfx" | "music", n: string) => (
    <div key={kind + n} style={{ display: "flex", alignItems: "center", gap: 10, margin: "4px 0" }}>
      <span style={{ width: 190, fontFamily: "ui-monospace, monospace", fontSize: 14 }}>{n}</span>
      <audio controls preload="none" src={`/api/sound/${kind}/${n}.wav`} style={{ height: 32 }} />
    </div>);
  return (
    <div style={frame}>
      <b>Sounds</b>
      <div style={{ color: dim, fontSize: 14, margin: "4px 0 8px" }}>Listen to the sound effects and the music loops that exist. If the list is empty or short, restart the app: it rebuilds the sounds when they are out of date. Music plays under the voice at 7 to 20 percent of full volume, so judge it quietly.</div>
      <button style={btn} onClick={load}>{list ? "Reload list" : "Load sounds"}</button>
      {err && <div style={{ color: "#ff9d8f", fontSize: 14, marginTop: 8 }}>{err}</div>}
      {list && (
        <div>
          <div style={{ margin: "12px 0 4px" }}>Music ({list.music.length})</div>
          {list.music.map(n => row("music", n))}
          <div style={{ margin: "12px 0 4px" }}>Sound effects ({list.sfx.length})</div>
          {list.sfx.map(n => row("sfx", n))}
        </div>
      )}
    </div>
  );
};

// ---- art gallery: backdrops (with their spots marked), items, emotes, the character sheet ----
const TIMES = ["day", "sunset", "night", "rainy"] as const;
const TILE_W = 180, SCALE = TILE_W / 1080; // a 1080x1920 screen drawn at 180x320

const Tile: React.FC<{ name: string; time: (typeof TIMES)[number]; camX: number; f: number }> = ({ name, time, camX, f }) => {
  const area = AREAS[name];
  const spots = (area?.spots ?? []).filter(s => s.x >= camX && s.x < camX + 1080);
  return (
    <div style={{ position: "relative", width: TILE_W, height: 320, borderRadius: 8, overflow: "hidden", flex: "none" }}>
      <Backdrop name={name} timeOfDay={time} frame={f} camX={camX} />
      {spots.map(s => (
        <div key={s.name} style={{ position: "absolute", left: (s.x - camX) * SCALE, top: (area?.groundY ?? 1250) * SCALE, transform: "translateX(-50%)", textAlign: "center", pointerEvents: "none" }}>
          <div style={{ width: 2, height: 16, background: s.kind === "door" ? "#ff4d6d" : s.kind === "window" ? "#4dabff" : "#ffd23f", margin: "0 auto" }} />
          <div style={{ fontSize: 9, lineHeight: "10px", color: "#fff", background: "rgba(0,0,0,.65)", padding: "1px 3px", borderRadius: 3, whiteSpace: "nowrap" }}>{s.name}</div>
        </div>
      ))}
    </div>
  );
};

export const Gallery: React.FC = () => {
  const [open, setOpen] = React.useState(false);
  const [time, setTime] = React.useState<(typeof TIMES)[number]>("day");
  const [species, setSpecies] = React.useState(IMPLEMENTED_SPECIES[0]);
  const k = 0.3, sz = sheetSize();
  return (
    <div style={frame}>
      <b>Art gallery</b>
      <div style={{ color: dim, fontSize: 14, margin: "4px 0 8px" }}>Everything that is drawn so far. Coloured ticks on the backdrops are the named spots: yellow = stand there, red = door, blue = window.</div>
      <button style={btn} onClick={() => setOpen(!open)}>{open ? "Hide" : "Show"}</button>
      {open && (
        <div>
          <div style={{ margin: "12px 0 6px" }}>Backdrops, time of day:{" "}
            {TIMES.map(t => <button key={t} style={{ ...btn, background: t === time ? "#6b5646" : "#241e1a" }} onClick={() => setTime(t)}>{t}</button>)}</div>
          {IMPLEMENTED_BACKDROPS.map(name => {
            const w = AREAS[name]?.width ?? 1080;
            return (
              <div key={name} style={{ margin: "10px 0" }}>
                <div style={{ fontFamily: "ui-monospace, monospace", fontSize: 14, marginBottom: 4 }}>{name} ({w} px wide)</div>
                <div style={{ display: "flex", gap: 6, overflowX: "auto" }}>
                  {Array.from({ length: Math.ceil(w / 1080) }, (_, i) => <Tile key={i} name={name} time={time} camX={Math.min(i * 1080, Math.max(0, w - 1080))} f={30} />)}
                </div>
              </div>
            );
          })}
          <div style={{ margin: "14px 0 6px" }}>Items</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {IMPLEMENTED_ITEMS.map(n => (
              <div key={n} style={{ width: 90, textAlign: "center", fontSize: 12 }}>
                <div style={{ width: 90, height: 90, background: "#f1e6dc", borderRadius: 10 }}><Item name={n} size={90} /></div>{n}
              </div>
            ))}
          </div>
          <div style={{ margin: "14px 0 6px" }}>Emotes (shown at the middle of their animation)</div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
            {IMPLEMENTED_EMOTES.map(n => (
              <div key={n} style={{ width: 90, textAlign: "center", fontSize: 12 }}>
                <div style={{ width: 90, height: 90, background: "#f1e6dc", borderRadius: 10 }}><Emote name={n} p={0.5} size={90} /></div>{n}
              </div>
            ))}
          </div>
          <div style={{ margin: "14px 0 6px" }}>Characters:{" "}
            {IMPLEMENTED_SPECIES.map(s => <button key={s} style={{ ...btn, background: s === species ? "#6b5646" : "#241e1a" }} onClick={() => setSpecies(s)}>{s}</button>)}</div>
          <div style={{ width: sz.width * k, height: sz.height * k, overflow: "hidden", borderRadius: 8 }}>
            <div style={{ position: "relative", width: sz.width, height: sz.height, transform: `scale(${k})`, transformOrigin: "0 0" }}>
              <ContactSheet species={species} all={IMPLEMENTED_SPECIES} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
