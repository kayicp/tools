// Small moving life behind the characters, so a still backdrop does not look frozen. Pure: every position comes from the frame number (Remotion draws frames out of order).
// Outdoors by day: two butterflies and drifting petals. Outdoors at night: fireflies. Indoors: slow motes in the light. Rain: nothing (the rain layer is enough).
// Kept sparse and behind the cast on purpose: it must never pull the eye from who is talking.
const INDOOR = ["bakery_inside", "home_living"];
const wrap = (v: number, size: number) => ((v % size) + size) % size;

export const Ambient: React.FC<{ backdrop: string; timeOfDay: string; f: number; camX?: number }> = ({ backdrop, timeOfDay, f, camX = 0 }) => {
  if (timeOfDay === "rainy") return null;
  const indoor = INDOOR.includes(backdrop), night = timeOfDay === "night";
  const t = f / 30;
  // x lives in world space, repeated every 1400 px, so the things stay put when the camera walks
  const sx = (x: number) => wrap(x - camX, 1400) - 160;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, pointerEvents: "none" }}>
      {indoor && Array.from({ length: 14 }, (_, i) => (
        <circle key={i} cx={sx(i * 103 + Math.sin(t * 0.5 + i) * 30)} cy={420 + wrap(i * 137 - t * 14, 700)} r={3 + (i % 3)} fill="#fff6d8" opacity={0.25 + 0.2 * Math.sin(t * 1.3 + i * 2)} />
      ))}
      {!indoor && night && Array.from({ length: 10 }, (_, i) => {
        const x = sx(i * 151 + Math.sin(t * 0.6 + i * 3) * 60), y = 640 + (i % 5) * 95 + Math.cos(t * 0.8 + i) * 40, on = Math.max(0, Math.sin(t * 2 + i * 1.7));
        return <g key={i} opacity={on}><circle cx={x} cy={y} r={16} fill="#ffe27a" opacity={0.25} /><circle cx={x} cy={y} r={5} fill="#fff6b0" /></g>;
      })}
      {!indoor && !night && Array.from({ length: 7 }, (_, i) => {
        const x = sx(i * 211 + t * 45 + Math.sin(t + i) * 40), y = 300 + wrap(i * 173 + t * 55, 900);
        return <ellipse key={"p" + i} cx={x} cy={y} rx={11} ry={6} fill={i % 2 ? "#ffc2d4" : "#fff2a8"} opacity={0.85} transform={`rotate(${t * 70 + i * 40} ${x} ${y})`} />;
      })}
      {!indoor && !night && [0, 1].map(i => {
        const x = sx(300 + i * 700 + t * (26 + i * 9) + Math.sin(t * 1.7 + i) * 70), y = 640 + i * 130 + Math.sin(t * 2.6 + i * 2) * 55;
        const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 11 + i)), c = i ? "#8fd0ff" : "#ff9f43";
        return (
          <g key={"b" + i} transform={`translate(${x} ${y}) rotate(12)`}>
            <g transform={`scale(${flap} 1)`} fill={c} stroke="#3b2a50" strokeWidth={3}>
              <ellipse cx={-13} cy={-6} rx={14} ry={12} /><ellipse cx={13} cy={-6} rx={14} ry={12} />
              <ellipse cx={-10} cy={10} rx={9} ry={8} /><ellipse cx={10} cy={10} rx={9} ry={8} />
            </g>
            <rect x={-3} y={-15} width={6} height={32} rx={3} fill="#3b2a50" />
          </g>
        );
      })}
    </svg>
  );
};
