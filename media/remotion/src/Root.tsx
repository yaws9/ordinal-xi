import React from 'react';
import {Composition, staticFile} from 'remotion';
import {Story, calculateMetadata} from './Story';
import type {StoryProps} from './types';
import sample from '../public/props/sample.json';

export const RemotionRoot: React.FC = () => (
  <Composition id="Story" component={Story} width={1080} height={1920} fps={30} durationInFrames={300}
    defaultProps={sample as unknown as StoryProps} calculateMetadata={calculateMetadata} />
);
