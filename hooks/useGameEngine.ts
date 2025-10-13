// FIX: Add React import for React.RefObject type.
import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { GameEngineState, Difficulty, SoundEffect, InputState, PowerUpType, GameSessionStats, DevSettings } from '../types';
import { initializeGameState } from '../engine/gameStateSystem';
import { updatePlayerSystem } from '../engine/playerSystem';
import { updateAliensSystem } from '../engine/alienSystem';
import { updateBulletsSystem, handleShootingSystem } from '../engine/bulletSystem';
import { updateCollisionSystem } from '../engine/collisionSystem';
// FIX: Import additional UFO constants for use in dev commands.
import { updateUfoSystem } from '../engine/ufoSystem';
import { updatePowerUpsSystem } from '../engine/powerUpSystem';
import { updateLaserSystem } from '../engine/laserSystem';
import { updateParticlesSystem } from '../engine/particleSystem';
import { updateBossSystem } from '../engine/bossSystem';
import { ParticleSpawner } from '../engine/spawnerSystem';
import { runDemoAISystem } from '../engine/aiSystem';
import { useInputHandler } from './useInputHandler';
import { useGameStateManager } from './useGameStateManager';
import { devSettingsRef, devCommandsRef, useGameStore, performanceDataRef, currentSessionStatsRef } from '../contexts/GameContext';
import { TARGET_FRAME_TIME, KEY_BINDINGS } from '../constants';
import { gameConfig } from '../src/config';
import { audioManager } from '../src/audioManager';

const SESSION_STATS_UPDATE_INTERVAL = 250; // ms
const MAX_PERF_DATA_POINTS = 200;

// --- Helper Functions for Game Loop ---

function processInput(
    currentState: GameEngineState, 
    isDemoMode: boolean, 
    inputStateRef: React.RefObject<InputState>
): InputState {
    const currentInput = inputStateRef.current;
    if (!currentInput) { // Safety check
        return { keysPressed: {}, mousePosition: { x: 0, y: 0 }, isFiring: false };
    }
    
    const keys = currentInput.keysPressed;
    if (!currentState.keyboardInputDetected && (
        keys[KEY_BINDINGS.MOVE_LEFT_PRIMARY] || keys[KEY_BINDINGS.MOVE_LEFT_SECONDARY] || keys[KEY_BINDINGS.MOVE_LEFT_SECONDARY_UPPER] ||
        keys[KEY_BINDINGS.MOVE_RIGHT_PRIMARY] || keys[KEY_BINDINGS.MOVE_RIGHT_SECONDARY] || keys[KEY_BINDINGS.MOVE_RIGHT_SECONDARY_UPPER]
    )) {
        currentState.keyboardInputDetected = true;
    }
      
    if (isDemoMode) {
        return runDemoAISystem(currentState);
    }
    
    return currentInput;
}

function runGameLogic(
    currentState: GameEngineState, 
    currentInput: InputState,
    delta: number, 
    deltaMultiplier: number, 
    spawner: ParticleSpawner,
    soundsToPlay: Set<SoundEffect>,
    onPlayerHit: () => void,
    devSettings: DevSettings,
    isFiring: boolean,
) {
    const isActive = currentState.status === 'playing' || currentState.status === 'bossBattle';

    if (isActive) {
        handleShootingSystem(currentState, delta, soundsToPlay, isFiring, devSettings);
        updateCollisionSystem(currentState, soundsToPlay, onPlayerHit, devSettings.isInvincible);
    }
      
    updatePlayerSystem(currentState, currentInput, delta, deltaMultiplier);
      
    if(isActive) {
        updateAliensSystem(currentState, delta, deltaMultiplier, spawner, devSettings);
        updateBossSystem(currentState, delta, deltaMultiplier, spawner);
        updateUfoSystem(currentState, deltaMultiplier, soundsToPlay);
    }
      
    updateBulletsSystem(currentState, deltaMultiplier);
    updatePowerUpsSystem(currentState, delta, deltaMultiplier);
    updateLaserSystem(currentState);
    spawner.update(delta, currentState.particles);
    updateParticlesSystem(currentState, delta, deltaMultiplier);
}

