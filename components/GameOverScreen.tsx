import React, { useState, useEffect, useRef } from 'react';
import { ArcadeButton } from './common/ArcadeButton';
import { useGameStore } from '../contexts/GameContext';
import { LEADERBOARD_SIZE, DEMO_GAME_OVER_DURATION } from '../constants';

const MAX_PLAYER_NAME_LENGTH = 10;

interface GameOverScreenProps {
  isDemoMode?: boolean;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({ isDemoMode = false }) => {
  const { 
    lastScore, 
    leaderboardState, 
    startGame, 
    backToIntro, 
    addNewHighScore 
  } = useGameStore(state => ({
    lastScore: state.lastScore,
    leaderboardState: state.leaderboardState,
    startGame: state.startGame,
    backToIntro: state.backToIntro,
    addNewHighScore: state.addNewHighScore,
  }));
  
  const highScores = leaderboardState.scores;
  const score = lastScore ?? 0;
  const [name, setName] = useState('');
  const [isNewHighScore, setIsNewHighScore] = useState(false);
  const [scoreSubmitted, setScoreSubmitted] = useState(false);
  const demoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isDemoMode) {
      demoTimerRef.current = window.setTimeout(() => {
        backToIntro();
      }, DEMO_GAME_OVER_DURATION);
    } else {
      // Check against the fetched scores, but only if they are not loading and there's no error
      if (!leaderboardState.isLoading && !leaderboardState.error) {
        if (highScores.length < LEADERBOARD_SIZE || score > (highScores[highScores.length - 1]?.score ?? 0)) {
          setIsNewHighScore(true);
        }
      }
    }
    return () => {
      if (demoTimerRef.current) {
        clearTimeout(demoTimerRef.current);
      }
    };
  }, [isDemoMode, score, highScores, backToIntro, leaderboardState.isLoading, leaderboardState.error]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      addNewHighScore(name.trim());
      setScoreSubmitted(true);
    }
  };
  
  const handleSkip = () => {
    setIsNewHighScore(false);
    setScoreSubmitted(true);
  }

  return (
    <div className="w-full h-full flex flex-col justify-center items-center text-white p-8 bg-black/80 z-10">
      <h1 className="text-9xl font-black text-center text-pink-500 text-glow-pink mb-4 animate-pulse">GAME OVER</h1>
      <p className="text-5xl text-cyan-400 mb-8 font-mono">SCORE: {score}</p>

      {isDemoMode && (
          <p className="text-2xl text-yellow-300 animate-pulse mt-8">DEMO COMPLETE</p>
      )}

      {!isDemoMode && isNewHighScore && !scoreSubmitted && (
        <div className="flex flex-col items-center mb-8 animate-fade-in-up">
          <form onSubmit={handleSubmit} className="flex flex-col items-center">
            <label htmlFor="playerNameInput" className="text-3xl text-glow-yellow text-yellow-300 mb-4 animate-blink">NEW HIGH SCORE!</label>
            <input
              id="playerNameInput"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={MAX_PLAYER_NAME_LENGTH}
              className="w-80 bg-transparent border-4 border-purple-500 text-center text-3xl p-2 text-white focus:outline-none focus:border-pink-500 font-mono tracking-widest"
              placeholder="_ _ _"
              autoFocus
            />
            <button type="submit" className="mt-4 px-8 py-2 bg-pink-500 text-black font-bold text-xl hover:bg-pink-600 transition-colors border-2 border-black">
              SUBMIT
            </button>
          </form>
          <button
            type="button"
            onClick={handleSkip}
            className="mt-4 text-purple-300 hover:text-white transition-colors"
          >
            Skip
          </button>
        </div>
      )}

      {!isDemoMode && (scoreSubmitted || !isNewHighScore) && (
         <div className="grid grid-cols-2 gap-6 animate-fade-in-up w-full max-w-md">
            <ArcadeButton onClick={() => startGame({ difficulty: 'medium' })} primary className="text-xl px-6 py-3">
                PLAY AGAIN
            </ArcadeButton>
             <ArcadeButton 
                onClick={backToIntro} 
                className="text-xl px-6 py-3 border-purple-400 text-purple-400 hover:bg-purple-400"
              >
                MAIN MENU
            </ArcadeButton>
         </div>
      )}
    </div>
  );
};