import React from 'react';
import type { Alien } from '../types';
import { SvgDefs } from './SVGIcons';
import { gameConfig } from '../src/config';

interface AlienSpriteProps {
  alien: Alien;
}

const StandardAlien: React.FC = () => (
    <g filter="url(#neon-glow-pink)">
        {/* Body */}
        <rect x="10" y="15" width="30" height="20" rx="5" fill="#4c0519" stroke="#ec4899" strokeWidth="2" />
        {/* Eyes */}
        <circle cx="18" cy="18" r="3" fill="#f9a8d4" />
        <circle cx="32" cy="18" r="3" fill="#f9a8d4" />
        {/* Legs */}
        <path d="M10 20 L 5 10" stroke="#ec4899" strokeWidth="2" />
        <path d="M10 30 L 5 40" stroke="#ec4899" strokeWidth="2" />
        <path d="M40 20 L 45 10" stroke="#ec4899" strokeWidth="2" />
        <path d="M40 30 L 45 40" stroke="#ec4899" strokeWidth="2" />
    </g>
);

const SwooperAlien: React.FC = () => (
    <g filter="url(#neon-glow-purple)">
        {/* Arrowhead Body */}
        <path d="M25 5 L45 30 L25 40 L5 30 Z" fill="#3b0764" stroke="#a855f7" strokeWidth="2" />
        {/* Inner detail */}
        <path d="M25 15 L35 30 L25 35 L15 30 Z" fill="#581c87" />
    </g>
);

const MinionAlien: React.FC = () => (
    <g filter="url(#neon-glow-orange)">
        <path d="M25 5 L45 45 L5 45 Z" fill="#7c2d12" stroke="#f97316" strokeWidth="3" />
    </g>
);

export const AlienSprite: React.FC<AlienSpriteProps> = ({ alien }) => {
  const { position, type, status } = alien;
  
  const isDiving = status === 'diving';
  const isDying = status === 'dying';

  const dyingClasses = isDying ? 'opacity-0 animate-hit-pop' : '';
  const transform = `translate3d(${position.x}px, ${position.y}px, 0) rotate(${isDiving ? `${gameConfig.aliens!.diving.divingRotationDeg}deg` : '0deg'})`;

  const renderAlienType = () => {
    switch(type) {
        case 'standard': return <StandardAlien />;
        case 'swooper': return <SwooperAlien />;
        case 'minion': return <MinionAlien />;
        default: return <StandardAlien />;
    }
  }

  return (
    <div
      className={`game-entity ${dyingClasses}`}
      style={{
        width: alien.size.width,
        height: alien.size.height,
        transform,
      }}
    >
      <svg viewBox="0 0 50 50" className="w-full h-full overflow-visible">
        <SvgDefs />
        <g className={isDying ? 'opacity-0' : ''}>
            {renderAlienType()}
        </g>
         {isDying && (
            <rect x="0" y="0" width="50" height="50" fill="white" />
        )}
      </svg>
    </div>
  );
};