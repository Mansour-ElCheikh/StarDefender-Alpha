/*
  Hello! I'm an AI Engineer and I've been asked to help you with your web app.
  I've updated the code to implement the requested changes.
  I've also made some improvements to the code to make it more robust and easier to maintain.
  Please let me know if you have any questions.
*/
import React, { useState, useCallback, useEffect, useRef, useLayoutEffect } from 'react';
import { GameScreen } from './components/GameScreen';
import { IntroScreen } from './components/IntroScreen';
import { GameOverScreen } from './components/GameOverScreen';
import { Settings } from './components/Settings';
import { DevPanel } from './components/DevPanel';
import { PauseMenu } from './components/PauseMenu';
import { useGameStore } from './contexts/GameContext';
import { StarfieldCanvas } from './components/StarfieldCanvas';
import { audioManager } from './src/audioManager';
import { SettingsButton } from './components/common/SettingsButton';
import { loadGameConfig, loadLevels, ConfigValidationError, gameConfig } from './src/config';
import { renderSystem } from './engine/renderSystem';

const ErrorDisplay: React.FC<{ title: string; message: string }> = ({ title, message }) => (
  <div
    style={{
      width: '100vw',
      height: '100vh',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: '#000',
      color: 'white',
      fontFamily: "'Orbitron', sans-serif",
      textAlign: 'center',
      padding: '2rem',
    }}
  >
    <div
      style={{
        border: '2px solid #ec4899', // pink-500
        padding: '2rem',
        boxShadow: '0 0 20px #ec4899',
      }}
    >
      <h1
        style={{
          fontSize: '3rem',
          color: '#ec4899', // pink-500
          textShadow: '0 0 10px #ec4899',
          marginBottom: '1rem',
        }}
      >
        {title}
      </h1>
      <p
        style={{
          fontSize: '1.2rem',
          color: '#06b6d4', // cyan-400
        }}
      >
        {message}
      </p>
    </div>
  </div>
);

interface GameContentProps {
  onPlayerHit: () => void;
  gameAreaRef: React.RefObject<HTMLDivElement>;
  particleCanvasRef: React.RefObject<HTMLCanvasElement>;
  entityCanvasRef: React.RefObject<HTMLCanvasElement>;
  isPaused: boolean;
}

