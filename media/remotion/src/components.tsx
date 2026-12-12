import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, useCurrentFrame, useVideoConfig} from 'remotion';
import {C, DISPLAY, SANS, SAFE} from './theme';
import type {Spell, StoryProps} from './types';
import {timeline, words} from './timeline';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const ease = Easing.bezier(0.16, 1, 0.3, 1);
export const upper = (s: string, lang: string) => s.toLocaleUpperCase(lang === 'tr' ? 'tr-TR' : 'en-US');
export const surname = (name: string) => {
  const w = name.replace(/^Sir /, '').split(/\s+/);
  const i = w.findIndex((x, k) => k > 0 && /^(van|de|da|ten|von|di|del|le)$/.test(x));
  return (i > 0 ? w.slice(i) : w.slice(-1)).join(' ');
};
export const abbr = (name: string) => {
  const w = name.replace(/\b(FC|CF|CP|SC)\b/g, '').trim().split(/\s+/);
  return (w.length > 1 ? w.map(x => x[0]).join('') : w[0].slice(0, 3)).slice(0, 3).toUpperCase();
};

// Living background: club-coloured glow that drifts, a faint grid, grain and vignette.
export const Background: React.FC<{color: string; seed: number}> = ({color, seed}) => {
  const f = useCurrentFrame();
  const x = 50 + Math.sin((f + seed * 40) / 45) * 18, y = 32 + Math.cos((f + seed * 40) / 60) * 10;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <AbsoluteFill style={{background: `radial-gradient(circle at ${x}% ${y}%, ${color}66 0%, ${color}22 30%, transparent 62%)`}} />
      <AbsoluteFill style={{background: `radial-gradient(circle at ${100 - x}% 88%, ${color}33 0%, transparent 45%)`}} />
      <AbsoluteFill style={{backgroundImage: 'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)', backgroundSize: '90px 90px', backgroundPosition: `0 ${(f * 0.6) % 90}px`}} />
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.65) 100%)'}} />
      <svg width="1080" height="1920" style={{position: 'absolute', opacity: 0.07, mixBlendMode: 'overlay'}}>
        <filter id="g"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={f % 7} /></filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
    </AbsoluteFill>
  );
};

// Progress through the career: one chip per club, the current one filled.
export const Progress: React.FC<{p: StoryProps}> = ({p}) => {
  const f = useCurrentFrame();
  const tl = timeline(p);
  const cur = tl.filter(t => t.start <= f).pop()?.scene;
  const active = cur?.type === 'spell' ? (cur.spell ?? 0) - 1 : cur?.type === 'career' || cur?.id === 'cta' ? p.spells.length : -1;
  const total = tl[tl.length - 1].start + tl[tl.length - 1].frames;
  return (
    <div style={{position: 'absolute', top: 92, left: SAFE.x, right: SAFE.x, display: 'flex', gap: 10, alignItems: 'center'}}>
      {p.spells.map((s, i) => (
        <div key={i} style={{flex: 1, height: 46, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: SANS, fontWeight: 800, fontSize: 22, letterSpacing: 1,
          background: i === active ? s.line : i < active ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)',
          color: i === active ? '#0A0A0A' : i < active ? C.ink : C.muted,
          scale: i === active ? 1.08 : 1, boxShadow: i === active ? `0 0 28px ${s.line}AA` : 'none'}}>
          {abbr(s.club_name)}
        </div>
      ))}
      <div style={{position: 'absolute', top: 58, left: 0, height: 6, borderRadius: 3, background: C.hot, width: `${(f / total) * 100}%`, boxShadow: `0 0 12px ${C.hot}`}} />
    </div>
  );
};

