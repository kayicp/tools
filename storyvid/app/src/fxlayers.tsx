import * as React from "react";

// Moving screen effects (particles) and transition covers, drawn on top of the picture by Episode.tsx. Everything is a pure function of time (no hooks, no timers, no Math.random):
// Remotion renders frames out of order, so "random" positions come from a hash of the piece number and every motion from `age` (seconds since the effect started).
const H = (i: number, k: number) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const W = 1080, HT = 1920;
const COLORS = ["#ff5d73", "#ffd23f", "#5dd39e", "#4aa8ff", "#b07aff"];
const star = (s: number) => `M0 ${-s}L${s * 0.3} ${-s * 0.3}L${s} 0L${s * 0.3} ${s * 0.3}L0 ${s}L${-s * 0.3} ${s * 0.3}L${-s} 0L${-s * 0.3} ${-s * 0.3}Z`;
const HEART = "M0 14C-34 -8 -24 -38 0 -20C24 -38 34 -8 0 14Z";
const layerStyle: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: W, height: HT, zIndex: 55, pointerEvents: "none" };

/** One particle effect. `age` = seconds since it started, `len` = its length (Infinity = until the scene ends), `k` = 0..1 fade in and out. */
export const Particles: React.FC<{ name: string; age: number; len: number; k: number; spot?: { x: number; y: number } }> = ({ name, age, len, k, spot }) => {
  const wrap = (kids: React.ReactNode, op = k) => <svg style={{ ...layerStyle, opacity: op }} viewBox={`0 0 ${W} ${HT}`}>{kids}</svg>;
  switch (name) {
    case "rain":
      return wrap(<>
        <rect x={0} y={0} width={W} height={HT} fill="#20304a" opacity={0.1} />
        <g stroke="#dff0fa" strokeWidth={3} strokeLinecap="round" opacity={0.6}>
          {Array.from({ length: 90 }, (_, i) => {
            const x = H(i, 1) * 1300 - 100, sp = 1500 + H(i, 2) * 900, y = ((H(i, 3) * 2200 + age * sp) % 2200) - 150;
            return <line key={i} x1={x} y1={y} x2={x - 18} y2={y + 80} />;
          })}
        </g>
      </>);
    case "snow":
      return wrap(
        <g fill="#fff" opacity={0.9}>
          {Array.from({ length: 70 }, (_, i) => {
            const x = H(i, 1) * 1200 - 60 + 40 * Math.sin(age * (0.8 + H(i, 4)) + i), y = ((H(i, 2) * 2100 + age * (110 + H(i, 3) * 160)) % 2100) - 100;
            return <circle key={i} cx={x} cy={y} r={4 + H(i, 5) * 7} />;
          })}
        </g>);
    case "sparkles":
      return wrap(
        <g fill="#fff3a0">
          {Array.from({ length: 16 }, (_, i) => {
            const cyc = age * 0.9 + H(i, 3), ph = cyc - Math.floor(cyc), s = (10 + 26 * Math.sin(Math.PI * ph)) * (0.6 + H(i, 4) * 0.6), n = Math.floor(cyc);
            const x = 100 + H(i + n * 17, 1) * 880, y = 380 + H(i + n * 17, 2) * 1000;
            return <path key={i} transform={`translate(${x} ${y}) rotate(${age * 40 + i * 20})`} d={star(s)} />;
          })}
        </g>);
    case "confetti":
      return wrap(
        <g>
          {Array.from({ length: 80 }, (_, i) => {
            const vx = (H(i, 1) - 0.5) * 1000, vy = -900 - H(i, 2) * 700;
            const x = 540 + (vx / 1.5) * (1 - Math.exp(-1.5 * age)) + 20 * Math.sin(age * 6 + i), y = 700 + vy * age + 0.5 * 1500 * age * age;
            if (y > HT + 60) return null;
            return <rect key={i} x={-8} y={-14} width={16} height={28} fill={COLORS[i % COLORS.length]!} transform={`translate(${x} ${y}) rotate(${age * (180 + H(i, 3) * 400)})`} />;
          })}
        </g>);
    case "hearts_float":
      return wrap(
        <g fill="#ff7aa8">
          {Array.from({ length: 12 }, (_, i) => {
            const a = age - H(i, 2) * 1.2;
            if (a < 0) return null;
            const x = 100 + H(i, 1) * 880 + 40 * Math.sin(a * 3 + i), y = 1500 - a * (300 + H(i, 3) * 180), s = 0.6 + H(i, 4) * 0.8;
            return <path key={i} transform={`translate(${x} ${y}) scale(${s})`} d={HEART} opacity={Math.max(0, 1 - a / 2.4)} />;
          })}
        </g>);
    case "speed_lines": {
      const fr = Math.floor(age * 18);
      return wrap(
        <g stroke="#fff" strokeLinecap="round" opacity={0.8}>
          {Array.from({ length: 44 }, (_, i) => {
            if (H(i, fr + 3) < 0.25) return null;
            const an = (i / 44) * 2 * Math.PI + H(i, 7) * 0.1, r0 = 380 + H(i, fr) * 160, r1 = r0 + 500 + H(i, fr + 9) * 500;
            return <line key={i} x1={540 + Math.cos(an) * r0} y1={900 + Math.sin(an) * r0} x2={540 + Math.cos(an) * r1} y2={900 + Math.sin(an) * r1} strokeWidth={6 + H(i, 5) * 8} />;
          })}
        </g>);
    }
    case "shock_lines": {
      const p = Math.min(1, age / len), e = 1 - (1 - p) * (1 - p);
      return wrap(
        <g stroke="#222" strokeWidth={10} strokeLinecap="round" opacity={1 - p}>
          {Array.from({ length: 26 }, (_, i) => {
            const an = (i / 26) * 2 * Math.PI + H(i, 2) * 0.12, r0 = 140 + 520 * e, r1 = r0 + 30 + 90 * (1 - p) * (0.6 + H(i, 3) * 0.8);
            return <line key={i} x1={540 + Math.cos(an) * r0} y1={900 + Math.sin(an) * r0} x2={540 + Math.cos(an) * r1} y2={900 + Math.sin(an) * r1} />;
          })}
        </g>);
    }
    case "dizzy_swirl": {
      const pts = Array.from({ length: 60 }, (_, j) => { const th = j * 0.35, r = 4 + th * 4.2; return `${j ? "L" : "M"}${(Math.cos(th) * r).toFixed(1)} ${(Math.sin(th) * r * 0.5).toFixed(1)}`; }).join("");
      return wrap(<>
        <path d={pts} transform={`translate(540 700) rotate(${age * 240})`} fill="none" stroke="#7a5ad8" strokeWidth={8} strokeLinecap="round" opacity={0.55} />
        {Array.from({ length: 5 }, (_, i) => { const an = age * 7 + (i * 2 * Math.PI) / 5; return <path key={i} transform={`translate(${540 + 160 * Math.cos(an)} ${620 + 40 * Math.sin(an)})`} d={star(20)} fill="#ffd23f" />; })}
      </>);
    }
    case "steam": {
      // thin white wisps that curl up slowly from the bottom of the frame, soft edges (a blur), fading as they rise
      return wrap(<>
        <defs><filter id="steam-blur" x="-20%" y="-5%" width="140%" height="110%"><feGaussianBlur stdDeviation="9" /></filter></defs>
        <g filter="url(#steam-blur)" fill="none" stroke="#ffffff" strokeLinecap="round" strokeWidth={16}>
          {Array.from({ length: 9 }, (_, i) => {
            const x0 = 90 + H(i, 1) * 900, rise = (age * (70 + H(i, 2) * 50) + H(i, 3) * 900) % 900, y0 = HT - rise;
            const sw = 36 + H(i, 4) * 30, ph = age * (0.9 + H(i, 5) * 0.6) + i;
            const d = `M${(x0 + Math.sin(ph) * sw).toFixed(1)} ${y0.toFixed(1)} C${(x0 + Math.sin(ph + 1.2) * sw).toFixed(1)} ${(y0 - 90).toFixed(1)} ${(x0 + Math.sin(ph + 2.4) * sw).toFixed(1)} ${(y0 - 180).toFixed(1)} ${(x0 + Math.sin(ph + 3.6) * sw).toFixed(1)} ${(y0 - 280).toFixed(1)}`;
            return <path key={i} d={d} opacity={0.38 * Math.min(1, rise / 120) * Math.max(0, 1 - rise / 900)} />;
          })}
        </g>
      </>);
    }
    case "leaves":
      return wrap(
        <g>
          {Array.from({ length: 34 }, (_, i) => {
            const x = H(i, 1) * 1200 - 60 + 90 * Math.sin(age * (0.9 + H(i, 4)) + i), y = ((H(i, 2) * 2100 + age * (130 + H(i, 3) * 120)) % 2100) - 100;
            return <g key={i} transform={`translate(${x} ${y}) rotate(${60 * Math.sin(age * 2 + i) + i * 47}) scale(${0.8 + H(i, 5) * 0.6})`}><path d="M-26 0 Q0 -20 26 0 Q0 20 -26 0 Z" fill={["#e8893a", "#d9552f", "#f2b63d", "#c9702c"][i % 4]!} /><path d="M-30 0 H20" stroke="#8a4a22" strokeWidth={3} strokeLinecap="round" /></g>;
          })}
        </g>);
    case "butterfly": {
      // flutters in from the side, rests on the spot (someone's head, or mid-air), flutters off before the end
      const to = spot ?? { x: 540, y: 760 }, come = Math.min(1, age / 1.6), go = Math.max(0, (age - (len - 1.2)) / 1.2), e = come * come * (3 - 2 * come);
      const moving = come < 1 || go > 0, flap = moving ? Math.abs(Math.sin(age * 14)) : 0.55 + 0.45 * Math.abs(Math.sin(age * 3));
      const x = -80 + (to.x + 80) * e + go * go * 700, y = to.y - 260 * (1 - e) + (moving ? 30 * Math.sin(age * 9) : 0) - go * go * 500;
      return wrap(
        <g transform={`translate(${x} ${y}) scale(1.3)`} stroke="#5a3a78" strokeWidth={4} strokeLinejoin="round">
          {[-1, 1].map(s => <g key={s} transform={`scale(${s * (0.25 + 0.75 * flap)} 1)`}><path d="M2 -4 C24 -52 66 -40 42 -4 Z" fill="#ffb347" /><path d="M2 2 C46 4 44 40 20 34 Z" fill="#ff8fb1" /></g>)}
          <path d="M0 -16 V22" strokeWidth={9} strokeLinecap="round" />
          <path d="M0 -16 L-10 -32 M0 -16 L10 -32" strokeWidth={3} fill="none" />
        </g>, 1);
    }
    case "fireworks":
      return wrap(<>
        <rect x={0} y={0} width={W} height={HT} fill="#101540" opacity={0.3} />
        {Array.from({ length: 6 }, (_, i) => {
          const a = (age - i * 0.55) / 1.3;
          if (a < 0 || a >= 1) return null;
          const x = 180 + H(i, 1) * 720, y = 330 + H(i, 2) * 360, r = 40 + 210 * (1 - (1 - a) * (1 - a));
          return <g key={i} fill={COLORS[i % COLORS.length]!} opacity={Math.min(1, (1 - a) * 2)}>
            {Array.from({ length: 14 }, (_, j) => { const an = (j / 14) * 2 * Math.PI; return <React.Fragment key={j}><circle cx={x + r * Math.cos(an)} cy={y + r * Math.sin(an) + 60 * a * a} r={15 * (1 - a) + 7} /><circle cx={x + r * 0.55 * Math.cos(an)} cy={y + r * 0.55 * Math.sin(an) + 60 * a * a} r={9 * (1 - a) + 4} /></React.Fragment>; })}
          </g>;
        })}
      </>);
    default: return null;
  }
};

