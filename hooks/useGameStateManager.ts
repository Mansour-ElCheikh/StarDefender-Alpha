// FIX: Add React import for React types.
import React, { useRef, useCallback } from 'react';
import type { GameEngineState, DevSettings, GameSessionStats } from '../types';
import { resetLevel } from '../engine/gameStateSystem';
import { gameConfig, getMergedLevelSettings } from '../src/config';
import { useGameStore } from '../contexts/GameContext';

export const useGameStateManager = (
    stateRef: React.MutableRefObject<GameEngineState>,
    onGameOver: (score: number, stats: GameSessionStats) => void,
    devSettingsRef: React.RefObject<DevSettings>,
) => {
    const update = useCallback((delta: number) => {
        const state = stateRef.current;
        const devSettings = devSettingsRef.current;
        const gameplayConfig = gameConfig.gameplay!;
        if (!devSettings) return;

        // Check for game over condition first
        if (state.player.lives <= 0 && state.status !== 'gameOver') {
            state.status = 'gameOver';
            state.sessionStats.finalLevel = state.level;
            state.sessionStats.finalScore = state.score;
            onGameOver(state.score, state.sessionStats);
            return;
        }

        const invasionLine = state.player.position.y;
        for (const alien of state.aliens) {
            if (state.status === 'playing' && alien.status === 'alive' && alien.position.y + alien.size.height >= invasionLine) {
                state.status = 'gameOver';
                state.sessionStats.finalLevel = state.level;
                state.sessionStats.finalScore = state.score;
                onGameOver(state.score, state.sessionStats);
                return;
            }
        }

        switch (state.status) {
            case 'getReady':
                state.getReadyTimer -= delta;
                if (state.getReadyTimer <= 0) {
                    state.status = state.boss ? 'bossBattle' : 'playing';
                }
                break;

            case 'playing':
                if (state.aliens.length === 0) {
                    state.status = 'levelComplete';
                    state.levelCompleteTimer = gameplayConfig.getReadyDuration;
                }
                break;

            case 'bossBattle':
                if (state.boss && state.boss.defeatedPhase === 'finished') {
                    state.status = 'levelComplete';
                    state.levelCompleteTimer = gameplayConfig.getReadyDuration + gameplayConfig.bossVictoryPause;
                    state.score += gameplayConfig.scoring.boss.defeatBonus * Math.floor(state.level / gameplayConfig.bossLevelInterval);
                }
                break;

            case 'levelComplete':
                state.levelCompleteTimer -= delta;
                if (state.levelCompleteTimer <= 0) {
                    const nextLevel = state.level + 1;
                    const newSettings = getMergedLevelSettings(nextLevel, state.difficulty);
                    
                    // Update the ref for the next engine tick
                    devSettingsRef.current = newSettings;
                    // Update the store for the UI
                    useGameStore.getState().setDevSettingsObject(newSettings);
        
                    // Now reset the level, which will use the updated settings
                    resetLevel(state, newSettings);
                }
                break;
        }
    }, [onGameOver, stateRef, devSettingsRef]);

    return { update };
};