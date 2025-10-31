import React, { useRef, useCallback } from 'react';
import type { GameEngineState, DevSettings, GameSessionStats, GameState, LevelDesign } from '../types';
import { gameConfig, getMergedLevelSettings, getLevelDesign } from '../src/config';
import { useGameStore } from '../contexts/GameContext';
import { setupBossSystem } from '../engine/bossSystem';
import { audioManager } from '../src/audioManager';
// FIX: Removed import of GAME_HEIGHT from constants, as this value should come from the loaded game configuration.

export const useGameStateManager = (
    stateRef: React.MutableRefObject<GameEngineState>,
    onGameOver: (score: number, stats: GameSessionStats) => void,
    devSettingsRef: React.RefObject<DevSettings>,
) => {
    const update = useCallback((delta: number) => {
        const state = stateRef.current;
        const devSettings = devSettingsRef.current;
        const gameplayConfig = gameConfig.gameplay!;
        // FIX: Added engineConfig to access dynamic game dimensions.
        const engineConfig = gameConfig.engine!;
        if (!devSettings) return;

        // Check for game over condition first
        if (state.player.lives <= 0 && state.status !== 'gameOver') {
            state.status = 'gameOver';
            state.sessionStats.finalLevel = state.level;
            state.sessionStats.finalScore = state.score;
            onGameOver(state.score, state.sessionStats);
            return; // Stop processing on game over
        }
        
        const activeAliens = state.pools.aliens.getActiveObjects();

        // Invasion check
        if (state.status !== 'gameOver') {
            const invasionLine = state.player.position.y;
            for (const alien of activeAliens) {
                if (state.status === 'playing' && alien.status === 'alive' && alien.position.y + alien.size.height >= invasionLine) {
                    state.status = 'gameOver';
                    state.sessionStats.finalLevel = state.level;
                    state.sessionStats.finalScore = state.score;
                    onGameOver(state.score, state.sessionStats);
                    return; // Stop processing on game over
                }
            }
        }


        if (state.status !== 'gameOver') {
            switch (state.status) {
                case 'getReady':
                    state.getReadyTimer -= delta;
                    // The transition to playing should happen only after the countdown is done,
                    // the manifest has been fully generated, and all aliens have been created from it.
                    if (state.getReadyTimer <= 0 && state.manifestGenerator?.isComplete && state.alienManifest.length === 0) {
                        state.status = state.boss ? 'bossBattle' : 'playing';
                    }
                    break;
    
                case 'playing':
                    if (activeAliens.filter(a => a.type !== 'minion').length === 0) {
                        state.status = 'levelComplete';
                        state.player.isExiting = true; // Start exit animation
                        useGameStore.getState().play('shipExit');
                        state.levelCompleteTimer = gameplayConfig.levelCompleteDuration;

                        const nextLevelDesign = getLevelDesign(state.level + 1);
                        if (nextLevelDesign.type !== 'boss') {
                            state.manifestGenerator = {
                                pattern: nextLevelDesign.pattern,
                                difficulty: state.difficulty,
                                currentRow: 0,
                                isComplete: false,
                            };
                        } else {
                            // For boss levels, manifest is empty, generator is immediately complete.
                            state.manifestGenerator = {
                                pattern: '',
                                difficulty: state.difficulty,
                                currentRow: 0,
                                isComplete: true,
                            };
                            state.alienManifest = [];
                        }
                    }
                    break;
    
                case 'bossBattle':
                    if (state.boss && state.boss.defeatedPhase === 'finished') {
                        state.status = 'levelComplete';
                        state.player.isExiting = true; // Start exit animation
                        useGameStore.getState().play('shipExit');
                        state.levelCompleteTimer = gameplayConfig.levelCompleteDuration + gameplayConfig.bossVictoryPause;
                        state.score += gameplayConfig.scoring.boss.defeatBonus * Math.floor(state.level / gameplayConfig.bossLevelInterval);
                        
                        // FIX: Prepare the manifest generator for the NEXT level, just like in the 'playing' state.
                        const nextLevelDesign = getLevelDesign(state.level + 1);
                        if (nextLevelDesign.type !== 'boss') {
                            state.manifestGenerator = {
                                pattern: nextLevelDesign.pattern,
                                difficulty: state.difficulty,
                                currentRow: 0,
                                isComplete: false,
                            };
                        } else {
                            // This case handles back-to-back boss levels if configured.
                            state.manifestGenerator = {
                                pattern: '',
                                difficulty: state.difficulty,
                                currentRow: 0,
                                isComplete: true,
                            };
                            state.alienManifest = [];
                        }
                    }
                    break;
    
                case 'levelComplete':
                    state.levelCompleteTimer -= delta;
                    if (state.levelCompleteTimer <= 0 && state.manifestGenerator?.isComplete) {
                       state.status = 'transitioning';
                       state.transitionStep = 0;
                    }
                    break;

                case 'transitioning':
                    // This new state spreads the `resetLevel` work over multiple frames.
                    // Each step is one small, non-blocking piece of logic.
                    switch (state.transitionStep) {
                        case 0: // Step 1: Release all pooled objects and stop sounds.
                            Object.values(state.pools).forEach(pool => (pool as any).releaseAll());
                            audioManager.stopLoopingSfx();
                            state.laserBeam = null;
                            state.transitionStep++;
                            break;
                        
                        case 1: // Step 2: Handle player state reset and power-up carry-over.
                            state.player.isExiting = false;
                            state.player.isEntering = true;
                            useGameStore.getState().play('shipEnter');
                            // FIX: Use gameHeight from engineConfig instead of a hardcoded constant.
                            state.player.position.y = engineConfig.gameHeight; // Move player offscreen to fly in
                            
                            const powerUps = state.player.powerUps;
                            const powerUpConfig = gameConfig.powerUps!;
                            const standardBonus = powerUpConfig.bonusDuration;
                            const laserBonus = powerUpConfig.laserBonusDuration;
                            if (powerUps.rapidFireTimer > 0) {
                                const newTime = Math.min(powerUps.rapidFireTimer, standardBonus);
                                powerUps.rapidFireTimer = newTime; powerUps.rapidFireMax = newTime;
                            }
                            if (powerUps.spreadShotTimer > 0) {
                                const newTime = Math.min(powerUps.spreadShotTimer, standardBonus);
                                powerUps.spreadShotTimer = newTime; powerUps.spreadShotMax = newTime;
                            }
                            if (powerUps.tripleShotTimer > 0) {
                                const newTime = Math.min(powerUps.tripleShotTimer, standardBonus);
                                powerUps.tripleShotTimer = newTime; powerUps.tripleShotMax = newTime;
                            }
                            if (powerUps.laserTimer > 0) {
                                const newTime = Math.min(powerUps.laserTimer, laserBonus);
                                powerUps.laserTimer = newTime; powerUps.laserMax = newTime;
                            }
                            state.transitionStep++;
                            break;

                        case 2: // Step 3: Increment level and reset level-specific flags.
                            state.level++;
                            state.rareDropOccurredInLevel = false;
                            state.finalRushTriggeredInLevel = false;
                            state.formation.x = 0;
                            state.formation.y = 0;
                            state.formation.dx = gameConfig.aliens!.difficultySettings[state.difficulty].formationSpeed;
                            state.transitionStep++;
                            break;

                        case 3: // Step 4: Set up the next level's configuration (boss, challenge, etc.).
                            const nextLevel = state.level;
                            const newSettings = getMergedLevelSettings(nextLevel, state.difficulty);
                            devSettingsRef.current = newSettings;
                            useGameStore.getState().setDevSettingsObject(newSettings); // Update UI store

                            const levelDesign = getLevelDesign(nextLevel);
                            let levelType: LevelDesign['type'] = levelDesign.type;
                            if (newSettings.forceNextLevel !== 'none') {
                                levelType = newSettings.forceNextLevel;
                            }
                            state.isChallengeLevel = levelType === 'challenge';
                            state.boss = levelType === 'boss' ? setupBossSystem(state.level) : null;
                            state.transitionStep++;
                            break;

                        case 4: // Final Step: Transition to 'getReady'.
                            state.status = 'getReady';
                            state.getReadyTimer = gameplayConfig.getReadyDuration;
                            state.transitionStep = 0; // Reset for next time
                            break;
                    }
                    break;
            }
        }

    }, [onGameOver, stateRef, devSettingsRef]);

    return { update };
};
