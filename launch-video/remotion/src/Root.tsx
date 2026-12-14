import React from 'react';
import {Composition, AbsoluteFill, getInputProps} from 'remotion';
const FPS = Number((getInputProps() as any).fps || 60);
import {Main} from './Main';
import {TOTAL} from './edl';
import {AppWindow} from './cards';
import {globalCss} from './styles';

const Screen: React.FC = () => (
  <AbsoluteFill style={{background: '#fff'}}>
    <style>{globalCss()}</style>
    <AppWindow w={1440} h={900} />
  </AbsoluteFill>
);

export const Root: React.FC = () => (
  <>
    <Composition id="YuneLaunch" component={Main} durationInFrames={Math.round(TOTAL * FPS)} fps={FPS} width={1920} height={1080} />
    <Composition id="Screen" component={Screen} durationInFrames={1} fps={60} width={1440} height={900} />
  </>
);
