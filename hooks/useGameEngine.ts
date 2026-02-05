import React, { useEffect, useRef, useState } from 'react';
import type {
  GameEngineState,
  Difficulty,
  SoundEffect,
  InputState,
  PowerUpType,
  GameSessionStats,
  AlienManifestItem,
  QuadtreeData,
  CollidableEntity,
} from '../types';
import { initializeGameState } from '../engine/gameStateSystem';
import { updatePlayerSystem } from '../engine/playerSystem';
import { updateAliensSystem, generateManifestChunk } from '../engine/alienSystem';
import { updateBulletsSystem, handleShootingSystem } from '../engine/bulletSystem';
import { updateCollisionSystem } from '../engine/collisionSystem';
import { updateUfoSystem } from '../engine/ufoSystem';
import { updatePowerUpsSystem } from '../engine/powerUpSystem';
import { updateLaserSystem } from '../engine/laserSystem';
import { updateParticlesSystem } from '../engine/particleSystem';
import { updateBossSystem } from '../engine/bossSystem';
import { ParticleSpawner } from '../engine/spawnerSystem';
import { runDemoAISystem } from '../engine/aiSystem';
import { renderSystem } from '../engine/renderSystem';
import { useInputHandler } from './useInputHandler';
import { useGameStateManager } from './useGameStateManager';
import {
  devSettingsRef,
  devCommandsRef,
  useGameStore,
  performanceDataRef,
  currentSessionStatsRef,
} from '../contexts/GameContext';
import { gameConfig } from '../src/config';
import { audioManager } from '../src/audioManager';
import { Rectangle } from '../src/engine/Quadtree';

// --- Helper Functions for Game Loop ---

function processInput(
  currentState: GameEngineState,
  isDemoMode: boolean,
  inputStateRef: React.RefObject<InputState>
): InputState {
  const currentInput = inputStateRef.current;
  if (!currentInput) {
    // Safety check
    return {
      keysPressed: {},
      mousePosition: { x: 0, y: 0 },
      isFiring: false,
      activeInputMethod: 'mouse',
    };
  }

  if (isDemoMode) {
    return runDemoAISystem(currentState);
  }

  return currentInput;
}

function createAlienFromManifest(
  manifestItem: AlienManifestItem,
  alienPool: GameEngineState['pools']['aliens']
): void {
  const alien = alienPool.get();
  if (!alien) return;

  const config = gameConfig.aliens!;
  const alienTypeConfig = config[manifestItem.type] || {};
  alien.position = { ...manifestItem.initialFormationPosition };
  alien.size = { ...config.size };
  alien.velocity = { x: 0, y: 0 };
  alien.type = manifestItem.type;
  alien.health = alienTypeConfig.health || 1;
  alien.status = 'alive';
  alien.initialFormationPosition = { ...manifestItem.initialFormationPosition };
  alien.isReturning = false;
  alien.diveParams = undefined;
  alien.hitTimer = 0;
}

function populateQuadtree(state: GameEngineState): void {
  const { quadtree, player, boss, pools } = state;
  const { aliens, bullets, alienBullets, ufo, powerUps, enemyBeams, disruptorOrbs } = pools;

  quadtree.clear();

  const insert = (entity: CollidableEntity, type: QuadtreeData['type']) => {
    if ('isActive' in entity && !entity.isActive && type !== 'player' && type !== 'boss') return;
    quadtree.insert({
      bounds: new Rectangle(
        entity.position.x,
        entity.position.y,
        entity.size.width,
        entity.size.height
      ),
      data: { type, entity },
    });
  };

  insert(player, 'player');
  if (boss && boss.defeatedPhase === 'waiting') insert(boss, 'boss');
  aliens.getActiveObjects().forEach((a) => insert(a, 'alien'));
  bullets.getActiveObjects().forEach((b) => insert(b, 'playerBullet'));
  alienBullets.getActiveObjects().forEach((b) => insert(b, 'alienBullet'));
  ufo.getActiveObjects().forEach((u) => insert(u, 'ufo'));
  powerUps.getActiveObjects().forEach((p) => insert(p, 'powerUp'));
  enemyBeams.getActiveObjects().forEach((b) => insert(b, 'enemyBeam'));
  disruptorOrbs.getActiveObjects().forEach((d) => insert(d, 'disruptorOrb'));
}

