import React from 'react';
import {Composition} from 'remotion';
import {ShootingStarMG60s} from './ShootingStarMG60s';
import {ShootingStarCover} from './ShootingStarCover';

export const RemotionRoot: React.FC = () => {
  return (
    <>
      {/* EP.03 射击之星 · 60s MG 正片：18 块 × 100 帧 = 1800 帧，1080×1920 / 30fps */}
      <Composition
        id="ShootingStarMG60s"
        component={ShootingStarMG60s}
        durationInFrames={1800}
        fps={30}
        width={1080}
        height={1920}
      />
      {/* EP.03 射击之星 · 3:4 封面（1080×1440 still） */}
      <Composition
        id="ShootingStarCover"
        component={ShootingStarCover}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1440}
      />
    </>
  );
};