function renderCanvas(currentState: GameEngineState, particleCanvasRef: React.RefObject<HTMLCanvasElement>) {
    const canvas = particleCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const bulletConfig = gameConfig.bullets!;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw particles
    currentState.particles.forEach(p => {
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.position.x, p.position.y, p.size.width, p.size.height);
    });
  
    ctx.globalAlpha = 1.0;
  
    // Draw player bullets
    ctx.fillStyle = bulletConfig.player.color;
    currentState.bullets.forEach(b => {
        const angle = Math.atan2(b.velocity.y, b.velocity.x);
        ctx.save();
        ctx.translate(b.position.x + b.size.width / 2, b.position.y + b.size.height / 2);
        ctx.rotate(angle + Math.PI / 2);
        ctx.fillRect(-b.size.width / 2, -b.size.height / 2, b.size.width, b.size.height);
        ctx.restore();
    });
  
    // Draw alien bullets
    ctx.fillStyle = bulletConfig.alien.color;
    currentState.alienBullets.forEach(b => {
        const angle = Math.atan2(b.velocity.y, b.velocity.x);
        ctx.save();
        ctx.translate(b.position.x + b.size.width / 2, b.position.y + b.size.height / 2);
        ctx.rotate(angle + Math.PI / 2);
        ctx.fillRect(-b.size.width / 2, -b.size.height / 2, b.size.width, b.size.height);
        ctx.restore();
    });
}


// --- Main Hook ---

interface UseGameEngineProps {
  isPaused: boolean;
  difficulty: Difficulty;
  onGameOver: (score: number, stats: GameSessionStats) => void;
  playSound: (sound: SoundEffect) => void;
  stopSound: (sound: SoundEffect) => void;
  onPlayerHit: () => void;
  isDemoMode: boolean;
  gameAreaRef: React.RefObject<HTMLDivElement>;
  particleCanvasRef: React.RefObject<HTMLCanvasElement>;
  startLevel: number | null;
}

