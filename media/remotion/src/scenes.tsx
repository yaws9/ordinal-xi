import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame, Sequence} from 'remotion';
import {C, DISPLAY, SANS, SAFE} from './theme';
import {Chart, Flash, Shake, clamp, ease, upper, surname, abbr} from './components';
import type {Scene, StoryProps} from './types';

const W = 1080 - SAFE.x * 2;

export const Hook: React.FC<{p: StoryProps; s: Scene}> = ({p, s}) => {
  const f = useCurrentFrame();
  const name = upper(p.subject.split(' ').slice(-1)[0], 'en');
  const strobe = p.spells[Math.floor(f / 2) % p.spells.length];
  return (
    <AbsoluteFill>
      {f < 10 && <AbsoluteFill style={{background: strobe.primary, opacity: 0.35}} />}
      <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', top: -120}}>
        <div style={{display: 'flex'}}>
          {name.split('').map((ch, i) => (
            <span key={i} style={{fontFamily: DISPLAY, fontSize: name.length > 7 ? 230 : 280, color: C.ink, lineHeight: 1, display: 'inline-block',
              opacity: interpolate(f, [i * 2, i * 2 + 4], [0, 1], clamp),
              scale: interpolate(f, [i * 2, i * 2 + 6], [2.4, 1], {...clamp, easing: ease}),
              textShadow: `0 0 40px ${p.spells[i % p.spells.length].line}99`}}>{ch}</span>
          ))}
        </div>
        <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 70, color: C.hot, textAlign: 'center', marginTop: 34, padding: `0 ${SAFE.x}px`, lineHeight: 1.08,
          opacity: interpolate(f, [16, 24], [0, 1], clamp), translate: `0 ${interpolate(f, [16, 26], [40, 0], {...clamp, easing: ease})}px`}}>
          {upper(s.big, p.lang)}
        </div>
        <div style={{fontFamily: SANS, fontWeight: 600, fontSize: 40, color: C.muted, marginTop: 22, opacity: interpolate(f, [26, 34], [0, 1], clamp)}}>{s.small}</div>
      </AbsoluteFill>
      <Sequence from={0} durationInFrames={6}><Flash /></Sequence>
    </AbsoluteFill>
  );
};

