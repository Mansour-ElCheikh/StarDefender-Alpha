import React from 'react';
import type { Vector } from '../types';
import { SvgDefs } from './SVGIcons';
import { gameConfig } from '../src/config';

interface UfoSpriteProps {
  position: Vector;
}

export const UfoSprite: React.FC<UfoSpriteProps> = ({ position }) => {
  const ufoConfig = gameConfig.ufo!;

  return (
    <div
      className="game-entity"
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        width: ufoConfig.size.width,
        height: ufoConfig.size.height,
      }}
    >
      <svg viewBox="0 0 100 50" className="w-full h-full overflow-visible">
        <SvgDefs />
        <g filter="url(#neon-glow-pink)">
            <path d="M 10 25 Q 50 0 90 25 L 70 45 L 30 45 Z" fill="#4c0519" stroke="#ec4899" strokeWidth="3" />
            <circle cx="30" cy="25" r="5" fill="#f9a8d4" />
            <circle cx="50" cy="25" r="5" fill="#f9a8d4" />
            <circle cx="70" cy="25" r="5" fill="#f9a8d4" />
        </g>
      </svg>
    </div>
  );
};