import { StateCreator } from 'zustand';
import type { GameStore, GameState, Difficulty, GameSessionStats, GameConfig } from '../../types';
import { audioManager } from '../audioManager';
import { getMergedLevelSettings } from '../config';
import { devSettingsRef, devCommandsRef, sessionLogRef } from '../../contexts/GameContext';

export interface GameSlice {
    gameState: GameState;
    difficulty: Difficulty;
    lastScore: number | null;
    isUserInteracted: boolean;
    devStartLevel: number | null;
    setGameState: (gameState: GameState) => void;
    setDifficulty: (difficulty: Difficulty) => void;
    startGame: (options: { difficulty: Difficulty; startLevel?: number; isDemo?: boolean }) => void;
    handleGameOver: (score: number, stats: GameSessionStats) => void;
    backToIntro: () => void;
    initializeFromConfig: (config: GameConfig) => void;
}

function generateUUID(): string {
  // A simple RFC4122 version 4 compliant UUID generator
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0, v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

const PLAYER_ID_KEY = 'stardefender_playerId';

function getPlayerId(): string {
  try {
    let playerId = localStorage.getItem(PLAYER_ID_KEY);
    if (!playerId) {
      playerId = generateUUID();
      localStorage.setItem(PLAYER_ID_KEY, playerId);
    }
    return playerId;
  } catch (e) {
    console.warn('Could not access localStorage for player ID. Using a temporary ID.');
    return 'temp-id-' + Date.now();
  }
}

export const createGameSlice: StateCreator<GameStore, [], [], GameSlice> = (set, get) => ({
    gameState: 'loading',
    difficulty: 'medium',
    lastScore: null,
    isUserInteracted: false,
    devStartLevel: null,
    
    setGameState: (gameState) => set({ gameState }),

    setDifficulty: (difficulty) => set({ difficulty }),

    startGame: (options) => {
        const { difficulty, startLevel = 1, isDemo = false } = options;
        if (!isDemo) {
            audioManager.unlockAndStart();
        }
        const finalSettings = getMergedLevelSettings(startLevel, difficulty);
        devSettingsRef.current = finalSettings;
        devCommandsRef.current = [];

        const playerId = getPlayerId();

        // Initialize session log
        sessionLogRef.current = {
            playerId: playerId,
            startTime: new Date().toISOString(),
            difficulty: difficulty,
            isDemo: isDemo,
            initialSettings: { ...finalSettings },
            calibrationChanges: [],
            finalStats: {} as GameSessionStats, // Will be populated on game over
        };

        set({
            isUserInteracted: !isDemo,
            lastScore: null,
            lastSessionLog: null,
            currentSessionStats: null,
            difficulty,
            devSettings: finalSettings,
            devStartLevel: startLevel || null,
            gameState: 'getReady',
            isSettingsOpen: false, // Ensure settings are closed on game start
        });
        get().play('start');
        get().play('bgm');
    },

    handleGameOver: (score, stats) => {
        const finalLog = sessionLogRef.current;
        if (finalLog) {
            finalLog.finalStats = stats;
        }
        
        get().stopAllSounds(); // Stop all looping sounds like UFO, laser, and BGM.
        
        set({
            lastScore: score,
            lastSessionLog: finalLog,
            currentSessionStats: null, // Clear current stats on game over
            gameState: 'gameOver',
            isSettingsOpen: false, // Ensure settings are closed
        });
        get().play('gameOver');

        // Automatically save the session log to the new endpoint
        get().saveLastSessionLog();
    },

    backToIntro: () => {
        get().play('select');
        set({ devStartLevel: null, gameState: 'intro', isSettingsOpen: false });
    },

    initializeFromConfig: (config) => {
        // This is called after the config is loaded.
        // It properly initializes the dev settings from the config.
        const difficulty = get().difficulty;
        const newSettings = get().resetDevSettings(difficulty);

        // On first load, if volumes are not in local storage, set them from the config defaults.
        if (localStorage.getItem('sfxVolume') === null) {
            get().setSfxVolume(config.audio.defaultSfxVolume);
        }
        if (localStorage.getItem('bgmVolume') === null) {
            get().setBgmVolume(config.audio.defaultBgmVolume);
        }
        
        // This also transitions the game from 'loading' to 'intro'
        set({ 
            devSettings: newSettings, 
            gameState: 'intro' 
        });
    },
});