export const SpellScene: React.FC<{p: StoryProps; s: Scene}> = ({p, s}) => {
  const f = useCurrentFrame();
  const k = (s.spell ?? 1) - 1, sp = p.spells[k];
  const L = p.labels;
  const roll = interpolate(f, [14, 62], [sp.elo_start, sp.elo_end], {...clamp, easing: ease});
  const done = f >= 62, delta = sp.elo_delta, dcol = delta > 0 ? C.up : delta < 0 ? C.down : C.muted;
  const name = upper(sp.club_name.replace(/ FC$/, ''), 'en');
  const rankIn = interpolate(f, [70, 80], [0, 1], clamp);
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 205, left: SAFE.x, fontFamily: SANS, fontWeight: 800, fontSize: 30, color: sp.line, letterSpacing: 3}}>
        {String(k + 1).padStart(2, '0')} / {String(p.spells.length).padStart(2, '0')}  ·  {upper(sp.country.replace(/-/g, ' '), 'en')}
      </div>
      <Shake at={2} amount={10}>
        <div style={{position: 'absolute', top: 250, left: SAFE.x, right: SAFE.x, fontFamily: DISPLAY, fontSize: name.length > 14 ? 128 : 158, lineHeight: 1.02, color: C.ink,
          opacity: interpolate(f, [0, 4], [0, 1], clamp), scale: interpolate(f, [0, 8], [1.5, 1], {...clamp, easing: ease}), transformOrigin: 'left center'}}>{name}</div>
      </Shake>
      <div style={{position: 'absolute', top: name.length > 14 ? 532 : 440, left: SAFE.x, display: 'flex', gap: 0, height: 14, width: interpolate(f, [4, 16], [0, 420], {...clamp, easing: ease}), overflow: 'hidden', borderRadius: 7}}>
        <div style={{flex: 2, background: sp.primary}} /><div style={{flex: 1, background: sp.secondary}} />
      </div>
      <div style={{position: 'absolute', top: name.length > 14 ? 560 : 470, left: SAFE.x, fontFamily: SANS, fontWeight: 600, fontSize: 44, color: C.muted, opacity: interpolate(f, [8, 14], [0, 1], clamp)}}>
        {sp.year_from} → {sp.ongoing ? L.now : sp.year_to}
      </div>
      <div style={{position: 'absolute', top: 560, left: SAFE.x, right: SAFE.x, display: 'flex', alignItems: 'flex-end', gap: 26, translate: `0 ${name.length > 14 ? 70 : 0}px`}}>
        <div>
          <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 28, color: C.gold, letterSpacing: 4}}>ELO</div>
          <Shake at={62} amount={16}>
            <div style={{fontFamily: DISPLAY, fontSize: 230, lineHeight: 0.95, color: done ? dcol : C.ink, fontVariantNumeric: 'tabular-nums', textShadow: done ? `0 0 50px ${dcol}88` : 'none'}}>{Math.round(roll)}</div>
          </Shake>
        </div>
        <div style={{marginBottom: 30, padding: '10px 24px', borderRadius: 18, background: dcol, color: '#06110D', fontFamily: DISPLAY, fontSize: 84,
          opacity: interpolate(f, [60, 64], [0, 1], clamp), scale: interpolate(f, [60, 66, 72], [0.4, 1.25, 1], clamp), rotate: '-4deg'}}>
          {delta > 0 ? '+' : ''}{delta}
        </div>
      </div>
      <div style={{position: 'absolute', top: name.length > 14 ? 900 : 830, left: SAFE.x, right: SAFE.x, display: 'flex', alignItems: 'center', gap: 22, fontFamily: SANS, fontWeight: 800, color: C.ink}}>
        <span style={{fontSize: 34, color: C.muted, letterSpacing: 2}}>{upper(L.rank, p.lang)}</span>
        <span style={{fontFamily: DISPLAY, fontSize: 74}}>#{sp.rank_start}</span>
        <span style={{fontSize: 56, color: C.gold, opacity: rankIn}}>→</span>
        <span style={{fontFamily: DISPLAY, fontSize: 92, color: sp.rank_end < sp.rank_start ? C.up : sp.rank_end > sp.rank_start ? C.down : C.ink,
          opacity: rankIn, scale: interpolate(f, [70, 76, 82], [0.3, 1.3, 1], clamp)}}>#{sp.rank_end}</span>
      </div>
      <div style={{position: 'absolute', top: name.length > 14 ? 1015 : 955, left: SAFE.x, right: SAFE.x, display: 'flex', gap: 10, flexWrap: 'wrap'}}>
        {sp.coaches.map((c, i) => {
          const d = c.elo_delta;
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', borderRadius: 12, background: 'rgba(255,255,255,0.08)', border: `2px solid ${sp.line}55`,
              fontFamily: SANS, fontWeight: 800, fontSize: 28, color: C.ink, opacity: interpolate(f, [24 + i * 6, 30 + i * 6], [0, 1], clamp),
              translate: `0 ${interpolate(f, [24 + i * 6, 32 + i * 6], [20, 0], {...clamp, easing: ease})}px`}}>
              <span style={{color: C.muted, fontWeight: 600, fontSize: 22}}>{p.lang === 'tr' ? 'HOCA' : 'COACH'}</span>
              {upper(surname(c.name), 'en')}
              <span style={{color: d > 0 ? C.up : d < 0 ? C.down : C.muted}}>{d > 0 ? '+' : ''}{d}</span>
            </div>
          );
        })}
      </div>
      <div style={{position: 'absolute', top: name.length > 14 ? 1090 : 1035, left: SAFE.x}}>
        <Chart series={sp.series} color={sp.line} progress={interpolate(f, [12, 80], [0, 1], {...clamp, easing: ease})} w={W} h={name.length > 14 ? 140 : 185}
          segments={[{pts: sp.series, color: sp.line}]} />
      </div>
    </AbsoluteFill>
  );
};

