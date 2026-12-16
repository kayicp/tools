/** The script editor. The big text box IS the editor: one line = [time] caption // direction. Under it, one small row per line for timing and voice. */
import { decodeAudio, parseCaptions, parseTypedLine, type Channels, type ScriptLine, type VoiceClip } from '../engine';
import { storeDelete, storeGet, storeSet } from './store';

interface Row {
  id: string;
  text: string;
  at: number | null;
  dir: string;
  clip: { name: string; channels: Channels } | null;
}
interface Saved {
  length: number | null;
  rows: { id: string; text: string; at: number | null; clipName: string | null; dir?: string }[];
}

export interface ScriptPanel {
  lines(): ScriptLine[];
  /** Voice clips with their start times (as returned by arrangeScript). */
  clips(starts: (number | null)[]): VoiceClip[];
  /** Video length typed by the human, or null = automatic. */
  length(): number | null;
  /** Show each line's actual start time. */
  showStarts(starts: (number | null)[]): void;
  /** Text under the script: which direction words this scene understands. */
  setHelp(text: string): void;
  restore(): Promise<void>;
  /** Apply an edit typed in the last 350 ms now. Call before Audit, Export and Cover, or they use the old script. */
  flush(): void;
}

export interface ScriptHooks {
  changed(): void;
  seek(t: number): void;
  playhead(): number;
  error(msg: string): void;
}

