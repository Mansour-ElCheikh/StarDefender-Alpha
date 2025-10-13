import React from 'react';
import { useGameStore } from '../../contexts/GameContext';

export const TouchFireButton: React.FC = () => {
  const setIsFiring = useGameStore(state => state.setIsFiring);

  const handlePress = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsFiring(true);
  };

  const handleRelease = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsFiring(false);
  };

  return (
    <button
      className="touch-only lg:hidden absolute bottom-5 left-5 w-24 h-24 bg-pink-500/30 border-4 border-pink-500/50 rounded-full z-30 flex justify-center items-center"
      onTouchStart={handlePress}
      onTouchEnd={handleRelease}
      onTouchCancel={handleRelease}
    >
      <div className="w-16 h-16 bg-pink-500/50 rounded-full" />
    </button>
  );
};