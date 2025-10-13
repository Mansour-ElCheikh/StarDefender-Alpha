import React from 'react';
import type { Vector, PowerUpType } from '../types';
import { SvgDefs } from './SVGIcons';
import { gameConfig } from '../src/config';

interface PowerupSpriteProps {
  position: Vector;
  type: PowerUpType;
}

const ShieldIcon: React.FC = () => (
    <g filter="url(#neon-glow-cyan)">
        <path d="M 2 8 L 12 2 L 22 8 V 18 C 22 22, 12 26, 12 26 C 12 26, 2 22, 2 18 Z" fill="#083344" stroke="#06b6d4" strokeWidth="1.5" />
    </g>
);

const RapidFireIcon: React.FC = () => (
    <g filter="url(#neon-glow-orange)" transform="translate(0,2)">
        <path d="M 5 2 L 10 12 L 15 2 Z" fill="#7c2d12" stroke="#f97316" strokeWidth="1.5" />
        <path d="M 10 10 L 15 20 L 20 10 Z" fill="#7c2d12" stroke="#f97316" strokeWidth="1.5" />
    </g>
);

const SpreadShotIcon: React.FC = () => (
    <g filter="url(#neon-glow-lime)">
        <path d="M 12 2 L 15 8 L 22 8 L 16 12 L 18 19 L 12 15 L 6 19 L 8 12 L 2 8 L 9 8 Z" fill="#365314" stroke="#84cc16" strokeWidth="1.5" />
    </g>
);

const TripleShotIcon: React.FC = () => (
    <g filter="url(#neon-glow-cyan)" transform="translate(4,4)">
        <rect x="0" y="0" width="3" height="12" fill="#67e8f9" />
        <rect x="6" y="0" width="3" height="12" fill="#67e8f9" />
        <rect x="12" y="0" width="3" height="12" fill="#67e8f9" />
    </g>
);

const LaserIcon: React.FC = () => (
    <g filter="url(#neon-glow-pink)">
        <rect x="9" y="2" width="6" height="20" rx="2" fill="#f9a8d4" />
    </g>
);

const SpecialCrateIcon: React.FC = () => (
    <g filter="url(#neon-glow-yellow)">
        <rect x="2" y="5" width="20" height="14" rx="2" fill="#422006" stroke="#facc15" strokeWidth="1.5" />
        <rect x="1" y="7" width="22" height="2" fill="#713f12" stroke="#facc15" strokeWidth="0.5"/>
        <text x="12" y="16" fontFamily="Orbitron, sans-serif" fontSize="12" fill="#fef08a" textAnchor="middle" fontWeight="black">?</text>
    </g>
);


export const PowerupSprite: React.FC<PowerupSpriteProps> = ({ position, type }) => {
  const powerUpConfig = gameConfig.powerUps!;

  const renderIcon = () => {
    switch (type) {
      case 'shield': return <ShieldIcon />;
      case 'rapidFire': return <RapidFireIcon />;
      case 'spreadShot': return <SpreadShotIcon />;
      case 'tripleShot': return <TripleShotIcon />;
      case 'laser': return <LaserIcon />;
      case 'specialCrate': return <SpecialCrateIcon />;
      default: return null;
    }
  };

  return (
    <div
      className={`game-entity ${type === 'specialCrate' ? 'animate-slow-pulse' : 'animate-pulse'}`}
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        width: powerUpConfig.size,
        height: powerUpConfig.size,
      }}
    >
      <svg viewBox="0 0 24 24" className="w-full h-full overflow-visible">
        <SvgDefs />
        {renderIcon()}
      </svg>
    </div>
  );
};