export const Career: React.FC<{p: StoryProps; s: Scene}> = ({p}) => {
  const f = useCurrentFrame();
  const series = p.spells.flatMap(sp => sp.own);
  const peak = p.spells.reduce((a, b) => (b.elo_peak > a.elo_peak ? b : a));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 210, left: SAFE.x, right: SAFE.x, fontFamily: DISPLAY, fontSize: 96, lineHeight: 1.02, color: C.ink,
        opacity: interpolate(f, [0, 6], [0, 1], clamp), scale: interpolate(f, [0, 10], [1.3, 1], {...clamp, easing: ease}), transformOrigin: 'left'}}>
        {upper(p.labels.career, p.lang)}
      </div>
      <div style={{position: 'absolute', top: 480, left: SAFE.x}}>
        <Chart series={series} color={C.ink} progress={interpolate(f, [6, 70], [0, 1], {...clamp, easing: ease})} w={W} h={600}
          segments={p.spells.map(sp => ({pts: sp.own, color: sp.line}))} />
      </div>
      <div style={{position: 'absolute', top: 410, left: SAFE.x, padding: '12px 22px', borderRadius: 14, background: peak.line, color: '#06110D',
        fontFamily: SANS, fontWeight: 800, fontSize: 36, opacity: interpolate(f, [70, 76], [0, 1], clamp), scale: interpolate(f, [70, 76, 82], [0.5, 1.15, 1], clamp)}}>
        ▲ {peak.elo_peak} · {upper(peak.club_name, 'en')} {peak.peak_year}
      </div>
      <div style={{position: 'absolute', top: 1150, left: SAFE.x, right: SAFE.x, display: 'flex', flexWrap: 'wrap', gap: 12}}>
        {p.spells.map((sp, i) => (
          <div key={i} style={{display: 'flex', alignItems: 'center', gap: 10, padding: '8px 14px', borderRadius: 10, background: 'rgba(255,255,255,0.07)',
            fontFamily: SANS, fontWeight: 600, fontSize: 26, color: C.ink, opacity: interpolate(f, [10 + i * 8, 16 + i * 8], [0, 1], clamp)}}>
            <span style={{width: 16, height: 16, borderRadius: 4, background: sp.line}} />{sp.club_name.replace(/ FC$/, '')} ’{sp.year_from.slice(2)}
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const Outro: React.FC<{p: StoryProps; s: Scene}> = ({p, s}) => {
  const f = useCurrentFrame();
  const word = upper(s.big.replace(/[.!?]/g, ''), p.lang).split(' ');
  const hero = word[word.length - 1] === upper('var', p.lang) ? word[word.length - 2] : word[word.length - 1];
  const glitch = f % 9 < 2 ? 8 : 0;
  return (
    <AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', top: -140}}>
      <div style={{fontFamily: SANS, fontWeight: 800, fontSize: 44, color: C.gold, letterSpacing: 8, opacity: interpolate(f, [0, 6], [0, 1], clamp)}}>{p.lang === 'tr' ? 'SIRADA' : 'NEXT UP'}</div>
      <div style={{position: 'relative', fontFamily: DISPLAY, fontSize: 300, lineHeight: 1, color: C.ink, scale: interpolate(f, [0, 10], [2, 1], {...clamp, easing: ease})}}>
        <span style={{position: 'absolute', left: glitch, color: '#FF2D55', opacity: 0.7, mixBlendMode: 'screen'}}>{hero}</span>
        <span style={{position: 'absolute', left: -glitch, color: '#00E5FF', opacity: 0.7, mixBlendMode: 'screen'}}>{hero}</span>
        <span style={{position: 'relative'}}>{hero}?</span>
      </div>
      <div style={{marginTop: 40, padding: '20px 48px', borderRadius: 999, background: C.hot, color: '#0A0A0A', fontFamily: SANS, fontWeight: 800, fontSize: 48,
        scale: 1 + Math.sin(f / 4) * 0.04, opacity: interpolate(f, [12, 18], [0, 1], clamp)}}>{s.small}</div>
    </AbsoluteFill>
  );
};

// "Who was the coach at the peak?" - hero name, then a coach report card of Elo change.
export const CoachScene: React.FC<{p: StoryProps; s: Scene}> = ({p}) => {
  const f = useCurrentFrame();
  const pc = p.peakCoach;
  const board = [...p.coachBoard.slice(0, 4), ...p.coachBoard.slice(-2)];
  const max = Math.max(...board.map(c => Math.abs(c.elo_delta)));
  return (
    <AbsoluteFill>
      <div style={{position: 'absolute', top: 205, left: SAFE.x, fontFamily: SANS, fontWeight: 800, fontSize: 38, color: C.gold, letterSpacing: 4, opacity: interpolate(f, [0, 6], [0, 1], clamp)}}>
        {p.lang === 'tr' ? 'ZİRVE HANGİ HOCAYLA?' : 'COACH AT THE PEAK?'}
      </div>
      <Shake at={6} amount={12}>
        <div style={{position: 'absolute', top: 250, left: SAFE.x, right: SAFE.x, fontFamily: DISPLAY, fontSize: 190, lineHeight: 1, color: C.ink,
          opacity: interpolate(f, [4, 8], [0, 1], clamp), scale: interpolate(f, [4, 14], [1.6, 1], {...clamp, easing: ease}), transformOrigin: 'left center', textShadow: `0 0 50px ${C.gold}66`}}>
          {upper(surname(pc.peak_coach ?? ''), 'en')}
        </div>
      </Shake>
      <div style={{position: 'absolute', top: 465, left: SAFE.x, fontFamily: SANS, fontWeight: 600, fontSize: 40, color: C.muted, opacity: interpolate(f, [12, 18], [0, 1], clamp)}}>
        {pc.peak_coach_club} · {pc.peak_coach_years}
      </div>
      <div style={{position: 'absolute', top: 560, left: SAFE.x, fontFamily: SANS, fontWeight: 800, fontSize: 30, color: C.ink, letterSpacing: 3, opacity: interpolate(f, [20, 26], [0, 1], clamp)}}>
        {p.lang === 'tr' ? 'HOCA KARNESİ · ELO DEĞİŞİMİ' : 'COACH REPORT · ELO CHANGE'}
      </div>
      <div style={{position: 'absolute', top: 615, left: SAFE.x, right: SAFE.x, display: 'flex', flexDirection: 'column', gap: 14}}>
        {board.map((c, i) => {
          const grow = interpolate(f, [26 + i * 5, 46 + i * 5], [0, 1], {...clamp, easing: ease});
          const pos = c.elo_delta >= 0, wpx = (Math.abs(c.elo_delta) / max) * 380 * grow;
          return (
            <div key={i} style={{display: 'flex', alignItems: 'center', height: 64, opacity: interpolate(f, [24 + i * 5, 30 + i * 5], [0, 1], clamp)}}>
              <div style={{width: 330, fontFamily: SANS, fontWeight: 800, fontSize: 30, color: C.ink, whiteSpace: 'nowrap', overflow: 'hidden'}}>
                {upper(surname(c.name), 'en')} <span style={{color: C.muted, fontWeight: 600, fontSize: 22}}>{abbr(c.club_name ?? '')} ’{c.year_from.slice(2)}</span>
              </div>
              <div style={{width: 2, height: 64, background: 'rgba(255,255,255,0.25)'}} />
              <div style={{height: 40, width: wpx, background: pos ? C.up : C.down, borderRadius: 6, boxShadow: `0 0 18px ${pos ? C.up : C.down}66`}} />
              <div style={{marginLeft: 14, fontFamily: DISPLAY, fontSize: 44, color: pos ? C.up : C.down, opacity: grow}}>{pos ? '+' : ''}{c.elo_delta}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
