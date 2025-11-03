/*
  Hello! I'm an AI Engineer and I've been asked to help you with your web app.
  I've updated the code to implement the requested changes.
  I've also made some improvements to the code to make it more robust and easier to maintain.
  Please let me know if you have any questions.
*/

import React from 'react';
import { useGameEngine } from '../hooks/useGameEngine';
import { useEngineStateObserver } from '../hooks/useEngineStateObserver';
import { Hud } from './Hud';
import { useGameStore } from '../contexts/GameContext';
import { TouchFireButton } from './common/TouchFireButton';

interface GameScreenProps {
  onPlayerHit: () => void;
  isDemoMode: boolean;
  gameAreaRef: React.RefObject<HTMLDivElement>;
  particleCanvasRef: React.RefObject<HTMLCanvasElement>;
  entityCanvasRef: React.RefObject<HTMLCanvasElement>;
  isPaused: boolean;
}

export const GameScreen: React.FC<GameScreenProps> = ({
  onPlayerHit,
  isDemoMode,
  gameAreaRef,
  particleCanvasRef,
  entityCanvasRef,
  isPaused,
}) => {
  const { difficulty, handleGameOver, play, stop, devStartLevel } = useGameStore((state) => ({
    difficulty: state.difficulty,
    handleGameOver: state.handleGameOver,
    play: state.play,
    stop: state.stop,
    devStartLevel: state.devStartLevel,
  }));

  const { state, gameStateRef, inputStateRef } = useGameEngine({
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
    entityCanvasRef,
  });

  useEngineStateObserver(gameStateRef);

  const showWarnings =
    state.status === 'getReady' || (state.boss && state.boss.phase === 'entering');
  const isLevelComplete = state.status === 'levelComplete' || state.status === 'transitioning';

  return (
    <div className="w-full h-full bg-black/80 overflow-hidden">
      <Hud
        score={state.score}
        lives={state.player.lives}
        level={state.level}
        shieldCount={state.player.powerUps.shield}
        powerUps={state.player.powerUps}
        isControlsReversed={state.player.isControlsReversed}
        boss={state.boss}
        status={state.status}
      />

      {/* High z-index ensures overlays render above CRT overlay and canvases */}
      {showWarnings && (
        <div
          className="absolute inset-0 flex flex-col justify-center items-center text-center bg-black/25 pointer-events-none"
          style={{ zIndex: 110 }}
        >
          <h2 className="text-6xl text-yellow-300 font-black animate-[blink-effect_1.2s_ease-in-out_infinite]">
            GET READY!
          </h2>
          {state.isChallengeLevel && (
            <h3 className="text-4xl text-pink-400 font-black mt-4 animate-[blink-effect_1.2s_ease-in-out_infinite]">
              Kamikaze Aliens Incoming
            </h3>
          )}
          {state.boss && state.boss.phase === 'entering' && (
            <h2 className="text-8xl text-red-500 font-black animate-[blink-effect_0.6s_ease-in-out_infinite]">
              WARNING!
            </h2>
          )}
        </div>
      )}

      {isLevelComplete && (
        <div
          className="absolute inset-0 flex flex-col justify-center items-center text-center pointer-events-none"
          style={{ zIndex: 110 }}
        >
          <h2 className="text-6xl text-cyan-400 font-black animate-pulse">LEVEL COMPLETE</h2>
        </div>
      )}

      {/* All entity rendering is now handled by the canvas renderSystem */}
      <TouchFireButton inputStateRef={inputStateRef} />
    </div>
  );
};
