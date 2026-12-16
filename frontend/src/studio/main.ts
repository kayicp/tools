import './studio.css';
import '@fontsource/fredoka/600.css';
import '@fontsource/fredoka/700.css';
import {
  Captions,
  Player,
  arrangeScript,
  auditSafeZones,
  decodeAudio,
  downloadBlob,
  exportCover,
  exportMp4,
  loadFonts,
  mixToBuffer,
  type Beat,
  type Channels,
  type OverlayMode,
  type SceneDef,
  type VoiceClip,
} from '../engine';
import { createWords, registerCustom } from '../library/create';
import { scenes } from '../library/scenes';
import { createScriptPanel } from './scriptPanel';
import { storeDelete, storeGet, storeSet } from './store';

const $ = <T extends HTMLElement>(id: string): T => document.getElementById(id) as T;

const app = document.getElementById('app');
if (!app) throw new Error('#app missing');
app.innerHTML = `
<aside id="panel">
  <h1>Motion Studio</h1>
  <label>Scene <select id="scene"></select></label>
  <label>Video name (used for the file names) <input id="vname" type="text" placeholder="my-video" /></label>
  <div class="row"><button id="play">Play</button><span id="time">0.00 / 0.00</span></div>
  <input id="seek" type="range" min="0" max="1" value="0" step="1" />
  <label>Overlay
    <select id="overlay">
      <option value="zones">Safe zones</option>
      <option value="mock">TikTok mock</option>
      <option value="off">Off</option>
    </select>
  </label>
  <label>Preview
    <select id="quality">
      <option value="0.5">Draft 540p (fast)</option>
      <option value="1">Full 1080p</option>
    </select>
  </label>
  <label>Music <input id="music" type="file" accept="audio/*" /></label>
  <div class="row"><span id="musicname" class="hint">No music.</span><button id="nomusic" class="small">remove</button></div>
  <label>Music volume <input id="musicvol" type="range" min="0" max="100" value="25" /></label>
  <label>Effects volume <input id="sfxvol" type="range" min="0" max="100" value="50" /></label>
  <hr />
  <details id="create">
    <summary>Create characters (paste text)</summary>
    <textarea id="createtext" rows="7" spellcheck="false" placeholder="CHARACTER pig-1 = pig body:#c98b6b size:small hat:red"></textarea>
    <button id="createapply" class="small">Apply</button>
    <pre id="createlog" class="hint">Nothing made yet. One line per character: CHARACTER id = species key:value ...</pre>
    <details id="createwords">
      <summary>Create words</summary>
      <button id="createwordscopy" class="small">Copy all</button>
      <pre id="createwordstext" class="hint"></pre>
    </details>
  </details>
  <hr />
  <button id="audit">Audit safe zones</button>
  <button id="cover">Save cover PNG (current frame)</button>
  <button id="export">Export MP4</button>
  <button id="cancelexport" class="small" disabled>Cancel export</button>
  <pre id="log">Ready.</pre>
  <p class="hint">Space play/pause. Left/Right: 1 frame. Shift: 1 second. O: overlay.<br />The overlay is never exported.</p>
</aside>
<main id="stage"></main>
<aside id="script"></aside>`;

const log = (msg: string): void => {
  $('log').textContent = msg;
};
const message = (e: unknown): string => (e instanceof Error ? e.message : String(e));

