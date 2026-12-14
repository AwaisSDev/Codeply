import React from 'react';
import {useCurrentFrame, useVideoConfig, interpolate, spring, Easing, staticFile, Img, random} from 'remotion';

export const useT = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return f / fps;
};
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = Easing.bezier(0.22, 1, 0.36, 1); // the site's --ease
export const easeInOut = Easing.bezier(0.65, 0, 0.35, 1);
export const prog = (t: number, a: number, d: number, e = easeOut) => e(clamp01((t - a) / d));

export const useSpring = (at: number, cfg = {damping: 16, stiffness: 140, mass: 0.9}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  return spring({frame: f - Math.round(at * fps), fps, config: cfg});
};

export const bot = (n: string, ext = 'svg') => staticFile(`bots/${n}.${ext}`);

export const Icon: React.FC<{d: string; className?: string; style?: React.CSSProperties}> = ({d, className = 'ic', style}) => (
  <svg className={className} viewBox="0 0 24 24" style={style} dangerouslySetInnerHTML={{__html: d}} />
);
export const I = {
  check: '<path d="M20 6 9 17l-5-5"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  code: '<path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/>',
  pin: '<path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  heart: '<path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/>',
  cal: '<path d="M8 2v4"/><path d="M16 2v4"/><rect width="18" height="18" x="3" y="4" rx="2"/><path d="M3 10h18"/>',
  mic: '<path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/>',
};

/**
 * In-scene element entrance/exit like the reference: grows from a slightly smaller, blurred state, settles,
 * and leaves by dissolving (blur + lift + fade). x,y = top-left in px; scale = card scale.
 */
export const Float: React.FC<{
  at: number; out?: number; x: number; y: number; scale?: number; drift?: [number, number]; children: React.ReactNode;
  origin?: string; rot?: number; z?: number; outStyle?: 'dissolve' | 'fade';
}> = ({at, out = 999, x, y, scale = 2, drift = [0, 0], children, origin = 'center', rot = 0, z = 1, outStyle = 'dissolve'}) => {
  const t = useT();
  const s = useSpring(at, {damping: 18, stiffness: 120, mass: 1});
  if (t < at - 0.05 || t > out + 0.7) return null;
  const o = prog(t, out, 0.6, Easing.in(Easing.quad));
  const inBlur = (1 - clamp01(s)) * 14;
  const outBlur = o * 26;
  const dx = drift[0] * (t - at), dy = drift[1] * (t - at);
  return (
    <div style={{position: 'absolute', left: x + dx, top: y + dy - o * 30, zIndex: z, transformOrigin: origin,
      transform: `scale(${scale * (0.9 + 0.1 * s) * (1 + o * (outStyle === 'dissolve' ? 0.12 : 0))}) rotate(${rot}deg)`,
      opacity: clamp01(s * 1.4) * (1 - o), filter: `blur(${inBlur + outBlur}px) brightness(${1 + o * 0.4})`}}>
      {children}
    </div>
  );
};

