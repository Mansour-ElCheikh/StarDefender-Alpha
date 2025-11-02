import React, { useState, useEffect, useRef } from 'react';
import { ArcadeButton } from './common/ArcadeButton';
import { useGameStore } from '../contexts/GameContext';
import { gameConfig } from '../src/config';

interface GameOverScreenProps {
  isDemoMode?: boolean;
}

export const GameOverScreen: React.FC<GameOverScreenProps> = ({ isDemoMode = false }) => {
  const { lastScore, leaderboardState, startGame, backToIntro, addNewHighScore, play, difficulty } =
    useGameStore((state) => ({
      lastScore: state.lastScore,
      leaderboardState: state.leaderboardState,
      startGame: state.startGame,
      backToIntro: state.backToIntro,
      addNewHighScore: state.addNewHighScore,
      play: state.play,
      difficulty: state.difficulty,
    }));

  const highScores = leaderboardState.scores;
  const score = lastScore ?? 0;
  const [name, setName] = useState('');
  const [isNewHighScore, setIsNewHighScore] = useState(false);
  const [scoreSubmitted, setScoreSubmitted] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const demoTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (isDemoMode) {
      demoTimerRef.current = window.setTimeout(() => {
        backToIntro();
      }, gameConfig.gameplay!.demoGameOverDuration);
    } else {
      // Check against the fetched scores, but only if they are not loading and there's no error
      if (!leaderboardState.isLoading && !leaderboardState.error) {
        if (
          highScores.length < gameConfig.gameplay!.leaderboardSize ||
          score > (highScores[highScores.length - 1]?.score ?? 0)
        ) {
          setIsNewHighScore(true);
        }
      }
    }
    return () => {
      if (demoTimerRef.current) {
        clearTimeout(demoTimerRef.current);
      }
    };
  }, [
    isDemoMode,
    score,
    highScores,
    backToIntro,
    leaderboardState.isLoading,
    leaderboardState.error,
  ]);

  // FIX: Extracted logic to a separate function to match ArcadeButton's onClick signature.
  const handleScoreSubmit = () => {
    if (name.trim()) {
      addNewHighScore(name.trim());
      setScoreSubmitted(true);
      setWarning(null);
    } else {
      setWarning('Please enter a name!');
      play('select');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleScoreSubmit();
  };

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value);
    if (warning) {
      setWarning(null);
    }
  };

  const handleSkip = () => {
    play('select');
    setIsNewHighScore(false);
    setScoreSubmitted(true);
  };

  return (
    <div className="w-full h-full flex flex-col justify-center items-center text-white p-8 bg-black/80 z-10">
      <h1 className="text-9xl font-black text-center text-pink-500 text-glow-pink mb-4 animate-pulse">
        GAME OVER
      </h1>
      <p className="text-5xl text-cyan-400 mb-8 font-mono">SCORE: {score}</p>

      {isDemoMode && <p className="text-2xl text-yellow-300 animate-pulse mt-8">DEMO COMPLETE</p>}

      {!isDemoMode && isNewHighScore && !scoreSubmitted && (
        <div className="w-full max-w-sm flex flex-col items-center mb-8 animate-fade-in-up">
          <form onSubmit={handleSubmit} className="w-full flex flex-col items-center">
            <label
              htmlFor="playerNameInput"
              className="text-3xl text-glow-yellow text-yellow-300 mb-4 animate-blink"
            >
              NEW HIGH SCORE!
            </label>
            <input
              id="playerNameInput"
              type="text"
              value={name}
              onChange={handleNameChange}
              maxLength={gameConfig.gameplay!.maxPlayerNameLength}
              className="w-full bg-transparent border-4 border-purple-500 text-center text-3xl p-2 text-white focus:outline-none focus:border-pink-500 font-mono tracking-widest"
              placeholder="_ _ _"
              autoFocus
            />
            {warning && <p className="text-red-500 mt-2 text-lg">{warning}</p>}
            <div className="w-full mt-4 flex space-x-4">
              <ArcadeButton onClick={handleSkip} className="text-lg py-2">
                SKIP
              </ArcadeButton>
              <ArcadeButton onClick={handleScoreSubmit} primary className="text-lg py-2">
                SUBMIT
              </ArcadeButton>
            </div>
          </form>
        </div>
      )}

      {!isDemoMode && (!isNewHighScore || scoreSubmitted) && (
        <div className="w-full max-w-sm flex flex-col items-center space-y-4 animate-fade-in-up">
          {leaderboardState.isLoading && (
            <p className="text-yellow-300 animate-pulse">UPDATING LEADERBOARD...</p>
          )}
          <ArcadeButton
            onClick={() => startGame({ difficulty })}
            primary
            disabled={leaderboardState.isLoading}
          >
            Restart
          </ArcadeButton>
          <ArcadeButton onClick={backToIntro} disabled={leaderboardState.isLoading}>
            Main Menu
          </ArcadeButton>
        </div>
      )}
    </div>
  );
};
