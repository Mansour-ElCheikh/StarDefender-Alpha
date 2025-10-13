import React from 'react';
import type { Player } from '../types';
import { SvgDefs } from './SVGIcons';
import { gameConfig } from '../src/config';

interface PlayerShipProps {
  player: Player;
}

const Thruster: React.FC = () => (
    <g>
        <path d="M 23 20 L 27 20 L 30 25 L 20 25 Z" fill="#f97316" className="animate-thruster-flicker" />
    </g>
)

export const PlayerShip: React.FC<PlayerShipProps> = ({ player }) => {
  const { position, isInvincible, powerUps, velocity } = player;
  const playerConfig = gameConfig.player!;
  const shieldConfig = playerConfig.shieldRing;
  
  const invincibilityClass = isInvincible ? 'opacity-50 animate-pulse' : '';
  
  return (
    <div
      className={`game-entity transition-opacity duration-200 ${invincibilityClass}`}
      style={{
        transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
        width: playerConfig.size.width,
        height: playerConfig.size.height,
      }}
    >
      <svg viewBox="0 0 50 25" className="w-full h-full overflow-visible">
        <SvgDefs />
        {powerUps.shield > 0 && Array.from({ length: powerUps.shield }).map((_, i) => (
            <circle 
              key={i}
              cx="25" 
              cy="12.5" 
              r={shieldConfig.baseRadius + i * shieldConfig.spacing} 
              fill="none" 
              stroke="#06b6d4" 
              strokeWidth={1.5} 
              strokeOpacity={shieldConfig.opacityBase + i * shieldConfig.opacityStep} 
              filter="url(#neon-glow-cyan)" 
            />
        ))}
        <g filter="url(#neon-glow-cyan)">
            {/* Thruster */}
            {Math.abs(velocity.x) > 0 && <Thruster />}
            {/* Main Body */}
            <path d="M25,2 L48,15 L48,20 L2,20 L2,15 Z" fill="#083344" stroke="#06b6d4" strokeWidth="1.5" />
            {/* Cockpit */}
            <path d="M22,8 L28,8 L32,14 L18,14 Z" fill="#0e7490" stroke="#67e8f9" strokeWidth="1" />
        </g>
      </svg>
    </div>
  );
};