/** Single fixed-timestep tick: quadtree, state update, systems, collision, particles, dev commands. */
function runOneTick(
  state: GameEngineState,
  input: InputState,
  targetFrameTime: number,
  deps: {
    particleSpawner: ParticleSpawner;
    soundsToPlay: Set<SoundEffect>;
    soundsToStop: Set<SoundEffect>;
    onPlayerHit: () => void;
    updateGameState: (delta: number) => void;
  }
): void {
  const engineConfig = gameConfig.engine!;
  populateQuadtree(state);
  deps.updateGameState(targetFrameTime);
  generateManifestChunk(state);
  if (state.alienManifest.length > 0 && state.status === 'getReady') {
    const batchSize = gameConfig.gameplay!.alienSetupBatchSize;
    const itemsToProcess = state.alienManifest.splice(0, batchSize);
    itemsToProcess.forEach((item) => {
      createAlienFromManifest(item, state.pools.aliens);
      state.pools.alienManifestItems.release(item);
    });
  }
  updatePlayerSystem(state, input, targetFrameTime, 1);
  updateAliensSystem(state, targetFrameTime, 1, deps.particleSpawner, devSettingsRef.current);
  updateBulletsSystem(state, targetFrameTime, 1);
  handleShootingSystem(
    state,
    targetFrameTime,
    deps.soundsToPlay,
    input.isFiring,
    devSettingsRef.current
  );
  updateUfoSystem(state, 1, deps.soundsToPlay, deps.soundsToStop);
  updatePowerUpsSystem(state, targetFrameTime, 1);
  updateLaserSystem(state);
  if (state.boss) {
    updateBossSystem(state, targetFrameTime, 1, deps.particleSpawner);
  }
  updateCollisionSystem(
    state,
    deps.soundsToPlay,
    deps.onPlayerHit,
    devSettingsRef.current.isInvincible,
    deps.particleSpawner
  );
  updateParticlesSystem(state, targetFrameTime, 1);
  deps.particleSpawner.update(targetFrameTime, state.pools.particles);
  if (devCommandsRef.current.length > 0) {
    devCommandsRef.current.forEach((command) => {
      switch (command.type) {
        case 'spawnUfo': {
          const ufoPool = state.pools.ufo;
          if (ufoPool.getActiveObjects().length === 0) {
            const ufo = ufoPool.get();
            if (ufo) {
              ufo.position = { x: engineConfig.gameWidth / 2, y: gameConfig.ufo!.yPosition };
              ufo.velocity = { x: -gameConfig.ufo!.baseSpeed, y: 0 };
              deps.soundsToPlay.add('ufo');
            }
          }
          break;
        }
        case 'spawnPowerUp': {
          const powerUp = state.pools.powerUps.get();
          if (powerUp) {
            powerUp.type = command.payload as PowerUpType;
            powerUp.position = {
              x: state.player.position.x,
              y: state.player.position.y - gameConfig.powerUps!.devSpawnYOffset,
            };
          }
          break;
        }
        case 'addLife':
          if (state.player.lives < gameConfig.player!.maxLives) state.player.lives++;
          break;
        case 'removeLife':
          if (state.player.lives > 0) state.player.lives--;
          break;
      }
    });
    devCommandsRef.current = [];
  }
  state.sessionStats.survivalTime += targetFrameTime;
}

// --- Main Game Engine Hook ---

