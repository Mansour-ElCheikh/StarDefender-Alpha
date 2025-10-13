import React, { useState, useCallback, useEffect, useRef, useLayoutEffect } from 'react';
import { GameScreen } from './components/GameScreen';
import { IntroScreen } from './components/IntroScreen';
import { GameOverScreen } from './components/GameOverScreen';
import { Settings } from './components/Settings';
import { DevPanel } from './components/DevPanel';
import { PauseMenu } from './components/PauseMenu';
import { useGameStore } from './contexts/GameContext';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { GAME_WIDTH, GAME_HEIGHT, KEY_BINDINGS } from './constants';
import { audioManager } from './src/audioManager';
import { SettingsButton } from './components/common/SettingsButton';
import { googleApiManager } from './src/googleApiManager';

const SCREEN_SHAKE_DURATION = 200; // ms

interface GameContentProps {
  onPlayerHit: () => void;
  gameAreaRef: React.RefObject<HTMLDivElement>;
  particleCanvasRef: React.RefObject<HTMLCanvasElement>;
  isPaused: boolean;
}

const GameContent: React.FC<GameContentProps> = ({ 
  onPlayerHit, 
  gameAreaRef, 
  particleCanvasRef,
  isPaused,
}) => {
  const gameState = useGameStore(state => state.gameState);
  const isUserInteracted = useGameStore(state => state.isUserInteracted);
  
  const isDemoMode = !isUserInteracted;
  switch (gameState) {
    case 'loading':
      return (
        <div className="w-full h-full flex justify-center items-center text-white text-4xl font-black text-cyan-400">
          LOADING...
        </div>
      );
    case 'intro':
      return <IntroScreen />;
    case 'playing':
      return <GameScreen 
        onPlayerHit={onPlayerHit} 
        isDemoMode={isDemoMode} 
        gameAreaRef={gameAreaRef} 
        particleCanvasRef={particleCanvasRef}
        isPaused={isPaused}
      />;
    case 'gameOver':
      return <GameOverScreen isDemoMode={isDemoMode} />;
    default:
      return null;
  }
};

const App: React.FC = () => {
  const { 
    gameState, 
    isDevPanelOpen, 
    toggleDevPanel, 
    isUserInteracted, 
    backToIntro, 
    fetchHighScores,
    setUiScale,
    isSettingsOpen,
    toggleSettings,
  } = useGameStore(state => ({
    gameState: state.gameState,
    isDevPanelOpen: state.isDevPanelOpen,
    toggleDevPanel: state.toggleDevPanel,
    isUserInteracted: state.isUserInteracted,
    backToIntro: state.backToIntro,
    fetchHighScores: state.fetchHighScores,
    setUiScale: state.setUiScale,
    isSettingsOpen: state.isSettingsOpen,
    toggleSettings: state.toggleSettings,
  }));

  const gameAreaRef = useRef<HTMLDivElement>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [isPaused, setPaused] = useState(false);
  const scale = useGameStore(state => state.uiScale);

  // Responsive scaling for the game area
  useLayoutEffect(() => {
    const handleResize = () => {
        const scaleX = window.innerWidth / GAME_WIDTH;
        const scaleY = window.innerHeight / GAME_HEIGHT;
        const newScale = Math.min(scaleX, scaleY) * 0.95; // 95% to leave some margin
        setUiScale(newScale);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [setUiScale]);
  
  // Detect touch support for conditional UI rendering
  useEffect(() => {
      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      if (isTouchDevice) {
          document.body.classList.add('touch-enabled');
      }
  }, []);

  // Initial data fetch and API initialization
  useEffect(() => {
    fetchHighScores();
    googleApiManager.initClient();
  }, [fetchHighScores]);

  // Handle demo mode interruption
  useEffect(() => {
    const isDemoActive = (gameState === 'playing' || gameState === 'gameOver') && !isUserInteracted;
    if (!isDemoActive) return;

    const handleInteraction = () => {
      audioManager.initialize(); // Attempt to resume audio on first interaction.
      backToIntro();
    };
    const events: ('mousemove' | 'mousedown' | 'keydown' | 'touchstart')[] = ['mousemove', 'mousedown', 'keydown', 'touchstart'];
    events.forEach(event => window.addEventListener(event, handleInteraction, { once: true }));
    
    return () => {
      events.forEach(event => window.removeEventListener(event, handleInteraction));
    };
  }, [gameState, isUserInteracted, backToIntro]);


  useEffect(() => {
    // If the game state is no longer 'playing', cancel any ongoing screen shake or pause state.
    if (gameState !== 'playing') {
      setIsShaking(false);
      setPaused(false);
    }
  }, [gameState]);

  // Global Page Visibility handler for audio
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        audioManager.suspend();
      } else {
        audioManager.initialize();
        audioManager.resume();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);


  // Global keyboard listener for pause and dev panel
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Dev Panel Toggle
      if (e.ctrlKey && e.altKey && e.code === KEY_BINDINGS.DEV_PANEL) {
        e.preventDefault();
        toggleDevPanel();
      }
      // Pause/Settings Toggle Logic
      else if (e.key === KEY_BINDINGS.PAUSE && gameState === 'playing') {
        if (isSettingsOpen) {
          toggleSettings();
        } else {
          setPaused(p => !p);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, toggleDevPanel, isSettingsOpen, toggleSettings]);

  const triggerScreenShake = useCallback(() => {
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), SCREEN_SHAKE_DURATION);
  }, []);
  
  const isEffectivelyPaused = isPaused || isSettingsOpen;

  return (
    <div className="bg-black w-screen h-screen flex justify-center items-center overflow-hidden">
        <StarfieldCanvas />

        <div className="flex flex-row items-center justify-center gap-4">
            <div 
              ref={gameAreaRef}
              className="relative border-2 border-cyan-400/50 shadow-[0_0_30px_theme('colors.purple.700'),inset_0_0_20px_theme('colors.black')] barrel-distort"
              style={{ 
                  width: GAME_WIDTH, 
                  height: GAME_HEIGHT,
                  transform: `scale(${scale})`,
              }}
            >
              <div className={isShaking ? 'shake' : ''}>
                <GameContent 
                  onPlayerHit={triggerScreenShake} 
                  gameAreaRef={gameAreaRef} 
                  particleCanvasRef={particleCanvasRef} 
                  isPaused={isEffectivelyPaused}
                />
              </div>
              <canvas 
                ref={particleCanvasRef}
                className="absolute top-0 left-0 pointer-events-none z-10"
                width={GAME_WIDTH}
                height={GAME_HEIGHT}
              />
               <div className="crt-overlay" />
               {isPaused && gameState === 'playing' && <PauseMenu />}
            </div>
            {isDevPanelOpen && <DevPanel />}
        </div>
        
        <SettingsButton onClick={toggleSettings} />
        <Settings isOpen={isSettingsOpen} onClose={toggleSettings} />
    </div>
  );
};

export default App;