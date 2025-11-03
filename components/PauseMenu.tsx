import React, { useEffect } from 'react';
import { useGameStore } from '../contexts/GameContext';
import { ArcadeButton } from './common/ArcadeButton';

export const PauseMenu: React.FC = () => {
  const { backToIntro, play } = useGameStore((state) => ({
    backToIntro: state.backToIntro,
    play: state.play,
  }));

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        play('select');
        backToIntro();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [backToIntro, play]);

  return (
    <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col justify-center items-center z-50">
      <h1 className="text-7xl font-bold text-pink-500 text-glow animate-pulse">PAUSED</h1>
      <p className="mt-4 mb-8 text-xl text-cyan-400">Press ESC to resume</p>
      <div className="w-64">
        <ArcadeButton
          onClick={backToIntro}
          className="text-xl border-purple-400 text-purple-400 hover:bg-purple-400 ring-2 ring-yellow-400"
        >
          Main Menu (Enter)
        </ArcadeButton>
      </div>
    </div>
  );
};