// TikTok-style captions: three-word pages, the spoken word lit and popped.
export const Captions: React.FC<{p: StoryProps}> = ({p}) => {
  const f = useCurrentFrame();
  const all = words(p);
  const i = all.findIndex(w => f >= w.from && f < w.to);
  if (i < 0) return null;
  const sc = p.scenes.find(x => x.id === all[i].scene);
  if (sc?.type === 'text') return null; // hook and outro carry their own big type
  const sceneWords = all.filter(w => w.scene === all[i].scene);
  const k = sceneWords.indexOf(all[i]), start = Math.floor(k / 3) * 3, page = sceneWords.slice(start, start + 3);
  return (
    <div style={{position: 'absolute', top: 1290, left: SAFE.x, right: SAFE.x + 40, display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px 6px'}}>
      {page.map((w, j) => {
        const on = start + j === k;
        const pop = interpolate(f - w.from, [0, 4, 8], [0.85, 1.14, 1.08], clamp);
        return (
          <span key={j} style={{fontFamily: SANS, fontWeight: 800, fontSize: 66, lineHeight: 1.15, color: on ? C.hot : C.ink,
            scale: on ? pop : 1, display: 'inline-block', padding: '0 14px',
            textShadow: '0 4px 0 #000, 0 0 18px rgba(0,0,0,0.9), 3px 3px 0 #000, -3px -3px 0 #000, 3px -3px 0 #000, -3px 3px 0 #000'}}>
            {upper(w.word, p.lang)}
          </span>
        );
      })}
    </div>
  );
};

// Glowing Elo line that draws itself; dot rides the tip.
export const Chart: React.FC<{series: [number, number][]; color: string; progress: number; w: number; h: number; labels?: boolean; segments?: {pts: [number, number][]; color: string}[]}> = ({series, color, progress, w, h, labels = true, segments}) => {
  const pts = series;
  const lo = Math.min(...pts.map(p => p[1])) - 12, hi = Math.max(...pts.map(p => p[1])) + 12;
  const a = pts[0][0], b = pts[pts.length - 1][0];
  const X = (x: number) => ((x - a) / Math.max(1, b - a)) * w, Y = (v: number) => h - ((v - lo) / Math.max(1, hi - lo)) * h;
  const upto = a + (b - a) * progress;
  const segs = segments ?? [{pts, color}];
  let tip: [number, number] | null = null;
  return (
    <svg width={w} height={h + 40} style={{overflow: 'visible'}}>
      <defs><filter id="glow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter></defs>
      {labels && [0, 1, 2].map(g => {
        const v = lo + ((hi - lo) * g) / 2;
        return <g key={g}><line x1={0} x2={w} y1={Y(v)} y2={Y(v)} stroke="rgba(255,255,255,0.09)" strokeWidth={2} strokeDasharray="6 10" />
          <text x={w} y={Y(v) - 10} textAnchor="end" fill={C.muted} fontFamily={SANS} fontWeight={600} fontSize={24}>{Math.round(v)}</text></g>;
      })}
      {segs.map((s, i) => {
        const vis = s.pts.filter(p => p[0] <= upto);
        if (vis.length < 2) return null;
        const d = vis.map((p, j) => `${j ? 'L' : 'M'}${X(p[0]).toFixed(1)},${Y(p[1]).toFixed(1)}`).join('');
        const last = vis[vis.length - 1]; tip = [X(last[0]), Y(last[1])];
        const area = `${d}L${X(last[0]).toFixed(1)},${h}L${X(vis[0][0]).toFixed(1)},${h}Z`;
        return <g key={i}>
          <path d={area} fill={s.color} opacity={segs.length > 1 ? 0.05 : 0.12} />
          <path d={d} fill="none" stroke={s.color} strokeWidth={7} strokeLinejoin="round" strokeLinecap="round" filter="url(#glow)" />
        </g>;
      })}
      {tip && <circle cx={tip[0]} cy={tip[1]} r={13} fill={C.ink} stroke={color} strokeWidth={5} />}
    </svg>
  );
};

export const Shake: React.FC<{at: number; children: React.ReactNode; amount?: number}> = ({at, children, amount = 14}) => {
  const f = useCurrentFrame();
  const k = interpolate(f - at, [0, 10], [1, 0], clamp);
  const dx = (random(`x${f}`) - 0.5) * amount * k, dy = (random(`y${f}`) - 0.5) * amount * k;
  return <div style={{translate: `${dx}px ${dy}px`}}>{children}</div>;
};

export const Flash: React.FC<{color?: string}> = ({color = '#fff'}) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{background: color, opacity: interpolate(f, [0, 5], [0.55, 0], clamp), pointerEvents: 'none'}} />;
};
export {clamp};
export type {Spell};
