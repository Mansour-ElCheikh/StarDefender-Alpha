import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { Difficulty, HighScore } from '../types';
import { ArcadeButton } from './common/ArcadeButton';
import { useGameStore } from '../contexts/GameContext';
import { gameConfig } from '../src/config';
import { isFirebaseAvailable } from '../src/firebase';

const difficulties: Difficulty[] = ['easy', 'medium', 'hard'];

// Common container classes for centering views within the screen
const VIEW_CONTAINER_CLASSES = 'absolute inset-0 flex flex-col justify-center items-center z-10';

const DecorativeBorder: React.FC = React.memo(() => (
  <>
    {/* Top-left corner bracket */}
    <div className="absolute top-4 left-4 w-16 h-16 border-t-4 border-l-4 border-pink-500 pointer-events-none z-0"></div>
    {/* Top-right corner bracket */}
    <div className="absolute top-4 right-4 w-16 h-16 border-t-4 border-r-4 border-pink-500 pointer-events-none z-0"></div>
    {/* Bottom-left corner bracket */}
    <div className="absolute bottom-4 left-4 w-16 h-16 border-b-4 border-l-4 border-cyan-500 pointer-events-none z-0"></div>
    {/* Bottom-right corner bracket */}
    <div className="absolute bottom-4 right-4 w-16 h-16 border-b-4 border-r-4 border-cyan-500 pointer-events-none z-0"></div>
  </>
));

const MainView = React.memo(
  ({
    startAnimations,
    selectedDifficulty,
    onDifficultyChange,
    onStart,
    onShowScores,
    onShowControls,
    focusedIndex,
    isKeyboardNavActive,
  }: {
    startAnimations: boolean;
    selectedDifficulty: Difficulty;
    onDifficultyChange: (d: Difficulty) => void;
    onStart: () => void;
    onShowScores: () => void;
    onShowControls: () => void;
    focusedIndex: number;
    isKeyboardNavActive: boolean;
  }) => {
    const introConfig = gameConfig.ui!.introScreen;
    return (
      <div className="flex flex-col items-center w-full max-w-lg">
        <h1
          className="text-7xl font-black text-center mb-6 leading-tight"
          style={{
            perspective: `${introConfig.perspectivePx}px`,
            WebkitPerspective: `${introConfig.perspectivePx}px`,
          }}
        >
          <span className="block text-cyan-400 text-glow">
            {'STAR'.split('').map((char, i) => (
              <span
                key={i}
                className={`inline-block ${startAnimations ? 'title-char' : 'opacity-0'}`}
                style={{
                  animationDelay: `${i * introConfig.titleCharAnimDelay}ms`,
                  animationDuration: `${introConfig.titleCharAnimDurationS}s`,
                }}
              >
                {char}
              </span>
            ))}
          </span>
          <span className="block text-pink-500 text-glow-pink">
            {'DEFENDER'.split('').map((char, i) => (
              <span
                key={i}
                className={`inline-block ${startAnimations ? 'title-char' : 'opacity-0'}`}
                style={{
                  animationDelay: `${(i + 4) * introConfig.titleCharAnimDelay}ms`,
                  animationDuration: `${introConfig.titleCharAnimDurationS}s`,
                }}
              >
                {char}
              </span>
            ))}
          </span>
        </h1>

        <p
          className={`text-yellow-300 text-glow-yellow text-2xl mb-2 tracking-widest opacity-0 ${startAnimations ? 'animate-fade-in-up animate-slow-pulse' : ''}`}
          style={{ animationDelay: `${introConfig.animationDelays.selectDifficulty}ms` }}
        >
          SELECT DIFFICULTY
        </p>
        <p
          className={`text-purple-300 text-xs tracking-widest mb-8 opacity-0 ${startAnimations ? 'animate-fade-in-up' : ''}`}
          style={{ animationDelay: `${introConfig.animationDelays.demoModeText}ms` }}
        >
          DEMO MODE WILL START IF IDLE
        </p>

        <div
          className={`grid grid-cols-3 gap-4 w-full mb-6 opacity-0 ${startAnimations ? 'animate-fade-in-up' : ''}`}
          style={{ animationDelay: `${introConfig.animationDelays.difficultyButtons}ms` }}
        >
          {difficulties.map((d, index) => (
            <ArcadeButton
              key={d}
              onClick={() => onDifficultyChange(d)}
              primary={selectedDifficulty === d}
              className={
                isKeyboardNavActive && focusedIndex === index ? 'ring-4 ring-yellow-400' : ''
              }
            >
              {d}
            </ArcadeButton>
          ))}
        </div>

        <div
          className={`w-full opacity-0 ${startAnimations ? 'animate-fade-in-up' : ''}`}
          style={{ animationDelay: `${introConfig.animationDelays.startButton}ms` }}
        >
          <ArcadeButton
            onClick={onStart}
            primary
            className={
              isKeyboardNavActive && focusedIndex === 3
                ? 'ring-4 ring-offset-2 ring-offset-black ring-white'
                : ''
            }
          >
            START GAME
          </ArcadeButton>
        </div>

        <div
          className={`mt-8 flex w-full justify-between space-x-4 opacity-0 ${startAnimations ? 'animate-fade-in-up' : ''}`}
          style={{ animationDelay: `${introConfig.animationDelays.links}ms` }}
        >
          <button
            onClick={onShowScores}
            className={`text-purple-300 hover:text-white transition-colors ${isKeyboardNavActive && focusedIndex === 4 ? 'underline text-white' : ''}`}
          >
            HIGH SCORES
          </button>
          <button
            onClick={onShowControls}
            className={`text-purple-300 hover:text-white transition-colors ${isKeyboardNavActive && focusedIndex === 5 ? 'underline text-white' : ''}`}
          >
            CONTROLS
          </button>
        </div>
      </div>
    );
  }
);

