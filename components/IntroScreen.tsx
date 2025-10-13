import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Difficulty, HighScore } from '../types';
import { ArcadeButton } from './common/ArcadeButton';
import { useGameStore } from '../contexts/GameContext';
import { DEMO_MODE_IDLE_TIME } from '../constants';

const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

const TITLE_CHAR_ANIMATION_DELAY = 50;
const TITLE_CHAR_ANIMATION_DURATION_S = 0.8;
const INTRO_3D_PERSPECTIVE = '500px';
const INTRO_ANIM_DELAY_1 = 500;
const INTRO_ANIM_DELAY_2 = 600;
const INTRO_ANIM_DELAY_3 = 700;
const INTRO_ANIM_DELAY_4 = 800;
const INTRO_ANIM_DELAY_5 = 900;
const INTRO_ANIM_DELAY_6 = 1200;
const APP_CREDIT_LINE1 = "Vibecoded with L";
const APP_CREDIT_LINE2 = "© PIXEL PULSE";

const DecorativeBorder: React.FC = React.memo(() => (
    <>
      <div className="absolute top-4 left-4 right-4 h-8 border-t-4 border-x-4 border-pink-500"></div>
      <div className="absolute bottom-4 left-4 right-4 h-8 border-b-4 border-x-4 border-pink-500"></div>
      <div className="absolute top-12 bottom-12 left-4 w-8 border-l-4 border-y-4 border-cyan-500"></div>
      <div className="absolute top-12 bottom-12 right-4 w-8 border-r-4 border-y-4 border-cyan-500"></div>
    </>
));

const MainView = React.memo(({
    selectedDifficulty,
    onDifficultyChange,
    onStart,
    onShowScores,
    onShowControls
}: {
    selectedDifficulty: Difficulty;
    onDifficultyChange: (d: Difficulty) => void;
    onStart: () => void;
    onShowScores: () => void;
    onShowControls: () => void;
}) => (
    <div className="flex flex-col items-center animate-fade-in-up w-full max-w-lg">
       <h1 className="text-7xl font-black text-center mb-6 leading-tight" style={{ perspective: INTRO_3D_PERSPECTIVE }}>
         <span className="block text-cyan-400 text-glow">
           {'STAR'.split('').map((char, i) => (
              <span key={i} className="title-char" style={{ animationDelay: `${i * TITLE_CHAR_ANIMATION_DELAY}ms`, animationDuration: `${TITLE_CHAR_ANIMATION_DURATION_S}s` }}>{char}</span>
           ))}
         </span>
         <span className="block text-pink-500 text-glow-pink">
           {'DEFENDER'.split('').map((char, i) => (
              <span key={i} className="title-char" style={{ animationDelay: `${(i + 4) * TITLE_CHAR_ANIMATION_DELAY}ms`, animationDuration: `${TITLE_CHAR_ANIMATION_DURATION_S}s` }}>{char}</span>
           ))}
         </span>
       </h1>

      <p className="text-yellow-300 text-glow-yellow text-2xl mb-2 tracking-widest animate-fade-in-up animate-slow-pulse" style={{ animationDelay: `${INTRO_ANIM_DELAY_1}ms`}}>
        SELECT DIFFICULTY
      </p>
      <p className="text-purple-300 text-xs tracking-widest mb-8 animate-fade-in-up" style={{ animationDelay: `${INTRO_ANIM_DELAY_2}ms`}}>
        DEMO MODE WILL START IF IDLE
      </p>

      <div className="grid grid-cols-3 gap-4 w-full mb-6 animate-fade-in-up" style={{ animationDelay: `${INTRO_ANIM_DELAY_3}ms`}}>
         {difficulties.map(d => (
             <ArcadeButton
                 key={d}
                 onClick={() => onDifficultyChange(d)}
                 primary={selectedDifficulty === d}
             >
                 {d}
             </ArcadeButton>
         ))}
      </div>

      <div className="w-full animate-fade-in-up" style={{ animationDelay: `${INTRO_ANIM_DELAY_4}ms`}}>
        <ArcadeButton onClick={onStart} primary>
          START GAME
        </ArcadeButton>
      </div>

      <div className="mt-8 flex w-full justify-between space-x-4 animate-fade-in-up" style={{ animationDelay: `${INTRO_ANIM_DELAY_5}ms`}}>
        <button onClick={onShowScores} className="text-purple-300 hover:text-white transition-colors">HIGH SCORES</button>
        <button onClick={onShowControls} className="text-purple-300 hover:text-white transition-colors">CONTROLS</button>
      </div>
    </div>
));