export const useGameEngine = ({
  isPaused,
  difficulty,
  onGameOver,
  playSound,
  stopSound,
  onPlayerHit,
  isDemoMode,
  gameAreaRef,
  particleCanvasRef,
  startLevel,
}: UseGameEngineProps) => {
  const gameStateRef = useRef<GameEngineState>(initializeGameState(difficulty, startLevel || 1));
  const particleSpawner = useRef(new ParticleSpawner());
  const ufoWasPresentRef = useRef(false);
  const laserSoundPlaying = useRef(false);
  const [, setTick] = useState(0); // Used to force re-renders

  const inputStateRef = useInputHandler(gameAreaRef);
  const { update: updateGameState } = useGameStateManager(gameStateRef, onGameOver, devSettingsRef);
  const animationFrameId = useRef<number | null>(null);
  const lastTime = useRef<number>(performance.now());
  const lastStatsUpdateTime = useRef(0);
  
  const processDevCommands = useCallback(() => {
    const state = gameStateRef.current;
    const commands = devCommandsRef.current;
    const playerConfig = gameConfig.player!;
    const ufoConfig = gameConfig.ufo!;
    const powerUpConfig = gameConfig.powerUps!;
    if (commands.length === 0) return;

    commands.forEach(cmd => {
        switch(cmd.type) {
            case 'spawnUfo':
                if (!state.ufo) {
                    playSound('ufo');
                    state.ufo = {
                        id: `ufo_dev_${Date.now()}`,
                        position: { x: -ufoConfig.size.width, y: ufoConfig.yPosition },
                        size: { ...ufoConfig.size },
                        velocity: { x: ufoConfig.baseSpeed, y: 0 },
                    };
                }
                break;
            case 'spawnPowerUp':
                const type = cmd.payload as PowerUpType;
                state.powerUps.push({
                    id: `powerup_dev_${type}_${Date.now()}`,
                    type: type,
                    position: { x: state.player.position.x + playerConfig.size.width / 2 - powerUpConfig.size / 2, y: state.player.position.y - powerUpConfig.devSpawnYOffset },
                    size: { width: powerUpConfig.size, height: powerUpConfig.size }
                });
                break;
            case 'addLife':
                state.player.lives = Math.min(playerConfig.maxLives, state.player.lives + 1);
                break;
            case 'removeLife':
                state.player.lives = Math.max(0, state.player.lives - 1);
                break;
        }
    });

    devCommandsRef.current = [];
  }, [playSound]);

  const gameLoop = useCallback(() => {
    const now = performance.now();
    const delta = now - lastTime.current;
    lastTime.current = now;
    
    let logicTime = 0;

    if (!isPaused) {
      const logicStartTime = performance.now();
      const currentState = gameStateRef.current;
      const spawner = particleSpawner.current;
      const soundsToPlay = new Set<SoundEffect>();
      const devSettings = devSettingsRef.current;
      const deltaMultiplier = delta / TARGET_FRAME_TIME;
      const isFiring = useGameStore.getState().isFiring;
      
      currentState.sessionStats.survivalTime += delta;
      
      const ufoPreviouslyPresent = ufoWasPresentRef.current;

      processDevCommands();

      const currentInput = processInput(currentState, isDemoMode, inputStateRef);
      
      runGameLogic(
          currentState,
          currentInput,
          delta,
          deltaMultiplier,
          spawner,
          soundsToPlay,
          onPlayerHit,
          devSettings,
          isFiring,
      );
      
      // State manager runs last to determine next state
      updateGameState(delta);
      const logicEndTime = performance.now();
      logicTime = logicEndTime - logicStartTime;


      // Play all queued sounds for this frame
      soundsToPlay.forEach(sound => playSound(sound));

      // Check if UFO has disappeared and stop its sound
      const ufoCurrentlyPresent = !!currentState.ufo;
      if (ufoPreviouslyPresent && !ufoCurrentlyPresent) {
          stopSound('ufo');
      }
      ufoWasPresentRef.current = ufoCurrentlyPresent;

      // Check laser state
      const laserCurrentlyActive = !!currentState.laserBeam;
      if (laserCurrentlyActive && !laserSoundPlaying.current) {
        playSound('laser');
        laserSoundPlaying.current = true;
      } else if (!laserCurrentlyActive && laserSoundPlaying.current) {
        stopSound('laser');
        laserSoundPlaying.current = false;
      }


      // To ensure React detects changes in nested objects and arrays,
      // we create new shallow copies of the parts of the state that have been mutated.
      gameStateRef.current = {
        ...currentState,
        player: {
          ...currentState.player,
          powerUps: { ...currentState.player.powerUps },
        },
        aliens: [...currentState.aliens],
        bullets: [...currentState.bullets],
        alienBullets: [...currentState.alienBullets],
        powerUps: [...currentState.powerUps],
        particles: [...currentState.particles],
        sessionStats: { ...currentState.sessionStats },
      };
      
      currentSessionStatsRef.current = currentState.sessionStats;
      if (now - lastStatsUpdateTime.current > SESSION_STATS_UPDATE_INTERVAL) {
        useGameStore.getState().setCurrentSessionStats(currentState.sessionStats);
        lastStatsUpdateTime.current = now;
      }
      
      renderCanvas(currentState, particleCanvasRef);

      // Force a re-render to push the new state to the UI
      setTick(t => t + 1);
    }
    
    // Performance data logging for Dev Panel
    performanceDataRef.current.push({ timestamp: now, frameTime: delta, logicTime });
    if (performanceDataRef.current.length > MAX_PERF_DATA_POINTS) {
        performanceDataRef.current.shift();
    }
    
    animationFrameId.current = requestAnimationFrame(gameLoop);
  }, [isPaused, isDemoMode, onPlayerHit, playSound, stopSound, updateGameState, inputStateRef, processDevCommands, particleCanvasRef]);

  // Handle page visibility to pause/resume the game loop, optimizing CPU usage.
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        // Audio is handled globally in App.tsx
        if (animationFrameId.current) {
          cancelAnimationFrame(animationFrameId.current);
          animationFrameId.current = null;
        }
      } else {
        // Audio is handled globally in App.tsx
        if (animationFrameId.current === null) {
          lastTime.current = performance.now();
          animationFrameId.current = requestAnimationFrame(gameLoop);
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [gameLoop]);

  useEffect(() => {
    // This effect now only runs once to initialize the game state and start the loop.
    // Level resets are handled inside the gameStateManager.
    gameStateRef.current = initializeGameState(difficulty, startLevel || 1);
    particleSpawner.current.clear();
    lastTime.current = performance.now();
    ufoWasPresentRef.current = !!gameStateRef.current.ufo;
    performanceDataRef.current = []; // Clear perf data on new game
    currentSessionStatsRef.current = gameStateRef.current.sessionStats; // Init session ref
    
    animationFrameId.current = requestAnimationFrame(gameLoop);
    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      // Stop any continuous sounds on unmount
      if (laserSoundPlaying.current) {
        stopSound('laser');
        laserSoundPlaying.current = false;
      }
      if (ufoWasPresentRef.current) {
        stopSound('ufo');
        ufoWasPresentRef.current = false;
      }
      // Also clear canvas on unmount
      const canvas = particleCanvasRef.current;
       if (canvas) {
        const context = canvas.getContext('2d');
        if (context) {
          context.clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    };
  }, [difficulty, startLevel, gameLoop, particleCanvasRef, stopSound]); 

  return { state: gameStateRef.current };
};