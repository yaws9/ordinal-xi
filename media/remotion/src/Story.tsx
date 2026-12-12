import React from 'react';
import {AbsoluteFill, Sequence, staticFile, useCurrentFrame, CalculateMetadataFunction} from 'remotion';
import {Audio} from '@remotion/media';
import {TransitionSeries, linearTiming} from '@remotion/transitions';
import {slide} from '@remotion/transitions/slide';
import {Background, Captions, Progress} from './components';
import {Career, CoachScene, Hook, Outro, SpellScene} from './scenes';
import {C, TRANSITION, fontsReady} from './theme';
import {timeline, totalFrames, VOICE_LEAD} from './timeline';
import type {StoryProps} from './types';

export const calculateMetadata: CalculateMetadataFunction<StoryProps> = async ({props}) => {
  await fontsReady;
  return {durationInFrames: totalFrames(props)};
};

const duck = (p: StoryProps) => (p.scenes.some(s => s.voice) ? 0.45 : 1);
const Scene: React.FC<{p: StoryProps; i: number}> = ({p, i}) => {
  const s = p.scenes[i];
  if (s.type === 'spell') return <SpellScene p={p} s={s} />;
  if (s.type === 'career') return <Career p={p} s={s} />;
  if (s.type === 'coach') return <CoachScene p={p} s={s} />;
  return i === 0 ? <Hook p={p} s={s} /> : <Outro p={p} s={s} />;
};

const ClubBackground: React.FC<{p: StoryProps}> = ({p}) => {
  const f = useCurrentFrame();
  const cur = timeline(p).filter(t => t.start <= f).pop();
  const sp = cur?.scene.type === 'spell' ? p.spells[(cur.scene.spell ?? 1) - 1] : null;
  return <Background color={sp?.line ?? C.gold} seed={cur ? p.scenes.indexOf(cur.scene) : 0} />;
};

export const Story: React.FC<StoryProps> = (p) => {
  const tl = timeline(p);
  const dirs = ['from-right', 'from-bottom', 'from-left', 'from-top'] as const;
  return (
    <AbsoluteFill style={{backgroundColor: C.bg}}>
      <ClubBackground p={p} />
      <TransitionSeries>
        {tl.flatMap(({frames}, i) => [
          <TransitionSeries.Sequence key={`s${i}`} name={p.scenes[i].id} durationInFrames={frames}><Scene p={p} i={i} /></TransitionSeries.Sequence>,
          ...(i < tl.length - 1 ? [<TransitionSeries.Transition key={`t${i}`} presentation={slide({direction: dirs[i % 4]})} timing={linearTiming({durationInFrames: TRANSITION})} />] : []),
        ])}
      </TransitionSeries>
      <Progress p={p} />
      <Captions p={p} />
      {tl.map(({start, scene, frames}, i) => (
        <React.Fragment key={i}>
          {scene.voice && <Sequence from={start + VOICE_LEAD} durationInFrames={frames}><Audio src={staticFile(scene.voice.src)} volume={1} /></Sequence>}
          {i > 0 && <Sequence from={start - 4} durationInFrames={20}><Audio src={staticFile('sfx/whoosh.wav')} volume={0.55 * duck(p)} /></Sequence>}
          {(i === 0 || scene.type === 'spell' || scene.type === 'coach') && <Sequence from={start + 2} durationInFrames={25}><Audio src={staticFile('sfx/impact.wav')} volume={0.7 * duck(p)} /></Sequence>}
          {scene.type === 'spell' && <Sequence from={start + 60} durationInFrames={25}><Audio src={staticFile('sfx/impact.wav')} volume={0.5 * duck(p)} /></Sequence>}
          {scene.type === 'spell' && <Sequence from={start + 72} durationInFrames={10}><Audio src={staticFile('sfx/ding.wav')} volume={0.35 * duck(p)} /></Sequence>}
          {i === tl.length - 1 && <Sequence from={start + 10} durationInFrames={10}><Audio src={staticFile('sfx/ding.wav')} volume={0.5} /></Sequence>}
        </React.Fragment>
      ))}
    </AbsoluteFill>
  );
};