/** A pasted block -> rows. Skips empty lines and ``` fence lines (copied from a chat code block). */
export const parseBlock = (text: string): { at: number | null; text: string; dir: string }[] =>
  text
    .split(/\r?\n/)
    .filter((l) => l.trim() && !/^\s*`{3,}/.test(l))
    .map(parseTypedLine);

const lineToText = (r: { at: number | null; text: string; dir: string }): string =>
  `${r.at !== null ? `[${r.at}] ` : ''}${r.text}${r.dir ? ` // ${r.dir}` : ''}`;

const seconds = (c: Channels): number => c[0].length / 48_000;
const newRow = (text = '', at: number | null = null, dir = ''): Row => ({ id: crypto.randomUUID(), text, at, dir, clip: null });

const el = <K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Partial<HTMLElementTagNameMap[K]> = {},
  children: Node[] = [],
): HTMLElementTagNameMap[K] => {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
};

const pickFiles = (accept: string, multiple: boolean, onFiles: (files: File[]) => void): void => {
  const input = el('input', { type: 'file', accept, multiple });
  input.onchange = () => onFiles([...(input.files ?? [])]);
  input.click();
};

export function createScriptPanel(host: HTMLElement, hooks: ScriptHooks): ScriptPanel {
  let rows: Row[] = [newRow()];
  /** Rows that a text edit cut off the end (kept so their voice clips come back if the lines come back). By row number. */
  const spare = new Map<number, Row>();
  let length: number | null = null;
  let starts: (number | null)[] = [];
  let timer = 0;

  const fail = (what: string) => (e: unknown): void => hooks.error(`${what}: ${e instanceof Error ? e.message : String(e)}`);

  const save = (): void => {
    const data: Saved = { length, rows: rows.map((r) => ({ id: r.id, text: r.text, at: r.at, dir: r.dir, clipName: r.clip?.name ?? null })) };
    storeSet('script', data).catch(fail('Could not save the script'));
  };
  const changed = (): void => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      timer = 0;
      syncText();
      save();
      hooks.changed();
    }, 350);
  };
  const flush = (): void => {
    if (!timer) return;
    clearTimeout(timer);
    timer = 0;
    save();
    hooks.changed();
  };

  const setClip = async (row: Row, file: File): Promise<void> => {
    const channels = await decodeAudio(file);
    row.clip = { name: file.name, channels };
    await storeSet(`clip:${row.id}`, file);
  };
  const dropClip = (row: Row): void => {
    row.clip = null;
    storeDelete(`clip:${row.id}`).catch(fail('Could not remove the clip'));
  };

  const list = el('div', { id: 'rows' });
  const lengthInput = el('input', { type: 'number', min: '1', step: '0.5', placeholder: 'auto', id: 'length' });
  lengthInput.oninput = () => {
    const v = Number(lengthInput.value);
    length = v >= 1 ? v : null;
    changed();
  };

  const scriptText = el('textarea', {
    id: 'scripttext',
    rows: 16,
    spellcheck: false,
    placeholder: 'Paste the whole script here.\nOne line per row:  caption // direction\nOptional start time first:  [3.5] caption // direction',
  });
  const syncText = (): void => {
    if (document.activeElement !== scriptText) scriptText.value = rows.map(lineToText).join('\n');
  };

  /** The text box -> rows. A line keeps its voice clip by line NUMBER. Cut-off clips wait in `spare`. */
  const readText = (): void => {
    const parsed = parseBlock(scriptText.value);
    const next = parsed.map((p, i) => {
      const old = rows[i] ?? spare.get(i);
      spare.delete(i);
      const row = newRow(p.text, p.at, p.dir);
      if (old) {
        row.id = old.id;
        row.clip = old.clip;
      }
      return row;
    });
    rows.slice(next.length).forEach((r, k) => {
      if (r.clip) spare.set(next.length + k, r);
    });
    rows = next.length ? next : [newRow()];
    renderList();
    changed();
  };
  scriptText.oninput = readText;
  scriptText.onblur = syncText;

  const rowView = (row: Row, i: number): HTMLElement => {
    const time = el('input', { type: 'number', min: '0', step: '0.1', className: 'at', title: 'Start time (seconds). Empty = automatic (grey number)', value: row.at === null ? '' : String(row.at) });
    time.oninput = () => {
      row.at = time.value === '' ? null : Math.max(0, Number(time.value));
      changed();
    };
    const voice = el('button', {
      className: 'small',
      textContent: row.clip ? `${row.clip.name} (${seconds(row.clip.channels).toFixed(1)}s)` : '+ voice',
      title: row.clip ? 'Replace this clip' : 'Choose a voice clip',
      onclick: () =>
        pickFiles('audio/*', false, ([f]) => {
          if (!f) return;
          setClip(row, f)
            .then(() => {
              renderList();
              changed();
            })
            .catch(fail(`Could not read ${f.name}`));
        }),
    });
    const tools = el('div', { className: 'tools' }, [voice]);
    if (row.clip) {
      tools.append(
        el('button', {
          className: 'small',
          textContent: 'no voice',
          onclick: () => {
            dropClip(row);
            renderList();
            changed();
          },
        }),
      );
    }
    tools.append(
      el('button', { className: 'small', textContent: 'go', title: 'Jump the preview to this line', onclick: () => hooks.seek((starts[i] ?? 0) + 0.3) }),
      el('button', {
        className: 'small',
        textContent: 'set now',
        title: 'Start this line at the current preview time',
        onclick: () => {
          row.at = Math.round(hooks.playhead() * 10) / 10;
          time.value = String(row.at);
          changed();
        },
      }),
    );
    return el('div', { className: 'line' }, [
      el('div', { className: 'main' }, [el('span', { className: 'num', textContent: String(i + 1) }), time, el('span', { className: 'cap', textContent: row.text || '(empty)', title: row.text })]),
      tools,
    ]);
  };

  const showStarts = (next: (number | null)[]): void => {
    starts = next;
    list.querySelectorAll<HTMLInputElement>('.at').forEach((input, i) => {
      const s = starts[i];
      input.placeholder = s === null || s === undefined ? 'auto' : s.toFixed(1);
    });
  };

  function renderList(): void {
    list.replaceChildren(...rows.map(rowView));
    showStarts(starts);
  }
  function render(): void {
    renderList();
    lengthInput.value = length === null ? '' : String(length);
    syncText();
  }

  /** Clips fill lines without voice, in file-name order (1, 2, 10). */
  const addClips = async (files: File[]): Promise<void> => {
    files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    let i = 0;
    let left = 0;
    for (const file of files) {
      while (i < rows.length && rows[i].clip) i++;
      const row = rows[i];
      if (!row) {
        left++;
        continue;
      }
      try {
        await setClip(row, file);
      } catch (e) {
        fail(`Could not read ${file.name}`)(e);
      }
    }
    if (left) hooks.error(`${left} voice clip(s) had no line to go with. Add the lines to the script first.`);
    renderList();
    changed();
  };

  const importFile = async (file: File): Promise<void> => {
    const source = await file.text();
    const parsed = /\.(srt|json)$/i.test(file.name)
      ? parseCaptions(file.name, source, 0).cues.map((c) => ({ at: c.start, text: c.text, dir: '' }))
      : parseBlock(source);
    scriptText.value = [scriptText.value.trim(), ...parsed.map(lineToText)].filter(Boolean).join('\n');
    readText();
  };

  /** Paste on the empty page (not inside any box): the lines go to the end of the script. */
  document.addEventListener('paste', (e) => {
    const t = e.target as HTMLElement;
    if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement || t instanceof HTMLSelectElement) return;
    const pasted = e.clipboardData?.getData('text') ?? '';
    if (!pasted.trim()) return;
    e.preventDefault();
    scriptText.value = [scriptText.value.trim(), pasted.trim()].filter(Boolean).join('\n');
    readText();
    syncText();
  });

  const helpText = el('pre', { className: 'hint', textContent: '' });
  /** One click puts the label line and the whole list on the clipboard, to paste into an outside chat (the story prompts read the label). */
  const helpCopy = el('button', { className: 'small', textContent: 'Copy all' });
  helpCopy.onclick = () => {
    const show = (label: string): void => {
      helpCopy.textContent = label;
      setTimeout(() => {
        helpCopy.textContent = 'Copy all';
      }, 2000);
    };
    navigator.clipboard.writeText(`DIRECTION WORDS:\n${helpText.textContent ?? ''}`).then(
      () => show('Copied!'),
      (e: unknown) => {
        show('Could not copy');
        hooks.error(`Could not copy the Direction words (${e instanceof Error ? e.message : String(e)}). Open "Direction words", select the text and copy it by hand.`);
      },
    );
  };
  const helpBox = el('details', {}, [el('summary', { textContent: 'Direction words' }), helpCopy, helpText]);

  host.append(
    el('h2', { textContent: 'Script' }),
    el('p', { className: 'hint', textContent: 'Paste the script below (one line = caption // what happens). Rows under it are for start time and voice.' }),
    scriptText,
    el('div', { className: 'tools' }, [
      el('button', {
        className: 'small',
        textContent: 'Copy script',
        onclick: () => {
          navigator.clipboard.writeText(rows.map(lineToText).join('\n')).catch(fail('Could not copy'));
        },
      }),
      el('button', { className: 'small', textContent: 'Add voice clips', title: 'Pick many clips: they fill the lines in file-name order', onclick: () => pickFiles('audio/*', true, (f) => void addClips(f)) }),
      el('button', {
        className: 'small',
        textContent: 'Import text/srt',
        onclick: () =>
          pickFiles('.txt,.srt,.json', false, ([f]) => {
            if (f) importFile(f).catch(fail('Could not import'));
          }),
      }),
      el('button', {
        className: 'small',
        textContent: 'Clear all',
        onclick: () => {
          if (!confirm('Delete every line and voice clip?')) return;
          rows.forEach(dropClip);
          spare.forEach(dropClip);
          spare.clear();
          rows = [newRow()];
          length = null;
          render();
          changed();
        },
      }),
    ]),
    list,
    el('label', { textContent: 'Video length in seconds (empty = automatic)' }, [lengthInput]),
    helpBox,
  );
  render();

  return {
    lines: () => rows.map((r) => ({ text: r.text, at: r.at, dir: r.dir, clipSeconds: r.clip ? seconds(r.clip.channels) : null })),
    clips: (s) => rows.flatMap((r, i) => (r.clip && s[i] !== null ? [{ at: s[i] as number, channels: r.clip.channels }] : [])),
    length: () => length,
    showStarts,
    flush,
    setHelp(text) {
      helpText.textContent = text;
    },
    async restore() {
      const saved = await storeGet<Saved>('script');
      if (!saved || saved.rows.length === 0) return;
      length = saved.length;
      rows = await Promise.all(
        saved.rows.map(async (r): Promise<Row> => {
          const row: Row = { id: r.id, text: r.text, at: r.at, dir: r.dir ?? '', clip: null };
          if (r.clipName) {
            try {
              const blob = await storeGet<Blob>(`clip:${r.id}`);
              if (blob) row.clip = { name: r.clipName, channels: await decodeAudio(blob) };
            } catch (e) {
              fail(`Could not restore ${r.clipName}`)(e);
            }
          }
          return row;
        }),
      );
      render();
    },
  };
}