async function main(): Promise<void> {
  await loadFonts(['600 40px Fredoka', '700 40px Fredoka']);

  let scene = scenes.find((s) => s.id === location.hash.slice(1)) ?? scenes[0];
  const player = new Player(scene, 0.5);
  $('stage').appendChild(player.renderer.canvas);
  let music: Channels | null = null;
  let voice: VoiceClip[] = [];
  /** The script's directions for the current scene (from arrangeScript). */
  let beats: Beat[] = [];

  const sceneSel = $<HTMLSelectElement>('scene');
  const seek = $<HTMLInputElement>('seek');
  const fpsOf = (): number => player.def.fps ?? 30;

  for (const s of scenes) {
    const opt = document.createElement('option');
    opt.value = s.id;
    opt.textContent = s.title;
    sceneSel.appendChild(opt);
  }
  sceneSel.value = scene.id;

  player.onTick = (t: number): void => {
    seek.value = String(Math.round(t * fpsOf()));
    $('time').textContent = `${t.toFixed(2)} / ${player.def.duration.toFixed(2)}`;
  };

  const vname = $<HTMLInputElement>('vname');
  /** File name base: the typed video name, else the scene id. Letters, digits, - and _ only. */
  const fileBase = (): string => vname.value.trim().replace(/[^\p{L}\p{N}_-]+/gu, '-').replace(/^-+|-+$/g, '') || player.def.id;
  vname.addEventListener('input', () => storeSet('vname', vname.value).catch((e) => log(message(e))));

  const soundOptions = () => ({
    voice,
    music,
    musicGain: Number($<HTMLInputElement>('musicvol').value) / 100,
    sfxGain: Number($<HTMLInputElement>('sfxvol').value) / 100,
  });

  const panel = createScriptPanel($('script'), {
    changed: () => refresh(),
    seek: (t) => player.seek(t),
    playhead: () => player.time,
    error: log,
  });

  /** Make the characters in the Create box (and forget the ones whose line is gone). */
  const createText = $<HTMLTextAreaElement>('createtext');
  $('createwordstext').textContent = createWords(); // generated from the code, like "Direction words"
  /** One click puts the whole list on the clipboard, to paste into an outside chat. */
  const copyBtn = $<HTMLButtonElement>('createwordscopy');
  copyBtn.addEventListener('click', () => {
    const show = (label: string): void => {
      copyBtn.textContent = label;
      setTimeout(() => {
        copyBtn.textContent = 'Copy all';
      }, 2000);
    };
    navigator.clipboard.writeText(createWords()).then(
      () => show('Copied!'),
      (e: unknown) => {
        show('Could not copy');
        log(`Could not copy the Create words (${message(e)}). Open "Create words", select the text and copy it by hand.`);
      },
    );
  });
  const applyCreate = (): void => {
    const res = registerCustom(createText.value);
    const head = res.created.length > 0 ? `Made ${res.created.length}: ${res.created.join(' ')}` : 'Nothing made.';
    $('createlog').textContent = [head, ...res.warnings].join('\n');
  };

  /** Rebuild times, captions and the sound mix after any change. */
  function refresh(): void {
    const plan = arrangeScript(panel.lines(), scene.duration, panel.length());
    panel.showStarts(plan.starts);
    voice = panel.clips(plan.starts);
    // The video can be longer or shorter than the scene. Scenery keeps moving either way.
    player.def = { ...scene, duration: plan.duration };
    player.time = Math.min(player.time, plan.duration);
    player.top = plan.cues.length ? new Captions(plan.cues) : null;
    seek.max = String(Math.round(plan.duration * fpsOf()));
    // Directions first: they decide the scene's sound effects, which the mix below reads.
    beats = plan.beats;
    const notes = [...plan.warnings, ...(player.inst.setBeats?.(beats) ?? [])];
    player.inst.setVoice?.(voice);
    panel.setHelp(player.inst.directionHelp ?? 'This scene ignores directions. Pick "Bun and Rat" to use them.');
    try {
      player.setSound(mixToBuffer({ ...soundOptions(), duration: plan.duration, sfx: player.inst.sfx, ambience: player.inst.ambience, bgm: player.inst.bgm, jingles: player.inst.jingles }));
    } catch (e) {
      player.setSound(null);
      notes.push(`Sound failed: ${message(e)}`);
    }
    log(notes.join('\n') || `Ready. Video length ${plan.duration.toFixed(1)}s.`);
    player.draw();
  }

  const showMusic = (name: string | null): void => {
    $('musicname').textContent = name ?? 'No music.';
  };
  $<HTMLInputElement>('music').addEventListener('change', async (e) => {
    const file = (e.target as HTMLInputElement).files?.[0];
    if (!file) return;
    try {
      music = await decodeAudio(file);
      showMusic(file.name);
      refresh();
      await storeSet('music', file);
    } catch (err) {
      log(`Could not use that music file: ${message(err)}`);
    }
  });
  $('nomusic').addEventListener('click', () => {
    music = null;
    $<HTMLInputElement>('music').value = '';
    showMusic(null);
    refresh();
    storeDelete('music').catch((e) => log(message(e)));
  });
  $('createapply').addEventListener('click', () => {
    applyCreate();
    storeSet('create-v1', createText.value).catch((e) => log(`Could not save the Create text: ${message(e)}`));
    refresh();
  });
  $('musicvol').addEventListener('change', refresh);
  $('sfxvol').addEventListener('change', refresh);

  sceneSel.addEventListener('change', () => {
    const def = scenes.find((s) => s.id === sceneSel.value);
    if (!def) return;
    scene = def;
    location.hash = def.id;
    player.load(def);
    $('play').textContent = 'Play';
    refresh();
  });
  $('play').addEventListener('click', () => {
    player.toggle();
    $('play').textContent = player.playing ? 'Pause' : 'Play';
  });
  seek.addEventListener('input', () => player.seek(Number(seek.value) / fpsOf()));
  $<HTMLSelectElement>('overlay').addEventListener('change', (e) => {
    player.overlay = (e.target as HTMLSelectElement).value as OverlayMode;
    player.draw();
  });
  $<HTMLSelectElement>('quality').addEventListener('change', (e) => {
    player.renderer.setScale(Number((e.target as HTMLSelectElement).value));
    player.draw();
  });
  $('audit').addEventListener('click', () => {
    panel.flush();
    player.pause();
    $('play').textContent = 'Play';
    // Audit the scene as directed, so hops, jumps and falls are checked too.
    const directed: SceneDef = {
      ...player.def,
      build: () => {
        const inst = player.def.build();
        inst.setBeats?.(beats);
        return inst;
      },
    };
    const hits = auditSafeZones(directed);
    log(
      hits.length === 0
        ? 'No important item touches a TikTok UI zone (sampled every 0.2s).\nOnly items marked important are checked.'
        : hits
            .map((v) => `${v.label}: ${v.firstTime.toFixed(1)}s to ${v.lastTime.toFixed(1)}s`)
            .join('\n'),
    );
    player.draw();
  });

  $('cover').addEventListener('click', async () => {
    panel.flush();
    try {
      // No captions on the cover.
      downloadBlob(await exportCover(player.def, player.time, null, beats), `${fileBase()}-cover.png`);
    } catch (e) {
      log(`Cover failed: ${message(e)}`);
    }
  });

  $('export').addEventListener('click', async () => {
    panel.flush();
    const btn = $<HTMLButtonElement>('export');
    player.pause();
    $('play').textContent = 'Play';
    btn.disabled = true;
    const abort = new AbortController();
    const cancelBtn = $<HTMLButtonElement>('cancelexport');
    cancelBtn.disabled = false;
    cancelBtn.onclick = () => {
      abort.abort();
      cancelBtn.disabled = true;
      log('Cancelling...');
    };
    const started = performance.now();
    try {
      const res = await exportMp4(player.def, {
        audio: soundOptions(),
        top: player.top,
        beats,
        signal: abort.signal,
        onProgress: (p, m) => {
          if (abort.signal.aborted) return;
          const elapsed = (performance.now() - started) / 1000;
          // The ETA needs a few frames first, or the first guess is wild.
          const eta = p > 0.03 && p < 0.98 ? `  about ${Math.ceil(elapsed / p - elapsed)} s left` : '';
          log(`${Math.round(p * 100)}%  ${m}${eta}`);
        },
      });
      downloadBlob(res.blob, `${fileBase()}.mp4`);
      log([`Done. Video codec: ${res.codec}. Audio: ${res.hasAudio ? 'yes' : 'no'}.`, ...res.warnings].join('\n'));
    } catch (e) {
      log(e instanceof DOMException && e.name === 'AbortError' ? 'Export cancelled. No file was saved.' : `Export failed: ${message(e)}`);
    } finally {
      cancelBtn.disabled = true;
      btn.disabled = false;
      player.draw();
    }
  });

  addEventListener('keydown', (e) => {
    const tag = (e.target as HTMLElement).tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const step = e.shiftKey ? 1 : 1 / fpsOf();
    if (e.code === 'Space') {
      e.preventDefault();
      $('play').click();
    } else if (e.code === 'ArrowRight') player.seek(player.time + step);
    else if (e.code === 'ArrowLeft') player.seek(player.time - step);
    else if (e.key === 'o' || e.key === 'O') {
      const order: OverlayMode[] = ['zones', 'mock', 'off'];
      player.overlay = order[(order.indexOf(player.overlay) + 1) % order.length];
      $<HTMLSelectElement>('overlay').value = player.overlay;
      player.draw();
    }
  });

  try {
    const madeText = await storeGet<string>('create-v1');
    if (madeText) {
      createText.value = madeText;
      applyCreate(); // before the script is read, so a script that names a made character finds it
    }
  } catch (e) {
    log(`Could not restore your Create text: ${message(e)}`);
  }
  try {
    vname.value = (await storeGet<string>('vname')) ?? '';
  } catch (e) {
    log(`Could not restore the video name: ${message(e)}`);
  }
  try {
    await panel.restore();
    const saved = await storeGet<File>('music');
    if (saved) {
      music = await decodeAudio(saved);
      showMusic(saved.name);
    }
  } catch (e) {
    log(`Could not restore your last session: ${message(e)}`);
  }
  refresh();
}

void main();