// 10-point star, outer radius 1 (scaled by the wipe), inner radius 0.45.
const STAR10 = Array.from({ length: 20 }, (_, j) => { const an = (j * Math.PI) / 10 - Math.PI / 2, r = j % 2 ? 0.45 : 1; return `${(Math.cos(an) * r).toFixed(3)},${(Math.sin(an) * r).toFixed(3)}`; }).join(" ");

/** The cover of a scene transition. `u` 0..2 (see transitions.ts): 0 -> 1 the cover closes, 1 -> 2 it opens. `color` = the series' main colour. */
export const TransitionOverlay: React.FC<{ name: string; u: number; color: string }> = ({ name, u, color }) => {
  const a = u <= 1 ? u : 2 - u; // 0 -> 1 -> 0
  const box: React.CSSProperties = { position: "absolute", left: 0, top: 0, width: W, height: HT, zIndex: 90, pointerEvents: "none" };
  switch (name) {
    case "slide_left": case "slide_right": {
      const x = (name === "slide_left" ? 1 : -1) * W * (1 - u);
      return <div style={{ ...box, transform: `translateX(${x}px)`, background: color }}><div style={{ position: "absolute", top: 0, bottom: 0, ...(name === "slide_left" ? { left: 0 } : { right: 0 }), width: 36, background: "rgba(255,255,255,0.35)" }} /></div>;
    }
    case "slide_up":
      return <div style={{ ...box, transform: `translateY(${HT * (1 - u)}px)`, background: color }}><div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 36, background: "rgba(255,255,255,0.35)" }} /></div>;
    case "pop_wipe": {
      const r = 1500 * (u <= 1 ? u : u - 1);
      const bg = u <= 1 ? `radial-gradient(circle at 50% 50%, ${color} ${r}px, rgba(0,0,0,0) ${r + 1}px)` : `radial-gradient(circle at 50% 50%, rgba(0,0,0,0) ${r}px, ${color} ${r + 1}px)`;
      return <div style={{ ...box, background: bg }} />;
    }
    case "star_wipe": {
      const s = 1800 * (u <= 1 ? u : u - 1);
      return (
        <svg style={box} viewBox={`0 0 ${W} ${HT}`}>
          {u <= 1
            ? <polygon points={STAR10} transform={`translate(540 960) scale(${s})`} fill={color} />
            : <>
                <mask id="starwipe-hole"><rect x={0} y={0} width={W} height={HT} fill="#fff" /><polygon points={STAR10} transform={`translate(540 960) scale(${s})`} fill="#000" /></mask>
                <rect x={0} y={0} width={W} height={HT} fill={color} mask="url(#starwipe-hole)" />
              </>}
        </svg>
      );
    }
    case "fade_white": return <div style={{ ...box, background: "#fff", opacity: a }} />;
    case "zoom_through": return <div style={{ ...box, background: "#fff", opacity: Math.min(1, Math.max(0, (a - 0.4) / 0.6)) }} />;
    case "whip_pan": return <div style={{ ...box, background: "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.95) 50%, rgba(255,255,255,0) 100%)", opacity: a * a }} />;
    case "flip_card": return <div style={{ ...box, background: "#000", opacity: a * 0.35 }} />;
    default: return null;
  }
};
