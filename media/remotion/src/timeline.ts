import {FPS, TRANSITION} from './theme';
export const VOICE_LEAD = 5; // frames between a scene's cut and its narration
import type {StoryProps} from './types';
// Scene start frames on the parent timeline (transitions overlap scenes).
export function timeline(p: StoryProps) {
  let t = 0;
  return p.scenes.map((s, i) => {
    const frames = Math.round(s.seconds * FPS);
    const start = t;
    t += frames - (i < p.scenes.length - 1 ? TRANSITION : 0);
    return {scene: s, start, frames};
  });
}
export const totalFrames = (p: StoryProps) => {
  const tl = timeline(p);
  const last = tl[tl.length - 1];
  return last.start + last.frames;
};
// Word timing: spread across the scene, leaving room for the transition.
export function words(p: StoryProps) {
  return timeline(p).flatMap(({scene, start, frames}) => {
    const w = scene.text.split(/\s+/).filter(Boolean);
    // With narration, words follow the voice; otherwise they fill the scene.
    const a = start + (scene.voice ? VOICE_LEAD : 4);
    const b = scene.voice ? a + Math.round(scene.voice.seconds * FPS) : start + frames - TRANSITION - 2;
    const step = (b - a) / Math.max(1, w.length);
    return w.map((word, i) => ({word, from: Math.round(a + i * step), to: Math.round(a + (i + 1) * step), scene: scene.id}));
  });
}