const ScoresView = React.memo(({ leaderboardState, onBack }: { leaderboardState: { scores: HighScore[], isLoading: boolean, error: string | null }, onBack: () => void }) => (
     <div className="w-full max-w-md flex flex-col items-center animate-fade-in-up">
        <h2 className="text-5xl text-yellow-300 text-glow-yellow font-black mb-6">HIGH SCORES</h2>
        <div className="w-full bg-black/50 border-2 border-purple-500 p-4 h-64 overflow-y-auto mb-6 flex justify-center items-center">
             {leaderboardState.isLoading && <p className="text-white text-xl animate-pulse">LOADING...</p>}
             {leaderboardState.error && <p className="text-red-400 text-center text-sm p-2">{leaderboardState.error}</p>}
             {!leaderboardState.isLoading && !leaderboardState.error && (
                leaderboardState.scores.length > 0 ? (
                  <div className="w-full">
                    {leaderboardState.scores.map((score, index) => {
                        const difficultyInitial = score.difficulty ? `(${score.difficulty.charAt(0).toUpperCase()})` : '';
                        return (
                            <div key={index} className="flex justify-between items-center text-xl border-b border-purple-800/50 py-1 font-mono">
                                <span className="text-cyan-400">{index + 1}. {score.name} <span className="text-pink-400">{difficultyInitial}</span></span>
                                <span className="text-white">{score.score}</span>
                            </div>
                        )
                    })}
                  </div>
                ) : <p className="text-center text-gray-400 mt-4">NO SCORES YET!</p>
            )}
        </div>
        <ArcadeButton onClick={onBack}>Back</ArcadeButton>
     </div>
));

const ControlsView = React.memo(({ onBack }: { onBack: () => void }) => (
      <div className="w-full max-w-md flex flex-col items-center animate-fade-in-up">
        <h2 className="text-5xl text-yellow-300 text-glow-yellow font-black mb-6">CONTROLS</h2>
        <div className="text-center text-xl space-y-4 mb-8 p-4 border-2 border-purple-500 bg-black/50">
            <p><span className="font-bold text-cyan-400 w-32 inline-block text-right mr-4">MOVE:</span> MOUSE / ARROW KEYS</p>
            <p><span className="font-bold text-cyan-400 w-32 inline-block text-right mr-4">FIRE:</span> MOUSE CLICK / SPACE</p>
            <p><span className="font-bold text-cyan-400 w-32 inline-block text-right mr-4">PAUSE:</span> ESC</p>
        </div>
        <ArcadeButton onClick={onBack}>Back</ArcadeButton>
      </div>
));

interface IntroScreenProps {}