interface UseGameEngineProps {
  isPaused: boolean;
  difficulty: Difficulty;
  onGameOver: (score: number, stats: GameSessionStats) => void;
  playSound: (sound: SoundEffect) => void;
  stopSound: (sound: SoundEffect) => void;
  onPlayerHit: () => void;
  isDemoMode: boolean;
  gameAreaRef: React.RefObject<HTMLDivElement>;
  startLevel: number | null;
  particleCanvasRef: React.RefObject<HTMLCanvasElement>;
  entityCanvasRef: React.RefObject<HTMLCanvasElement>;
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
  startLevel,
  particleCanvasRef,
  entityCanvasRef,
}: UseGameEngineProps) => {
  const gameStateRef = useRef<GameEngineState>(initializeGameState(difficulty, startLevel || 1));
  const animationFrameId = useRef<number | null>(null);
  const lastTime = useRef(performance.now());
  const accumulator = useRef(0);
  const particleSpawner = useRef(new ParticleSpawner());
  const soundsToPlay = useRef(new Set<SoundEffect>());
  const soundsToStop = useRef(new Set<SoundEffect>());
  const lastSessionStatsUpdate = useRef<number | null>(null);
  const lastHudUpdate = useRef<number>(0);
  const [, setHudTick] = useState(0);
  const hudTickRef = useRef(() => setHudTick((t) => t + 1));
  hudTickRef.current = () => setHudTick((t) => t + 1);

  const inputStateRef = useInputHandler(gameAreaRef);
  const { update: updateGameState } = useGameStateManager(gameStateRef, onGameOver, devSettingsRef);

  useEffect(() => {
    // Reset and initialize game state when key props change
    gameStateRef.current = initializeGameState(difficulty, startLevel || 1);
    particleSpawner.current.clear();
    lastTime.current = performance.now();
    accumulator.current = 0;
    performanceDataRef.current = [];
    currentSessionStatsRef.current = gameStateRef.current.sessionStats;
    devSettingsRef.current = useGameStore.getState().devSettings;

    // Stop any lingering game sounds from a previous instance, but keep BGM
    audioManager.stopLoopingSfx();
  }, [difficulty, startLevel, isDemoMode]); // Dependency array to re-initialize on new game

  useEffect(() => {
    const engineConfig = gameConfig.engine!;
    const targetFrameTime = 1000 / engineConfig.targetFps;

    const gameLoop = (currentTime: number) => {
      animationFrameId.current = requestAnimationFrame(gameLoop);

      // If paused, just update the lastTime to prevent a large delta on resume, then exit.
      if (isPaused) {
        lastTime.current = currentTime;
        return;
      }

      const delta = currentTime - lastTime.current;
      lastTime.current = currentTime;

      // Cap delta to prevent spiral of death on tab unfocus
      const cappedDelta = Math.min(delta, engineConfig.maxDeltaTime);

      accumulator.current += cappedDelta;

      const logicStartTime = performance.now();

      // Fixed timestep loop
      while (accumulator.current >= targetFrameTime) {
        const currentState = gameStateRef.current;
        const currentInput = processInput(currentState, isDemoMode, inputStateRef);
        runOneTick(currentState, currentInput, targetFrameTime, {
          particleSpawner: particleSpawner.current,
          soundsToPlay: soundsToPlay.current,
          soundsToStop: soundsToStop.current,
          onPlayerHit,
          updateGameState,
        });
        accumulator.current -= targetFrameTime;
      }

      // --- POST-LOGIC ---

      // Play sounds queued during the logic phase
      soundsToPlay.current.forEach((sound) => playSound(sound));
      soundsToPlay.current.clear();

      // Stop sounds queued during the logic phase
      soundsToStop.current.forEach((sound) => stopSound(sound));
      soundsToStop.current.clear();

      // Render the current state
      renderSystem.render(gameStateRef.current, particleCanvasRef, entityCanvasRef);

      // HUD tick so power-up progress bars reflect live timers. During level transition/getReady
      // update every frame so the bar shows the capped carryover values immediately; otherwise throttle.
      const status = gameStateRef.current.status;
      const duringLevelChange = status === 'transitioning' || status === 'getReady';
      const hudUpdateIntervalMs = 100;
      if (
        duringLevelChange ||
        currentTime - lastHudUpdate.current >= hudUpdateIntervalMs
      ) {
        lastHudUpdate.current = currentTime;
        hudTickRef.current();
      }

      // --- METRICS ---
      const logicTime = performance.now() - logicStartTime;
      performanceDataRef.current.push({
        timestamp: currentTime,
        frameTime: delta,
        logicTime: logicTime,
      });
      if (performanceDataRef.current.length > engineConfig.maxPerfDataPoints) {
        performanceDataRef.current.shift();
      }

      const now = performance.now();
      if (
        !lastSessionStatsUpdate.current ||
        now - lastSessionStatsUpdate.current > engineConfig.sessionStatsUpdateInterval
      ) {
        currentSessionStatsRef.current = { ...gameStateRef.current.sessionStats };
        useGameStore.getState().setCurrentSessionStats(gameStateRef.current.sessionStats);
        lastSessionStatsUpdate.current = now;
      }
    };

    animationFrameId.current = requestAnimationFrame(gameLoop);

    return () => {
      if (animationFrameId.current) {
        cancelAnimationFrame(animationFrameId.current);
      }
      renderSystem.clearAllCanvases(particleCanvasRef, entityCanvasRef);
      // Don't stop all sounds here, as BGM should persist if we just pause/unpause
    };
  // inputStateRef intentionally omitted; effect should not re-run when ref identity changes
  // eslint-disable-next-line react-hooks/exhaustive-deps -- reduced deps by design
  }, [
    isPaused,
    onGameOver,
    playSound,
    stopSound,
    onPlayerHit,
    isDemoMode,
    particleCanvasRef,
    entityCanvasRef,
    updateGameState,
  ]);

  return {
    state: gameStateRef.current, // Note: This is a snapshot, not reactive. Use gameStateRef for live data.
    gameStateRef,
    inputStateRef,
  };
};