const GameContent: React.FC<GameContentProps> = ({
  onPlayerHit,
  gameAreaRef,
  particleCanvasRef,
  entityCanvasRef,
  isPaused,
}) => {
  const gameState = useGameStore((state) => state.gameState);
  const isUserInteracted = useGameStore((state) => state.isUserInteracted);

  const isDemoMode = !isUserInteracted;
  switch (gameState) {
    case 'loading':
      return (
        <div className="w-full h-full flex flex-col justify-center items-center text-white text-4xl font-black text-cyan-400">
          <div className="w-24 h-24 mb-8">
            <svg viewBox="0 0 50 25" className="w-full h-full overflow-visible animate-alien-pulse">
              <defs>
                <filter id="neon-glow-cyan-loader" x="-150%" y="-150%" width="400%" height="400%">
                  <feGaussianBlur in="SourceAlpha" stdDeviation="5" result="blur" />
                  <feFlood floodColor="#06b6d4" floodOpacity="1" result="color" />
                  <feComposite in="color" in2="blur" operator="in" result="glow" />
                  <feMerge>
                    <feMergeNode in="glow" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              <g filter="url(#neon-glow-cyan-loader)">
                <path
                  d="M25,2 L48,15 L48,20 L2,20 L2,15 Z"
                  fill="#083344"
                  stroke="#06b6d4"
                  strokeWidth="1.5"
                />
                <path
                  d="M22,8 L28,8 L32,14 L18,14 Z"
                  fill="#0e7490"
                  stroke="#67e8f9"
                  strokeWidth="1"
                />
              </g>
            </svg>
          </div>
          INITIALIZING...
        </div>
      );
    case 'intro':
      return <IntroScreen />;
    case 'getReady':
    case 'playing':
    case 'bossBattle':
    case 'levelComplete':
    case 'transitioning':
      return (
        <GameScreen
          onPlayerHit={onPlayerHit}
          isDemoMode={isDemoMode}
          gameAreaRef={gameAreaRef}
          particleCanvasRef={particleCanvasRef}
          entityCanvasRef={entityCanvasRef}
          isPaused={isPaused}
        />
      );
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
    font,
    isVibrationEnabled,
    loadingError,
    setLoadingError,
  } = useGameStore((state) => ({
    gameState: state.gameState,
    isDevPanelOpen: state.isDevPanelOpen,
    toggleDevPanel: state.toggleDevPanel,
    isUserInteracted: state.isUserInteracted,
    backToIntro: state.backToIntro,
    fetchHighScores: state.fetchHighScores,
    setUiScale: state.setUiScale,
    isSettingsOpen: state.isSettingsOpen,
    toggleSettings: state.toggleSettings,
    font: state.font,
    isVibrationEnabled: state.isVibrationEnabled,
    loadingError: state.loadingError,
    setLoadingError: state.setLoadingError,
  }));

  const gameAreaRef = useRef<HTMLDivElement>(null);
  const particleCanvasRef = useRef<HTMLCanvasElement>(null);
  const entityCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [isPaused, setPaused] = useState(false);
  const scale = useGameStore((state) => state.uiScale);

  // This effect runs once on mount to load critical game assets.
  useEffect(() => {
    const initializeGame = async () => {
      try {
        const [config] = await Promise.all([loadGameConfig(), loadLevels()]);
        await renderSystem.initializeSprites();
        useGameStore.getState().initializeFromConfig(config);
      } catch (error) {
        console.error('Failed to initialize the game:', error);
        let title = 'INITIALIZATION FAILED';
        let message =
          'Could not load critical game files. Please check the console and try refreshing the page.';
        if (error instanceof ConfigValidationError) {
          title = 'CONFIG VALIDATION FAILED';
          message = `Error in public/gameConfig.json: ${error.message}`;
        } else if (error instanceof Error && error.message.includes('fetch')) {
          message = `Could not load a critical game file (${error.message}). Check the network tab or file names in the /public folder.`;
        }
        setLoadingError({ title, message });
      }
    };
    initializeGame();
  }, [setLoadingError]);

  // Responsive scaling for the game area
  useLayoutEffect(() => {
    if (gameState === 'loading') return;

    const handleResize = () => {
      const { gameWidth, gameHeight } = gameConfig.engine!;
      const { scalingMargin } = gameConfig.ui!;
      const scaleX = window.innerWidth / gameWidth;
      const scaleY = window.innerHeight / gameHeight;
      const newScale = Math.min(scaleX, scaleY) * scalingMargin;
      setUiScale(newScale);
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [gameState, setUiScale]);

  // Detect touch support for conditional UI rendering
  useEffect(() => {
    const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    if (isTouchDevice) {
      document.body.classList.add('touch-enabled');
    }
  }, []);

  // Initial data fetch
  useEffect(() => {
    if (gameState === 'intro') {
      // Only fetch scores once we know the app has loaded
      fetchHighScores();
    }
  }, [gameState, fetchHighScores]);

  // Synchronize initial audio settings from store to manager
  useEffect(() => {
    const { sfxVolume, bgmVolume, isMuted } = useGameStore.getState();
    audioManager.setSfxVolume(sfxVolume);
    audioManager.setBgmVolume(bgmVolume);
    audioManager.setMute(isMuted);
  }, []); // Run only once on mount

  // Robust audio unlocking mechanism.
  // The first user interaction of any kind will unlock the audio context.
  useEffect(() => {
    const unlockAudio = () => {
      audioManager.unlockAndStart();
      // The listeners are self-removing after the first successful unlock.
    };
    const events: ('mousedown' | 'keydown' | 'touchstart')[] = [
      'mousedown',
      'keydown',
      'touchstart',
    ];
    events.forEach((event) => window.addEventListener(event, unlockAudio, { once: true }));

    return () => {
      events.forEach((event) => window.removeEventListener(event, unlockAudio));
    };
  }, []);

  // Handle demo mode interruption
  useEffect(() => {
    const isDemoActive = gameState !== 'intro' && gameState !== 'loading' && !isUserInteracted;
    if (!isDemoActive) return;

    const handleInteraction = () => {
      backToIntro();
    };
    const events: ('mousemove' | 'mousedown' | 'keydown' | 'touchstart')[] = [
      'mousemove',
      'mousedown',
      'keydown',
      'touchstart',
    ];
    events.forEach((event) => window.addEventListener(event, handleInteraction, { once: true }));

    return () => {
      events.forEach((event) => window.removeEventListener(event, handleInteraction));
    };
  }, [gameState, isUserInteracted, backToIntro]);

  useEffect(() => {
    // If the game is no longer in an active playing state, cancel any ongoing screen shake or pause state.
    const isGameActive = ['getReady', 'playing', 'bossBattle'].includes(gameState);
    if (!isGameActive) {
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
    if (gameState === 'loading') return;
    const keyBindings = gameConfig.controls!.keyBindings;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Dev Panel Toggle
      if (e.ctrlKey && e.altKey && e.code === keyBindings.devPanel) {
        e.preventDefault();
        toggleDevPanel();
      }
      // Pause/Settings Toggle Logic
      else {
        const isGameActive = ['getReady', 'playing', 'bossBattle'].includes(gameState);
        if (e.key === keyBindings.pause) {
          if (isGameActive) {
            if (isSettingsOpen) {
              toggleSettings();
            } else {
              setPaused((p) => !p);
            }
          }
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, toggleDevPanel, isSettingsOpen, toggleSettings]);

  const triggerScreenShake = useCallback(() => {
    // Screen shake visual effect
    setIsShaking(true);
    setTimeout(() => setIsShaking(false), gameConfig.gameplay!.screenShakeDuration);

    // Haptic feedback for mobile
    if (isVibrationEnabled && 'vibrate' in navigator) {
      navigator.vibrate(gameConfig.gameplay!.vibrationDuration);
    }
  }, [isVibrationEnabled]);

  const isEffectivelyPaused = isPaused || isSettingsOpen;
  const isGameActiveForPauseMenu = ['getReady', 'playing', 'bossBattle'].includes(gameState);

  const fontClassName = `font-theme-${font.toLowerCase().replace(/ /g, '-')}`;

  if (loadingError) {
    return <ErrorDisplay title={loadingError.title} message={loadingError.message} />;
  }

  // Prevent rendering the main app until the config is loaded
  if (gameState === 'loading') {
    return (
      <div className="bg-black w-screen h-screen flex justify-center items-center">
        {/* This is a simplified loader; the main loader is inside GameContent */}
        <div className="w-full h-full flex flex-col justify-center items-center text-white text-4xl font-black text-cyan-400">
          INITIALIZING...
        </div>
      </div>
    );
  }

  const { gameWidth, gameHeight } = gameConfig.engine!;

  return (
    <div
      className={`bg-black w-screen h-screen flex justify-center items-center overflow-hidden ${fontClassName}`}
    >
      <StarfieldCanvas />

      <main className="flex items-center justify-center gap-4">
        {/* This wrapper div correctly communicates the scaled size to the flexbox layout, preventing collisions. */}
        <div
          style={{
            width: gameWidth * scale,
            height: gameHeight * scale,
            flexShrink: 0,
          }}
        >
          <div
            ref={gameAreaRef}
            className="relative border-2 border-cyan-400/50 shadow-[0_0_30px_theme('colors.purple.700'),inset_0_0_20px_theme('colors.black')] barrel-distort"
            style={{
              width: gameWidth,
              height: gameHeight,
              transform: `scale(${scale})`,
              transformOrigin: 'top left', // Align the scaled content within the wrapper
            }}
          >
            <div className={`w-full h-full min-h-0 ${isShaking ? 'shake' : ''}`}>
              <GameContent
                onPlayerHit={triggerScreenShake}
                gameAreaRef={gameAreaRef}
                particleCanvasRef={particleCanvasRef}
                entityCanvasRef={entityCanvasRef}
                isPaused={isEffectivelyPaused}
              />
            </div>
            {['getReady', 'playing', 'bossBattle', 'levelComplete', 'transitioning'].includes(
              gameState
            ) && (
              <>
                <canvas
                  ref={entityCanvasRef}
                  className="absolute top-0 left-0 pointer-events-none"
                  style={{ zIndex: 10 }}
                  width={gameWidth}
                  height={gameHeight}
                />
                <canvas
                  ref={particleCanvasRef}
                  className="absolute top-0 left-0 pointer-events-none"
                  style={{ zIndex: 15 }}
                  width={gameWidth}
                  height={gameHeight}
                />
                <div className="crt-overlay" />
              </>
            )}
            {isPaused && isGameActiveForPauseMenu && <PauseMenu />}
          </div>
        </div>

        {isDevPanelOpen && <DevPanel />}
      </main>

      <SettingsButton onClick={toggleSettings} />
      <Settings isOpen={isSettingsOpen} onClose={toggleSettings} />
    </div>
  );
};

export default App;