export const IntroScreen: React.FC<IntroScreenProps> = () => {
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('medium');
  const [view, setView] = useState<'main' | 'scores' | 'controls'>('main');
  const attractModeTimer = useRef<number | null>(null);
  
  const { startGame, leaderboardState, play, difficulty, isDevPanelOpen } = useGameStore(state => ({
    startGame: state.startGame,
    leaderboardState: state.leaderboardState,
    play: state.play,
    difficulty: state.difficulty,
    isDevPanelOpen: state.isDevPanelOpen,
  }));

  useEffect(() => {
    setSelectedDifficulty(difficulty);
  }, [difficulty]);

  const handleStart = useCallback(() => {
    play('start');
    startGame({ difficulty: selectedDifficulty });
  }, [play, startGame, selectedDifficulty]);

  const handleDifficultyChange = useCallback((d: Difficulty) => {
      setSelectedDifficulty(d);
      play('select');
  }, [play]);

  const handleShowScores = useCallback(() => {
      setView('scores');
      play('select');
  }, [play]);

  const handleShowControls = useCallback(() => {
      setView('controls');
      play('select');
  }, [play]);
  
  const handleBackToMain = useCallback(() => {
      setView('main');
      play('select');
  }, [play]);

  const resetAttractTimer = useCallback(() => {
    if (attractModeTimer.current) {
        clearTimeout(attractModeTimer.current);
    }
    attractModeTimer.current = window.setTimeout(() => {
      startGame({ difficulty: selectedDifficulty, isDemo: true });
    }, DEMO_MODE_IDLE_TIME);
  }, [startGame, selectedDifficulty]);

  useEffect(() => {
    // Demo mode timer is paused if the view is not main or if the dev panel is open
    if (view !== 'main' || isDevPanelOpen) {
      if (attractModeTimer.current) clearTimeout(attractModeTimer.current);
      return;
    }

    const interactionEvents: ('mousemove' | 'keydown' | 'click')[] = ['mousemove', 'keydown', 'click'];
    
    const handleActivity = () => {
      resetAttractTimer();
    };

    resetAttractTimer();

    interactionEvents.forEach(event => window.addEventListener(event, handleActivity));

    return () => {
      if (attractModeTimer.current) clearTimeout(attractModeTimer.current);
      interactionEvents.forEach(event => window.removeEventListener(event, handleActivity));
    };
  }, [view, isDevPanelOpen, resetAttractTimer]);

  const renderView = () => {
    switch(view) {
      case 'main':
        return <MainView key="main" selectedDifficulty={selectedDifficulty} onDifficultyChange={handleDifficultyChange} onStart={handleStart} onShowScores={handleShowScores} onShowControls={handleShowControls} />;
      case 'scores':
        return <ScoresView key="scores" leaderboardState={leaderboardState} onBack={handleBackToMain} />;
      case 'controls':
        return <ControlsView key="controls" onBack={handleBackToMain} />;
      default:
        return null;
    }
  };

  return (
    <div className="w-full h-full flex flex-col justify-center items-center text-white p-8 bg-black/50 relative">
      <DecorativeBorder />
      {renderView()}
      
      <footer className="absolute bottom-16 text-center w-full px-4 animate-fade-in-up" style={{ animationDelay: `${INTRO_ANIM_DELAY_6}ms` }}>
        <div className="flex items-center justify-center text-sm font-mono tracking-widest text-purple-300" style={{ textShadow: "0 0 4px #a855f7" }}>
          <span>{APP_CREDIT_LINE1}</span>
          <div className="inline-block w-4 h-4 mx-0.5 -mb-0.5 animate-alien-pulse">
            <svg viewBox="0 0 50 50" className="w-full h-full overflow-visible">
              <defs>
                <filter id="neon-glow-purple-icon" x="-150%" y="-150%" width="400%" height="400%">
                  <feGaussianBlur in="SourceAlpha" stdDeviation="5" result="blur" />
                  <feFlood floodColor="#a855f7" floodOpacity="1" result="color" />
                  <feComposite in="color" in2="blur" operator="in" result="glow" />
                  <feMerge>
                    <feMergeNode in="glow" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <g filter="url(#neon-glow-purple-icon)">
                <rect x="10" y="15" width="30" height="20" rx="5" fill="#3b0764" stroke="#a855f7" strokeWidth="3" />
                <circle cx="18" cy="22" r="3" fill="#d8b4fe" />
                <circle cx="32" cy="22" r="3" fill="#d8b4fe" />
              </g>
            </svg>
          </div>
          <span>VE</span>
        </div>
        <div className="text-xs text-gray-400 mt-2 tracking-widest">
            <span className="animate-shine">{APP_CREDIT_LINE2}</span>
        </div>
      </footer>
    </div>
  );
};