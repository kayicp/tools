/** The script editor: one row per line = caption text + optional voice clip + optional start time. */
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
  let length: number | null = null;
  let starts: (number | null)[] = [];
  let timer = 0;

  const fail = (what: string) => (e: unknown): void => hooks.error(`${what}: ${e instanceof Error ? e.message : String(e)}`);

  const save = (): void => {
    const data: Saved = { length, rows: rows.map((r) => ({ id: r.id, text: r.text, at: r.at, dir: r.dir, clipName: r.clip?.name ?? null })) };
    storeSet('script', data).catch(fail('Could not save the script'));
  };
  /** Save and rebuild shortly after the last keystroke. */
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

  const list = el('div', { id: 'rows' });
  const lengthInput = el('input', { type: 'number', min: '1', step: '0.5', placeholder: 'auto', id: 'length' });
  lengthInput.oninput = () => {
    const v = Number(lengthInput.value);
    length = v >= 1 ? v : null;
    changed();
  };

  const focusRow = (i: number): void => list.querySelectorAll<HTMLInputElement>('.text')[i]?.focus();

  const setClip = async (row: Row, file: File): Promise<void> => {
    const channels = await decodeAudio(file);
    row.clip = { name: file.name, channels };
    await storeSet(`clip:${row.id}`, file);
  };
  const dropClip = (row: Row): void => {
    row.clip = null;
    storeDelete(`clip:${row.id}`).catch(fail('Could not remove the clip'));
  };

  /** Clips fill lines without voice, in file-name order (1, 2, 10). Extra clips add lines. */
  const addClips = async (files: File[]): Promise<void> => {
    files.sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));
    let i = 0;
    for (const file of files) {
      while (i < rows.length && rows[i].clip) i++;
      const row = rows[i] ?? newRow();
      try {
        await setClip(row, file);
      } catch (e) {
        fail(`Could not read ${file.name}`)(e);
        continue;
      }
      if (i >= rows.length) rows.push(row);
    }
    render();
    changed();
  };

  /** Replace an empty row, or insert after it, with several lines. */
  const insertLines = (i: number, parsed: { at: number | null; text: string; dir: string }[]): void => {
    const empty = rows[i] && !rows[i].text && !rows[i].dir && !rows[i].clip && rows[i].at === null;
    const fresh = parsed.map((p) => newRow(p.text, p.at, p.dir));
    rows.splice(empty ? i : i + 1, empty ? 1 : 0, ...fresh);
    render();
    changed();
  };

  const importFile = async (file: File): Promise<void> => {
    const source = await file.text();
    const parsed = /\.(srt|json)$/i.test(file.name)
      ? parseCaptions(file.name, source, 0).cues.map((c) => ({ at: c.start, text: c.text, dir: '' }))
      : source.split(/\r?\n/).filter((l) => l.trim()).map(parseTypedLine);
    insertLines(rows.length - 1, parsed);
  };

  const rowView = (row: Row, i: number): HTMLElement => {
    const time = el('input', { type: 'number', min: '0', step: '0.1', className: 'at', title: 'Start time (seconds). Empty = automatic', value: row.at === null ? '' : String(row.at) });
    time.oninput = () => {
      row.at = time.value === '' ? null : Math.max(0, Number(time.value));
      changed();
    };
    const text = el('input', { type: 'text', className: 'text', placeholder: 'Caption text', value: row.text });
    text.oninput = () => {
      row.text = text.value;
      changed();
    };
    const dir = el('textarea', {
      rows: 1,
      className: 'dir',
      placeholder: 'Direction: bun happy talk hop',
      title: 'Who does what on this line. See "Direction words" below the script.',
      value: row.dir,
    });
    const grow = (): void => {
      dir.style.height = 'auto';
      dir.style.height = `${dir.scrollHeight}px`;
    };
    dir.oninput = () => {
      row.dir = dir.value.replace(/\s*\n\s*/g, ' ');
      grow();
      changed();
    };
    dir.onkeydown = (e) => {
      if (e.key === 'Enter') e.preventDefault(); // a direction is one line; paste handles many lines
    };
    queueMicrotask(grow);
    text.onkeydown = (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      rows.splice(i + 1, 0, newRow());
      render();
      focusRow(i + 1);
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
              render();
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
            render();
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
      el('button', {
        className: 'small',
        textContent: 'delete',
        onclick: () => {
          dropClip(row);
          rows.splice(i, 1);
          if (rows.length === 0) rows.push(newRow());
          render();
          changed();
        },
      }),
    );
    return el('div', { className: 'line' }, [el('div', { className: 'main' }, [time, text]), dir, tools]);
  };

  const showStarts = (next: (number | null)[]): void => {
    starts = next;
    list.querySelectorAll<HTMLInputElement>('.at').forEach((input, i) => {
      const s = starts[i];
      input.placeholder = s === null || s === undefined ? 'auto' : s.toFixed(1);
    });
  };

  function render(): void {
    list.replaceChildren(...rows.map(rowView));
    lengthInput.value = length === null ? '' : String(length);
    showStarts(starts);
    syncText();
  }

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

  /** Paste many lines anywhere in the script area (caption, direction or time box) or on the empty page: they become rows. */
  const onPaste = (e: ClipboardEvent): void => {
    const target = e.target as HTMLElement;
    const inPanel = host.contains(target);
    const plainPage = !(target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLSelectElement);
    if (target.id === 'scripttext' || (!inPanel && !plainPage)) return;
    const parsed = parseBlock(e.clipboardData?.getData('text') ?? '');
    if (parsed.length < 2) return;
    e.preventDefault();
    const rowEl = target.closest?.('.line');
    const at = rowEl ? [...list.children].indexOf(rowEl) : rows.length - 1;
    insertLines(at < 0 ? rows.length - 1 : at, parsed);
  };
  document.addEventListener('paste', onPaste);

  const scriptText = el('textarea', { id: 'scripttext', rows: 8, spellcheck: false, placeholder: 'Paste the whole script here, then press "Replace script". One line per row: [time] caption // direction' });
  const syncText = (): void => {
    if (document.activeElement !== scriptText) scriptText.value = rows.map(lineToText).join('\n');
  };
  const textBox = el('details', {}, [
    el('summary', { textContent: 'Script as text (paste a whole script / copy it out)' }),
    scriptText,
    el('div', { className: 'tools' }, [
      el('button', {
        className: 'small',
        textContent: 'Replace script',
        title: 'Rows are rebuilt from this text. Voice clips stay with the same row NUMBER.',
        onclick: () => {
          const parsed = parseBlock(scriptText.value);
          if (parsed.length === 0) return;
          const next = parsed.map((p, i) => {
            const old = rows[i];
            const row = newRow(p.text, p.at, p.dir);
            if (old) {
              row.id = old.id;
              row.clip = old.clip;
            }
            return row;
          });
          rows.slice(next.length).forEach(dropClip);
          rows = next;
          render();
          scriptText.blur();
          syncText();
          changed();
        },
      }),
      el('button', {
        className: 'small',
        textContent: 'Copy script',
        onclick: () => {
          navigator.clipboard.writeText(rows.map(lineToText).join('\n')).catch(fail('Could not copy'));
        },
      }),
    ]),
  ]);

  host.append(
    el('h2', { textContent: 'Script' }),
    el('p', { className: 'hint', textContent: 'One row per line. Enter = new row. Paste many lines at once anywhere here (or on the empty page). Left box = start time; leave empty for automatic (grey number).' }),
    list,
    textBox,
    el('div', { className: 'tools' }, [
      el('button', {
        textContent: 'Add line',
        onclick: () => {
          rows.push(newRow());
          render();
          focusRow(rows.length - 1);
          changed();
        },
      }),
      el('button', { textContent: 'Add voice clips', onclick: () => pickFiles('audio/*', true, (f) => void addClips(f)) }),
      el('button', {
        textContent: 'Import text/srt',
        onclick: () =>
          pickFiles('.txt,.srt,.json', false, ([f]) => {
            if (f) importFile(f).catch(fail('Could not import'));
          }),
      }),
      el('button', {
        textContent: 'Clear all',
        onclick: () => {
          if (!confirm('Delete every line and voice clip?')) return;
          rows.forEach(dropClip);
          rows = [newRow()];
          length = null;
          render();
          changed();
        },
      }),
    ]),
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
