// The page preview WITH sound: the episode, plus the same sound plan the final mix uses (src/mix.ts), played by the browser through Remotion's <Html5Audio>.
// Seeking, pausing and the volume knob of the player work for the sound too. The final video is also loudness-matched and ducked under a voice; the preview is close, not identical.
import * as React from "react";
import { Html5Audio, Sequence } from "remotion";
import { Episode } from "../src/Episode";
import type { Props } from "../src/Episode";
import { FPS } from "../src/timing";
import { mixPlan, MUSIC_GAIN_ALONE, SFX_GAIN, LEVELS_DEFAULT, dbToGain } from "../src/mix";
import type { Levels } from "../src/mix";

/** Browsers cap an <audio> volume at 1.0 and the loudest music level is +1.5 dB, so everything is 3 dB lower here (balance unchanged). Use the player's volume knob for the rest. */
const MASTER = 0.7;
export type SoundFiles = { sfx: string[]; music: string[] };
export type PreviewProps = Props & { sound?: { on: boolean; have: SoundFiles; levels?: Levels } };

/** Which sound files exist on the server (the same list the Sounds page uses). undefined = still loading or the server could not tell. */
export function useSoundFiles(): SoundFiles | undefined {
  const [files, setFiles] = React.useState<SoundFiles>();
  React.useEffect(() => {
    fetch("/api/sound").then(r => (r.ok ? r.json() : undefined)).then(j => { if (j) setFiles(j as SoundFiles); }).catch(() => {});
  }, []);
  return files;
}

export const Preview: React.FC<PreviewProps> = ({ sound, ...p }) => {
  const plan = React.useMemo(() => (sound?.on ? mixPlan(p.episode, p.audio, p.clips, p.series.locations) : undefined), [sound?.on, p.episode, p.audio, p.clips, p.series]);
  const voice = !!p.audio || !!p.clips?.length; // per-line recordings are a voice too: without this the music played at its solo level over them
  const have = sound?.have;
  // the Effects / Music sliders: a browser cannot play louder than 1.0, so a boost is done by turning the OTHER one (and the master) down; the balance is what counts
  const lv = sound?.levels ?? LEVELS_DEFAULT, boost = Math.max(0, lv.sfxDb, lv.musicDb);
  const sfxMul = MASTER * dbToGain(lv.sfxDb - boost), musicMul = MASTER * dbToGain(lv.musicDb - boost);
  return (
    <>
      <Episode {...p} />
      {plan && have && [...plan.sfx, ...(plan.auto ?? [])].map((h, i) => have.sfx.includes(h.name) && (
        <Sequence key={`s${i}`} from={Math.round(h.start * FPS)} durationInFrames={Math.ceil((h.gain === undefined || h.name === "rain_loop" ? 3 : 2.1) * FPS)} layout="none">
          <Html5Audio src={`/api/sound/sfx/${h.name}.wav`} volume={Math.min(1, SFX_GAIN * sfxMul * (h.gain ?? 1))} />
        </Sequence>
      ))}
      {plan && have && plan.music.map((b, i) => {
        if (!have.music.includes(b.track)) return null;
        const dur = Math.max(1, Math.round((b.end - b.start) * FPS)), g = (voice ? b.gain : MUSIC_GAIN_ALONE[b.volume] ?? MUSIC_GAIN_ALONE[2]) * musicMul;
        // same fades as the mix: 0.6 s in, 0.9 s out
        const vol = (f: number) => Math.min(1, g * Math.min(1, f / (0.6 * FPS)) * Math.min(1, Math.max(0, dur - f) / (0.9 * FPS)));
        return (
          <Sequence key={`m${i}`} from={Math.round(b.start * FPS)} durationInFrames={dur} layout="none">
            <Html5Audio src={`/api/sound/music/${b.track}.wav`} loop volume={vol} />
          </Sequence>
        );
      })}
    </>
  );
};