const ScoresView = React.memo(
  ({
    leaderboardState,
    onBack,
  }: {
    leaderboardState: { scores: HighScore[]; isLoading: boolean; error: string | null };
    onBack: () => void;
  }) => {
    const firebaseConnected = isFirebaseAvailable();
    const statusDotClass = firebaseConnected ? 'bg-green-500 animate-pulse' : 'bg-gray-500';
    const statusTextClass = firebaseConnected ? 'text-green-400' : 'text-gray-400';
    const statusText = firebaseConnected ? '🌐 GLOBAL LEADERBOARD' : '💾 LOCAL SCORES ONLY';
    
    return (
      <div className="w-full max-w-md flex flex-col items-center animate-fade-in-up">
        <h2 className="text-5xl text-yellow-300 text-glow-yellow font-black mb-6">HIGH SCORES</h2>
        <div className="flex items-center gap-2 mb-2">
          <div className={`w-2 h-2 rounded-full ${statusDotClass}`}></div>
          <p className={`text-xs tracking-wider ${statusTextClass}`}>
            {statusText}
          </p>
        </div>
        <div className="w-full bg-black/50 border-2 border-purple-500 p-4 h-64 overflow-y-auto mb-6 flex justify-center items-center">
        {leaderboardState.isLoading && (
          <p className="text-white text-xl animate-pulse">LOADING...</p>
        )}
        {leaderboardState.error && (
          <p className="text-red-400 text-center text-sm p-2">{leaderboardState.error}</p>
        )}
        {!leaderboardState.isLoading &&
          !leaderboardState.error &&
          (leaderboardState.scores.length > 0 ? (
            <div className="w-full">
              {leaderboardState.scores.map((score, index) => {
                const difficultyInitial = score.difficulty
                  ? `(${score.difficulty.charAt(0).toUpperCase()})`
                  : '';
                return (
                  <div
                    key={index}
                    className="flex justify-between items-center text-xl border-b border-purple-800/50 py-1 font-mono"
                  >
                    <span className="text-cyan-400">
                      {index + 1}. {score.name}{' '}
                      <span className="text-pink-400">{difficultyInitial}</span>
                    </span>
                    <span className="text-white">{score.score}</span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-center text-gray-400 mt-4">NO SCORES YET!</p>
          ))}
      </div>
      <ArcadeButton onClick={onBack}>Back</ArcadeButton>
    </div>
  );
  }
);

const ControlsView = React.memo(({ onBack }: { onBack: () => void }) => {
  const keyBindings = gameConfig.controls!.keyBindings;
  return (
    <div className="w-full max-w-md flex flex-col items-center animate-fade-in-up">
      <h2 className="text-5xl text-yellow-300 text-glow-yellow font-black mb-6">CONTROLS</h2>
      <div className="text-center text-xl space-y-4 mb-8 p-4 border-2 border-purple-500 bg-black/50">
        <p>
          <span className="font-bold text-cyan-400 w-32 inline-block text-right mr-4">MOVE:</span>{' '}
          MOUSE / ARROW KEYS
        </p>
        <p>
          <span className="font-bold text-cyan-400 w-32 inline-block text-right mr-4">FIRE:</span>{' '}
          MOUSE CLICK / SPACE
        </p>
        <p>
          <span className="font-bold text-cyan-400 w-32 inline-block text-right mr-4">PAUSE:</span>{' '}
          {keyBindings.pause.toUpperCase()}
        </p>
      </div>
      <ArcadeButton onClick={onBack}>Back</ArcadeButton>
    </div>
  );
});

interface IntroScreenProps {}

export const IntroScreen: React.FC<IntroScreenProps> = () => {
  const [view, setView] = useState<'main' | 'scores' | 'controls'>('main');
  const attractModeTimer = useRef<number | null>(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [startChildAnimations, setStartChildAnimations] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState(3); // Start with "START GAME" focused
  const [isKeyboardNavActive, setKeyboardNavActive] = useState(false);

  const { startGame, leaderboardState, play, difficulty, setDifficulty, isDevPanelOpen } =
    useGameStore((state) => ({
      startGame: state.startGame,
      leaderboardState: state.leaderboardState,
      play: state.play,
      difficulty: state.difficulty,
      setDifficulty: state.setDifficulty,
      isDevPanelOpen: state.isDevPanelOpen,
    }));
  const introConfig = gameConfig.ui!.introScreen;
  const credits = introConfig.credits;

  // Effect to manage input mode for focus ring visibility
  useEffect(() => {
    const handleKeyDown = () => setKeyboardNavActive(true);
    const handleMouseDown = () => setKeyboardNavActive(false);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleMouseDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleMouseDown);
    };
  }, []);

  useEffect(() => {
    // Stage 1: Trigger the main container's fade-in animation.
    // A minimal timeout helps prevent animation issues with React.StrictMode.
    const containerTimer = setTimeout(() => {
      setIsAnimating(true);
    }, 10);

    // Stage 2: After a brief delay (giving the container time to start its transition),
    // trigger the animations for the child elements.
    const childrenTimer = setTimeout(() => {
      setStartChildAnimations(true);
    }, 200);

    return () => {
      clearTimeout(containerTimer);
      clearTimeout(childrenTimer);
    };
  }, []); // Empty dependency array means this runs only once on mount.

  const handleStart = useCallback(() => {
    play('start');
    startGame({ difficulty: difficulty });
  }, [play, startGame, difficulty]);

  const handleDifficultyChange = useCallback(
    (d: Difficulty) => {
      setDifficulty(d);
      play('select');
    },
    [setDifficulty, play]
  );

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
      startGame({ difficulty: difficulty, isDemo: true });
    }, gameConfig.gameplay!.demoModeIdleTime);
  }, [startGame, difficulty]);

  // Keyboard navigation logic
  useEffect(() => {
    if (view !== 'main') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const totalItems = 6; // 3 difficulties + start + 2 links
      let newIndex = focusedIndex;

      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          if (focusedIndex >= 0 && focusedIndex <= 2)
            newIndex = 3; // From difficulty to Start
          else if (focusedIndex === 3) newIndex = 4; // From Start to High Scores
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (focusedIndex === 3)
            newIndex = difficulties.indexOf(difficulty); // From Start to selected difficulty
          else if (focusedIndex >= 4) newIndex = 3; // From links to Start
          break;
        case 'ArrowLeft':
          e.preventDefault();
          if (focusedIndex >= 0 && focusedIndex <= 2)
            newIndex = (focusedIndex - 1 + 3) % 3; // Cycle difficulty left
          else if (focusedIndex === 5) newIndex = 4; // From Controls to High Scores
          break;
        case 'ArrowRight':
          e.preventDefault();
          if (focusedIndex >= 0 && focusedIndex <= 2)
            newIndex = (focusedIndex + 1) % 3; // Cycle difficulty right
          else if (focusedIndex === 4) newIndex = 5; // From High Scores to Controls
          break;
        case 'Enter':
          e.preventDefault();
          switch (focusedIndex) {
            case 0:
            case 1:
            case 2:
              handleDifficultyChange(difficulties[focusedIndex]);
              break;
            case 3:
              handleStart();
              break;
            case 4:
              handleShowScores();
              break;
            case 5:
              handleShowControls();
              break;
          }
          break;
      }

      if (newIndex !== focusedIndex) {
        setFocusedIndex(newIndex);
        play('select');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    view,
    focusedIndex,
    difficulty,
    handleDifficultyChange,
    handleStart,
    handleShowScores,
    handleShowControls,
    play,
  ]);

  useEffect(() => {
    // Demo mode timer is paused if the view is not main or if the dev panel is open
    if (view !== 'main' || isDevPanelOpen) {
      if (attractModeTimer.current) clearTimeout(attractModeTimer.current);
      return;
    }

    const interactionEvents: ('mousemove' | 'keydown' | 'click')[] = [
      'mousemove',
      'keydown',
      'click',
    ];

    const handleActivity = () => {
      resetAttractTimer();
    };

    resetAttractTimer();

    interactionEvents.forEach((event) => window.addEventListener(event, handleActivity));

    return () => {
      if (attractModeTimer.current) clearTimeout(attractModeTimer.current);
      interactionEvents.forEach((event) => window.removeEventListener(event, handleActivity));
    };
  }, [view, isDevPanelOpen, resetAttractTimer]);

  return (
    <div
      className={`w-full h-full flex flex-col justify-center items-center text-white p-8 bg-black relative transition-opacity duration-500 ${isAnimating ? 'opacity-100' : 'opacity-0'}`}
    >
      <DecorativeBorder />

      {/* Main View Container - always mounted, visibility toggled with opacity */}
      {/* Positioned to stay within decorative border bounds - inside the corner brackets */}
      <div
        className={`${VIEW_CONTAINER_CLASSES} transition-opacity duration-300 ${
          view === 'main' ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
      >
        <MainView
          startAnimations={startChildAnimations}
          selectedDifficulty={difficulty}
          onDifficultyChange={handleDifficultyChange}
          onStart={handleStart}
          onShowScores={handleShowScores}
          onShowControls={handleShowControls}
          focusedIndex={focusedIndex}
          isKeyboardNavActive={isKeyboardNavActive}
        />
        <footer
          className={`mt-auto pb-4 text-center w-full px-4 opacity-0 ${startChildAnimations ? 'animate-fade-in-up' : ''}`}
          style={{ animationDelay: `${introConfig.animationDelays.footer}ms` }}
        >
          <div
            className="flex items-center justify-center text-sm font-mono tracking-widest text-purple-300"
            style={{ textShadow: '0 0 4px #a855f7' }}
          >
            <span>{credits.line1}</span>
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
                  <rect
                    x="10"
                    y="15"
                    width="30"
                    height="20"
                    rx="5"
                    fill="#3b0764"
                    stroke="#a855f7"
                    strokeWidth="3"
                  />
                  <circle cx="18" cy="22" r="3" fill="#d8b4fe" />
                  <circle cx="32" cy="22" r="3" fill="#d8b4fe" />
                </g>
              </svg>
            </div>
            <span>VE</span>
          </div>
          <div className="text-xs text-gray-400 mt-2 tracking-widest">
            <span className="animate-shine">{credits.line2}</span>
          </div>
          <div className="text-xs text-purple-300 mt-2 space-x-4">
            <a href="/terms.html" target="_blank" className="hover:text-white transition-colors">
              Terms of Service
            </a>
            <a href="/privacy.html" target="_blank" className="hover:text-white transition-colors">
              Privacy Policy
            </a>
          </div>
        </footer>
      </div>

      {/* Scores View Container - positioned to stay within decorative border bounds */}
      {view === 'scores' && (
        <div className={VIEW_CONTAINER_CLASSES}>
          <ScoresView leaderboardState={leaderboardState} onBack={handleBackToMain} />
        </div>
      )}

      {/* Controls View Container - positioned to stay within decorative border bounds */}
      {view === 'controls' && (
        <div className={VIEW_CONTAINER_CLASSES}>
          <ControlsView onBack={handleBackToMain} />
        </div>
      )}
    </div>
  );
};