// iOS-style notification banner used for the "chaos" and Yune's own pings (frosted glass).
export const Notif: React.FC<{icon: React.ReactNode; title: string; body?: string; sub?: string; time?: string; w?: number; glass?: boolean}> = ({icon, title, body, sub, time = 'now', w = 520, glass = true}) => (
  <div className="y sq" style={{'--sq-r': '22px', width: w, display: 'flex', gap: 14, padding: '16px 18px', alignItems: 'flex-start',
    background: glass ? 'rgba(242,243,246,.86)' : '#fff', backdropFilter: 'blur(24px) saturate(1.4)', color: '#151515',
    boxShadow: '0 1px 0 rgba(255,255,255,.6) inset, 0 18px 40px -16px rgba(0,0,0,.45)'} as React.CSSProperties}>
    <div style={{width: 46, height: 46, flex: 'none', borderRadius: 12, overflow: 'hidden', display: 'grid', placeItems: 'center', background: '#fff'}}>{icon}</div>
    <div style={{flex: 1, minWidth: 0}}>
      <div style={{display: 'flex', alignItems: 'baseline', gap: 8}}>
        <b style={{fontWeight: 600, fontSize: 17, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{title}</b>
        <span style={{marginLeft: 'auto', fontSize: 14, color: '#7a7d84', whiteSpace: 'nowrap'}}>{time}</span>
      </div>
      {sub && <div style={{fontSize: 15, color: '#222', fontWeight: 500, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis'}}>{sub}</div>}
      {body && <div style={{fontSize: 15, color: '#4d5057', lineHeight: 1.35}}>{body}</div>}
    </div>
  </div>
);

export const AppIcon: React.FC<{src: string; pad?: number}> = ({src, pad = 6}) => (
  <Img src={src} style={{width: 46 - pad * 2, height: 46 - pad * 2, objectFit: 'contain'}} />
);
export const Avatar: React.FC<{c: string; l: string}> = ({c, l}) => (
  <div style={{width: 46, height: 46, background: c, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 600, fontSize: 18}}>{l}</div>
);
export const Ghost: React.FC<{size: number; mood?: 'n' | 'happy'; style?: React.CSSProperties}> = ({size, mood = 'n', style}) => (
  <Img src={bot(mood === 'happy' ? 'yune-happy' : 'yune')} style={{width: size, height: size, ...style}} />
);

// ---- Captions (VO placeholder subtitles) ----
export const Captions: React.FC<{lines: [number, number, string][]}> = ({lines}) => {
  const t = useT();
  const cur = lines.find(([a, b]) => t >= a - 0.3 && t <= b + 0.3);
  if (!cur) return null;
  const [a, b, s] = cur;
  const o = Math.min(prog(t, a - 0.3, 0.3), 1 - prog(t, b, 0.3));
  return (
    <div className="y" style={{position: 'absolute', left: 0, right: 0, bottom: 74, textAlign: 'center', opacity: o, zIndex: 50}}>
      <span style={{display: 'inline-block', fontSize: 38, fontWeight: 480, letterSpacing: '-0.01em', color: '#fff', padding: '4px 14px',
        textShadow: '0 1px 2px rgba(0,0,0,.55), 0 0 22px rgba(0,0,0,.45)', transform: `translateY(${(1 - o) * 6}px)`}}>{s}</span>
    </div>
  );
};

// ---- Film finish: grain + vignette ----
export const Finish: React.FC = () => {
  const f = useCurrentFrame();
  const seed = Math.floor(f / 2) % 8;
  return (
    <>
      <div style={{position: 'absolute', inset: 0, zIndex: 90, pointerEvents: 'none',
        background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,.38) 100%)'}} />
      <svg width={1920} height={1080} style={{position: 'absolute', inset: 0, zIndex: 91, opacity: 0.075, mixBlendMode: 'overlay', pointerEvents: 'none'}}>
        <filter id={`gr${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={seed} stitchTiles="stitch" /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter={`url(#gr${seed})`} />
      </svg>
    </>
  );
};

// Soft white puffs left behind when cards dissolve (the reference turns notifications into mist).
export const Mist: React.FC<{x: number; y: number; at: number; size?: number; seed?: number}> = ({x, y, at, size = 260, seed = 1}) => {
  const t = useT();
  const p = clamp01((t - at) / 1.6);
  if (p <= 0 || p >= 1) return null;
  const o = Math.sin(Math.PI * Math.min(1, p * 1.4)) * 0.55;
  return (
    <>
      {[0, 1, 2].map(k => {
        const r = random(`m${seed}-${k}`);
        return (
          <div key={k} style={{position: 'absolute', left: x + (r - 0.5) * size * 0.8 - size / 2, top: y + (random(`n${seed}-${k}`) - 0.5) * size * 0.4 - size / 3 - p * 50,
            width: size * (0.8 + p * 0.7), height: size * 0.55 * (0.8 + p * 0.7), borderRadius: '50%', opacity: o * (0.7 + r * 0.3),
            background: 'radial-gradient(closest-side, rgba(235,240,245,.9), rgba(235,240,245,.35) 55%, rgba(235,240,245,0))', filter: 'blur(14px)', zIndex: 5}} />
        );
      })}
    </>
  );
};
