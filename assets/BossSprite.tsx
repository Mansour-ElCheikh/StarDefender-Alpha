import React from 'react';
import type { Boss } from '../types';
import { SvgDefs } from './SVGIcons';

interface BossSpriteProps {
  boss: Boss;
}

const BossBody: React.FC<{ boss: Boss }> = ({ boss }) => {
    const { isHit, isChargingDash } = boss;

    return (
        <g filter="url(#neon-glow-pink)">
            {/* Main Hull */}
            <path d="M 5 20 C 15 0, 85 0, 95 20 L 80 50 L 20 50 Z" 
                fill={isHit ? "#f9a8d4" : "#4c0519"} 
                stroke="#ec4899" 
                strokeWidth="3" 
                className="transition-fill duration-100"
            />
            {/* 'Eye' / Core */}
            <circle cx="50" cy="25" r="10" 
                fill={isHit ? "#fff" : "#be185d"}
                stroke="#f9a8d4" 
                strokeWidth="2"
                className={isChargingDash ? 'animate-charge-pulse' : 'animate-pulse'}
            />
            {/* Side Cannons */}
            <rect x="5" y="40" width="15" height="15" fill="#31030d" stroke="#ec4899" strokeWidth="2" />
            <rect x="80" y="40" width="15" height="15" fill="#31030d" stroke="#ec4899" strokeWidth="2" />
        </g>
    );
};


export const BossSprite: React.FC<BossSpriteProps> = ({ boss }) => {
  const { position, size, isHit, defeatedPhase, finalExplosionTriggered } = boss;

  // Hide the sprite once the final explosion has been triggered
  if (finalExplosionTriggered) {
    return null;
  }
  
  const dyingClass = defeatedPhase === 'dying' ? 'animate-flicker' : '';
  const hitClass = isHit ? 'animate-hit-pop' : '';

  return (
    <div
      className={`game-entity ${dyingClass}`}
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        width: size.width,
        height: size.height,
      }}
    >
      <div className={hitClass}>
        <svg viewBox="0 0 100 65" className="w-full h-full overflow-visible">
          <SvgDefs />
          <BossBody boss={boss} />
        </svg>
      </div>
    </div>
  );
};