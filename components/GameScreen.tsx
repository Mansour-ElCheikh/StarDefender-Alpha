
import React, { useEffect } from 'react';
import { useGameEngine } from '../hooks/useGameEngine';
import { PlayerShip } from '../assets/PlayerShip';
import { AlienSprite } from '../assets/AlienSprite';
import { BossSprite } from '../assets/BossSprite';
import { UfoSprite } from '../assets/UfoSprite';
import { PowerupSprite } from '../assets/PowerupSprite';
import { Hud } from './Hud';
import { useGameStore } from '../contexts/GameContext';
import { TouchFireButton } from './common/TouchFireButton';

const LASER_BEAM_OPACITY = {
    ACTIVE: 'opacity-80',
    INACTIVE: 'opacity-20'
};

interface GameScreenProps {
  onPlayerHit: () => void;
  isDemoMode: boolean;
  gameAreaRef: React.RefObject<HTMLDivElement>;
  particleCanvasRef: React.RefObject<HTMLCanvasElement>;
  isPaused: boolean;
}

export const GameScreen: React.FC<GameScreenProps> = ({ 
  onPlayerHit, 
  isDemoMode, 
  gameAreaRef, 
  particleCanvasRef,
  isPaused,
}) => {
  const { difficulty, handleGameOver, play, stop, devStartLevel } = useGameStore(state => ({
    difficulty: state.difficulty,
    handleGameOver: state.handleGameOver,
    play: state.play,
    stop: state.stop,
    devStartLevel: state.devStartLevel,
  }));

  const { state } = useGameEngine({
    isPaused,
    difficulty,
    onGameOver: handleGameOver,
    playSound: play,
    stopSound: stop,
    onPlayerHit,
    isDemoMode,
    gameAreaRef,
    startLevel: devStartLevel,
    particleCanvasRef,
  });

  const showEntities = state.status === 'playing' || state.status === 'getReady' || state.status === 'bossBattle';
  const showWarnings = state.status === 'getReady' || (state.boss && state.boss.phase === 'entering');
  const isGetReady = state.status === 'getReady';

  return (
    <div className="relative w-full h-full bg-black/80 overflow-hidden">
      <Hud 
        score={state.score} 
        lives={state.player.lives} 
        level={state.level} 
        shieldCount={state.player.powerUps.shield} 
        powerUps={state.player.powerUps}
        boss={state.boss}
        status={state.status}
      />
      
      {showWarnings && (
        <div className="absolute inset-0 flex flex-col justify-center items-center text-center z-30">
          <h2 className="text-6xl text-yellow-300 font-black animate-get-ready-pulse">GET READY!</h2>
          {state.isChallengeLevel && <h3 className="text-4xl text-pink-400 font-black animate-pulse mt-4">Kamikaze Aliens Incoming</h3>}
          {state.boss && state.boss.phase === 'entering' && <h2 className="text-8xl text-red-500 font-black animate-flicker">WARNING!</h2>}
        </div>
      )}

      {showEntities && (
        <>
          <PlayerShip player={state.player} />

          {state.boss && <BossSprite boss={state.boss} />}

          {state.aliens.map(alien => (
            <AlienSprite 
              key={alien.id} 
              alien={alien}
            />
          ))}

          {state.ufo && <UfoSprite position={state.ufo.position} />}

          {state.powerUps.map(powerUp => (
            <PowerupSprite key={powerUp.id} position={powerUp.position} type={powerUp.type} />
          ))}

          {state.laserBeam && (
              <div className={`absolute top-0 left-0 bg-pink-400 shadow-[0_0_15px_5px_#ec4899] transition-opacity duration-200 ${isGetReady ? LASER_BEAM_OPACITY.INACTIVE : LASER_BEAM_OPACITY.ACTIVE}`}
                  style={{
                      transform: `translate3d(${state.laserBeam.position.x}px, ${state.laserBeam.position.y}px, 0)`,
                      width: state.laserBeam.size.width,
                      height: state.laserBeam.size.height,
                  }}
              />
          )}
        </>
      )}
      <TouchFireButton />
    </div>
  );
};
