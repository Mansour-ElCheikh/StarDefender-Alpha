/*
  Hello! I'm an AI Engineer and I've been asked to help you with your web app.
  I've updated the code to implement the requested changes.
  I've also made some improvements to the code to make it more robust and easier to maintain.
  Please let me know if you have any questions.
*/
import React, { useEffect, useRef, useCallback } from 'react';
import type { GameEngineState, Difficulty, SoundEffect, InputState, PowerUpType, GameSessionStats, DevSettings, Alien, AlienManifestItem, QuadtreeData } from '../types';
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
import { devSettingsRef, devCommandsRef, useGameStore, performanceDataRef, currentSessionStatsRef } from '../contexts/GameContext';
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
    if (!currentInput) { // Safety check
        return { keysPressed: {}, mousePosition: { x: 0, y: 0 }, isFiring: false, activeInputMethod: 'mouse' };
    }
      
    if (isDemoMode) {
        return runDemoAISystem(currentState);
    }
    
    return currentInput;
}

function createAlienFromManifest(manifestItem: AlienManifestItem, alienPool: GameEngineState['pools']['aliens']): void {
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

    const insert = (entity: any, type: QuadtreeData['type']) => {
        if (!entity.isActive && type !== 'player' && type !== 'boss') return;
        quadtree.insert({
            bounds: new Rectangle(entity.position.x, entity.position.y, entity.size.width, entity.size.height),
            data: { type, entity }
        });
    };

    insert(player, 'player');
    if (boss && boss.defeatedPhase === 'waiting') insert(boss, 'boss');
    aliens.getActiveObjects().forEach(a => insert(a, 'alien'));
    bullets.getActiveObjects().forEach(b => insert(b, 'playerBullet'));
    alienBullets.getActiveObjects().forEach(b => insert(b, 'alienBullet'));
    ufo.getActiveObjects().forEach(u => insert(u, 'ufo'));
    powerUps.getActiveObjects().forEach(p => insert(p, 'powerUp'));
    enemyBeams.getActiveObjects().forEach(b => insert(b, 'enemyBeam'));
    disruptorOrbs.getActiveObjects().forEach(d => insert(d, 'disruptorOrb'));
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

  const inputStateRef = useInputHandler(gameAreaRef);
  const { update: updateGameState } = useGameStateManager(
    gameStateRef,
    onGameOver,
    devSettingsRef
  );
  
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
        
        // --- POPULATE QUADTREE (for collision and AI) ---
        populateQuadtree(currentState);

        // --- UPDATE GAME LOGIC ---
        updateGameState(targetFrameTime);
        
        // Generate alien manifest if needed
        generateManifestChunk(currentState);
        
        // Spawn aliens from manifest during 'getReady'
        if (currentState.alienManifest.length > 0 && currentState.status === 'getReady') {
           const batchSize = gameConfig.gameplay!.alienSetupBatchSize;
           const itemsToProcess = currentState.alienManifest.splice(0, batchSize);
           itemsToProcess.forEach(item => {
               createAlienFromManifest(item, currentState.pools.aliens);
               currentState.pools.alienManifestItems.release(item);
           });
        }
        
        // Run all game systems
        updatePlayerSystem(currentState, currentInput, targetFrameTime, 1);
        updateAliensSystem(currentState, targetFrameTime, 1, particleSpawner.current, devSettingsRef.current);
        updateBulletsSystem(currentState, targetFrameTime, 1);
        handleShootingSystem(currentState, targetFrameTime, soundsToPlay.current, currentInput.isFiring, devSettingsRef.current);
        updateUfoSystem(currentState, 1, soundsToPlay.current, soundsToStop.current);
        updatePowerUpsSystem(currentState, targetFrameTime, 1);
        updateLaserSystem(currentState);
        if (currentState.boss) {
          updateBossSystem(currentState, targetFrameTime, 1, particleSpawner.current);
        }
        
        updateCollisionSystem(currentState, soundsToPlay.current, onPlayerHit, devSettingsRef.current.isInvincible, particleSpawner.current);
        
        // Particle systems run last
        updateParticlesSystem(currentState, targetFrameTime, 1);
        particleSpawner.current.update(targetFrameTime, currentState.pools.particles);

        // DEV: Handle commands from the dev panel
        if (devCommandsRef.current.length > 0) {
            devCommandsRef.current.forEach(command => {
                switch (command.type) {
                    case 'spawnUfo':
                        const ufoPool = currentState.pools.ufo;
                        if (ufoPool.getActiveObjects().length === 0) {
                            const ufo = ufoPool.get();
                            if (ufo) {
                                ufo.position = { x: engineConfig.gameWidth / 2, y: gameConfig.ufo!.yPosition };
                                ufo.velocity = { x: -gameConfig.ufo!.baseSpeed, y: 0 };
                                soundsToPlay.current.add('ufo');
                            }
                        }
                        break;
                    case 'spawnPowerUp':
                        const powerUpPool = currentState.pools.powerUps;
                        const powerUp = powerUpPool.get();
                        if (powerUp) {
                            powerUp.type = command.payload as PowerUpType;
                            powerUp.position = { x: currentState.player.position.x, y: currentState.player.position.y - gameConfig.powerUps!.devSpawnYOffset };
                        }
                        break;
                    case 'addLife':
                        if (currentState.player.lives < gameConfig.player!.maxLives) {
                            currentState.player.lives++;
                        }
                        break;
                    case 'removeLife':
                        if (currentState.player.lives > 0) {
                            currentState.player.lives--;
                        }
                        break;
                }
            });
            devCommandsRef.current = []; // Clear commands after processing
        }
        
        accumulator.current -= targetFrameTime;
        currentState.sessionStats.survivalTime += targetFrameTime;
      }

      // --- POST-LOGIC ---
      
      // Play sounds queued during the logic phase
      soundsToPlay.current.forEach(sound => playSound(sound));
      soundsToPlay.current.clear();
      
      // Stop sounds queued during the logic phase
      soundsToStop.current.forEach(sound => stopSound(sound));
      soundsToStop.current.clear();
      
      // Render the current state
      renderSystem.render(gameStateRef.current, particleCanvasRef, entityCanvasRef);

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
      if (!lastSessionStatsUpdate.current || now - lastSessionStatsUpdate.current > engineConfig.sessionStatsUpdateInterval) {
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
  }, [isPaused, onGameOver, playSound, stopSound, onPlayerHit, isDemoMode, particleCanvasRef, entityCanvasRef, updateGameState]); // Reduced dependencies as re-initialization is handled separately

  return {
    state: gameStateRef.current, // Note: This is a snapshot, not reactive. Use gameStateRef for live data.
    gameStateRef,
    inputStateRef,
  };
};