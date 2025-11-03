import React, { useState, useEffect } from 'react';
import { PlayerLifeIcon } from '../assets/PlayerLifeIcon';
import type { PowerUpState, Boss, GameEngineState, Player } from '../types';
import { SvgDefs } from '../assets/SVGIcons';
import { gameConfig } from '../src/config';

type TimedPowerUp = 'rapidFire' | 'spreadShot' | 'tripleShot' | 'laser';

// --- Icon Components ---
const ShieldIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="w-full h-full">
    <path
      d="M12 2.5 L3.5 8.5 V15.5 C3.5 19.64 7.21 21.5 12 21.5 C16.79 21.5 20.5 19.64 20.5 15.5 V8.5 L12 2.5 Z"
      fill="none"
      stroke="#06b6d4"
      strokeWidth="2"
    />
  </svg>
);
const RapidFireIcon: React.FC = () => (
  <g filter="url(#neon-glow-orange)" transform="translate(0,2)">
    <path d="M 5 2 L 10 12 L 15 2 Z" fill="#7c2d12" stroke="#f97316" strokeWidth="1.5" />
    <path d="M 10 10 L 15 20 L 20 10 Z" fill="#7c2d12" stroke="#f97316" strokeWidth="1.5" />
  </g>
);
const SpreadShotIcon: React.FC = () => (
  <g filter="url(#neon-glow-lime)">
    <path
      d="M 12 2 L 15 8 L 22 8 L 16 12 L 18 19 L 12 15 L 6 19 L 8 12 L 2 8 L 9 8 Z"
      fill="#365314"
      stroke="#84cc16"
      strokeWidth="1.5"
    />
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

const powerUpIcons: Record<TimedPowerUp, React.FC> = {
  rapidFire: RapidFireIcon,
  spreadShot: SpreadShotIcon,
  tripleShot: TripleShotIcon,
  laser: LaserIcon,
};

// --- PowerUp Indicator Component ---

interface PowerUpIndicatorProps {
  type: TimedPowerUp;
  remainingTime: number;
  maxTime: number;
}
const PowerUpIndicator: React.FC<PowerUpIndicatorProps> = ({ type, remainingTime, maxTime }) => {
  const percentage = maxTime > 0 ? Math.max(0, (remainingTime / maxTime) * 100) : 0;
  const Icon = powerUpIcons[type];

  if (!Icon || percentage <= 0) return null;

  return (
    <div className="flex items-center space-x-2">
      <div className="w-6 h-6">
        <svg viewBox="0 0 24 24" className="w-full h-full overflow-visible">
          <Icon />
        </svg>
      </div>
      <div className="w-16 h-2 bg-black/50 border border-purple-500/50 rounded-sm overflow-hidden">
        <div className="h-full bg-yellow-400" style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
};

// --- Main HUD Component ---

interface HudProps {
  score: number;
  lives: number;
  level: number;
  shieldCount: number;
  powerUps: PowerUpState;
  isControlsReversed: boolean;
  boss: Boss | null;
  status: GameEngineState['status'];
}

export const Hud: React.FC<HudProps> = ({
  score,
  lives,
  level,
  shieldCount,
  powerUps,
  isControlsReversed,
  boss,
  status,
}) => {
  const activeTimedPowerUps: PowerUpIndicatorProps[] = (
    ['rapidFire', 'spreadShot', 'tripleShot', 'laser'] as const
  )
    .map((type) => {
      const remainingTime = powerUps[`${type}Timer`];
      const maxTime = powerUps[`${type}Max`];
      return { type, remainingTime, maxTime };
    })
    .filter((p) => p.remainingTime > 0 && p.maxTime > 0);

  const hasStatusIndicators = shieldCount > 0 || activeTimedPowerUps.length > 0;

  const bossHealthPercentage = boss ? Math.max(0, (boss.health / boss.maxHealth) * 100) : 0;
  const scorePadding = gameConfig.ui!.scorePadding;

  return (
    // Wrapper container with high z-index to ensure HUD renders above canvases and CRT overlay
    <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 100 }}>
      <svg className="w-0 h-0 absolute">
        <SvgDefs />
      </svg>
      <header className="absolute top-0 left-0 right-0 p-2 text-white flex justify-between items-center text-2xl font-black pointer-events-none bg-black/20 border-b-2 border-purple-500/30">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <span className="text-cyan-400 mr-2">LIVES:</span>
            {Array.from({ length: lives }).map((_, i) => (
              <PlayerLifeIcon key={i} />
            ))}
          </div>

          {hasStatusIndicators && (
            <div className="flex items-center space-x-4 border-l-2 border-purple-500/30 pl-4">
              {shieldCount > 0 && (
                <div className="flex items-center space-x-2">
                  <div className="w-6 h-6 text-cyan-400">
                    <ShieldIcon />
                  </div>
                  <span className="text-cyan-400">x{shieldCount}</span>
                </div>
              )}
              {activeTimedPowerUps.map((p) => (
                <PowerUpIndicator
                  key={p.type}
                  type={p.type}
                  remainingTime={p.remainingTime}
                  maxTime={p.maxTime}
                />
              ))}
            </div>
          )}
        </div>

        <div className="text-cyan-400 text-glow font-mono">
          {score.toString().padStart(scorePadding, '0')}
        </div>

        <div className="text-pink-400">LEVEL: {level}</div>
      </header>

      {isControlsReversed && (
        <div className="absolute bottom-4 left-0 right-0 text-center text-4xl font-black text-red-500 animate-[blink-effect_0.8s_ease-in-out_infinite] pointer-events-none">
          CONTROLS REVERSED
        </div>
      )}

      {boss && boss.phase !== 'entering' && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 w-1/2 p-1 border-2 border-pink-500 bg-black/50 pointer-events-none">
          <div
            className="h-4 bg-gradient-to-r from-red-500 via-pink-500 to-purple-600 transition-all duration-200 ease-linear"
            style={{ width: `${bossHealthPercentage}%` }}
          />
          <div className="absolute inset-0 flex justify-center items-center">
            <span className="font-black text-white text-sm tracking-widest text-glow-pink">
              BOSS
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
