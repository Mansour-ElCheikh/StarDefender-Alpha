import React, { useEffect, useRef } from 'react';
import type { GameEngineState, GameState } from '../types';
import { useGameStore } from '../contexts/GameContext';

export const useEngineStateObserver = (gameStateRef: React.RefObject<GameEngineState>) => {
  const animationFrameId = useRef<number | null>(null);

  useEffect(() => {
    // This function will run in its own requestAnimationFrame loop.
    const observeLoop = () => {
      if (gameStateRef.current) {
        const currentEngineStatus = gameStateRef.current.status as GameState;
        const currentGlobalStatus = useGameStore.getState().gameState;

        // If the engine's status has changed and the global store is out of sync,
        // dispatch an action to update the global store.
        if (currentEngineStatus !== currentGlobalStatus) {
          useGameStore.getState().setGameState(currentEngineStatus);
        }
      }
      animationFrameId.current = requestAnimationFrame(observeLoop);
    };

    // Start the observer loop.
    animationFrameId.current = requestAnimationFrame(observeLoop);

    // Cleanup function to cancel the animation frame when the component unmounts.
    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
    };
  }, [gameStateRef]); // Rerun the effect if the ref object itself changes.
};
