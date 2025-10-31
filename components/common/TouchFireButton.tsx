import React from 'react';
import type { InputState } from '../../types';

interface TouchFireButtonProps {
    inputStateRef: React.RefObject<InputState>;
}

export const TouchFireButton: React.FC<TouchFireButtonProps> = ({ inputStateRef }) => {

  const handlePress = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (inputStateRef.current) {
        inputStateRef.current.isFiring = true;
    }
  };

  const handleRelease = (e: React.TouchEvent<HTMLButtonElement>) => {
    e.preventDefault();
    if (inputStateRef.current) {
        inputStateRef.current.isFiring = false;
    }
  };

  return (
    <button
      className="touch-only lg:hidden absolute bottom-5 left-5 w-24 h-24 bg-pink-500/30 border-4 border-pink-500/50 rounded-full z-30 flex justify-center items-center"
      onTouchStart={handlePress}
      onTouchEnd={handleRelease}
      onTouchCancel={handleRelease}
      aria-label="Fire weapon"
    >
      <div className="w-16 h-16 bg-pink-500/50 rounded-full" />
    </button>
  );
};