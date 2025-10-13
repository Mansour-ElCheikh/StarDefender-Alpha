import React from 'react';
import { create } from 'zustand';
import type { GameState, Difficulty, HighScore, SoundEffect, DevSettings, DevCommand, GameSessionStats, GameConfig, PerfData, SessionLog, GoogleApiState } from '../types';
import { DEFAULT_SFX_VOLUME, DEFAULT_BGM_VOLUME, LEADERBOARD_FETCH_URL, LEADERBOARD_URL_PLACEHOLDER, LEADERBOARD_SIZE, LEADERBOARD_SUBMIT_URL, LEADERBOARD_REFRESH_DELAY } from '../constants';
import { gameConfig, getInitialDevSettings, getMergedLevelSettings } from '../src/config';
import { audioManager } from '../src/audioManager';
import { googleApiManager } from '../src/googleApiManager';

const dummyDevSettings: DevSettings = {
    isInvincible: false, forceNextLevel: 'none', isSwarmPaused: false, isAlienShootingPaused: false,
    alienFormationSpeed: 0, alienDiveChance: 0, alienFireRate: 0, maxSimultaneousDiversNormal: 0, maxSimultaneousDiversChallenge: 0,
    diveSpeedTargetedEasy: 0, diveSpeedTargetedMedium: 0, diveSpeedTargetedHard: 0,
    diveSpeedArcadeEasy: 0, diveSpeedArcadeMedium: 0, diveSpeedArcadeHard: 0,
    diveSpeedMaxBonus: 0, arcadeDiveAmplitude: 0, arcadeDiveFrequency: 0,
};


interface LeaderboardState {
  scores: HighScore[];
  isLoading: boolean;
  error: string | null;
}

// Refs for the game engine to use without triggering re-renders
export const devSettingsRef: React.MutableRefObject<DevSettings> = { current: dummyDevSettings };
export const devCommandsRef: React.MutableRefObject<DevCommand[]> = { current: [] };
export const performanceDataRef: React.MutableRefObject<PerfData[]> = { current: [] };
export const currentSessionStatsRef: React.MutableRefObject<GameSessionStats | null> = { current: null };
export const sessionLogRef: React.MutableRefObject<SessionLog | null> = { current: null };


interface GameStore {
    gameState: GameState;
    difficulty: Difficulty;
    leaderboardState: LeaderboardState;
    lastScore: number | null;
    currentSessionStats: GameSessionStats | null;
    lastSessionLog: SessionLog | null;
    isUserInteracted: boolean;
    sfxVolume: number;
    bgmVolume: number;
    isMuted: boolean;
    isFiring: boolean;
    uiScale: number;
    isSettingsOpen: boolean;
    devStartLevel: number | null;
    devSettings: DevSettings;
    isDevPanelOpen: boolean;
    googleApiState: GoogleApiState;
    initializeFromConfig: (config: GameConfig) => void;
    startGame: (options: { difficulty: Difficulty; startLevel?: number; isDemo?: boolean }) => void;
    handleGameOver: (score: number, stats: GameSessionStats) => void;
    addNewHighScore: (name: string) => void;
    backToIntro: () => void;
    play: (sound: SoundEffect) => void;
    stop: (sound: SoundEffect) => void;
    setSfxVolume: (volume: number) => void;
    setBgmVolume: (volume: number) => void;
    toggleMute: () => void;
    toggleSettings: () => void;
    setIsFiring: (isFiring: boolean) => void;
    setUiScale: (scale: number) => void;
    setDevSetting: <K extends keyof DevSettings>(key: K, value: DevSettings[K]) => void;
    setDevSettingsObject: (settings: DevSettings) => void;
    resetDevSettings: () => void;
    addDevCommand: (command: DevCommand) => void;
    toggleDevPanel: () => void;
    fetchHighScores: () => Promise<void>;
    setCurrentSessionStats: (stats: GameSessionStats) => void;
    setGoogleApiState: (state: Partial<GoogleApiState>) => void;
    saveLastSessionToSheet: () => Promise<void>;
}

export const useGameStore = create<GameStore>((set, get) => ({
    gameState: 'loading',
    difficulty: 'medium',
    leaderboardState: { scores: [], isLoading: true, error: null },
    lastScore: null,
    currentSessionStats: null,
    lastSessionLog: null,
    isUserInteracted: false,
    devStartLevel: null,
    isDevPanelOpen: false,
    devSettings: dummyDevSettings,
    sfxVolume: DEFAULT_SFX_VOLUME,
    bgmVolume: DEFAULT_BGM_VOLUME,
    isMuted: false,
    isFiring: false,
    uiScale: 1,
    isSettingsOpen: false,
    googleApiState: {
        isApiReady: false,
        isSignedIn: false,
        profile: null,
        saveStatus: 'idle',
        error: null,
    },

    play: (sound) => {
      audioManager.initialize();
      audioManager.play(sound);
    },
    stop: (sound) => audioManager.stop(sound),
    setSfxVolume: (volume) => {
      audioManager.setSfxVolume(volume);
      set({ sfxVolume: volume });
    },
    setBgmVolume: (volume) => {
      audioManager.setBgmVolume(volume);
      set({ bgmVolume: volume });
    },
    toggleMute: () => {
      const newMutedState = audioManager.toggleMute();
      set({ isMuted: newMutedState });
    },

    toggleSettings: () => set(state => ({ isSettingsOpen: !state.isSettingsOpen })),
    setIsFiring: (isFiring) => set({ isFiring }),
    setUiScale: (scale) => set({ uiScale: scale }),
    setCurrentSessionStats: (stats) => set({ currentSessionStats: { ...stats } }),

    toggleDevPanel: () => set(state => ({ isDevPanelOpen: !state.isDevPanelOpen })),
    
    addDevCommand: (command) => {
        devCommandsRef.current.push(command);
    },

    setDevSetting: (key, value) => set(state => {
        const newSettings = { ...state.devSettings, [key]: value };
        
        // Log the change if a session is active and the value has changed
        if (get().gameState === 'playing' && sessionLogRef.current && currentSessionStatsRef.current) {
            const oldValue = state.devSettings[key];
            if (oldValue !== value) {
                sessionLogRef.current.calibrationChanges.push({
                    timestamp: currentSessionStatsRef.current.survivalTime,
                    settingKey: key,
                    oldValue: oldValue,
                    newValue: value,
                });
            }
        }

        devSettingsRef.current = newSettings;
        return { devSettings: newSettings };
    }),
    
    setDevSettingsObject: (settings) => set({ devSettings: settings }),

    resetDevSettings: () => set(state => {
        const newSettings = getInitialDevSettings(gameConfig, state.difficulty);
        devSettingsRef.current = newSettings;
        return { devSettings: newSettings };
    }),

    fetchHighScores: async () => {
        if (LEADERBOARD_FETCH_URL.includes(LEADERBOARD_URL_PLACEHOLDER)) {
            set({ leaderboardState: { isLoading: false, error: "Leaderboard not configured. See constants.ts", scores: [] } });
            return;
        }
        set(state => ({ leaderboardState: { ...state.leaderboardState, isLoading: true, error: null } }));
        try {
            const response = await fetch(LEADERBOARD_FETCH_URL);
            if (!response.ok) throw new Error(`Failed to fetch scores: ${response.statusText}`);
            const csvText = await response.text();
            const rows = csvText.split('\n').slice(1);
            const scores: HighScore[] = rows
                .map(row => {
                    const [date, name, score, difficulty] = row.split(',').map(s => s.trim());
                    if (!name || isNaN(parseInt(score, 10))) return null;
                    return { date, name: name.replace(/"/g, ''), score: parseInt(score, 10), difficulty: difficulty as Difficulty };
                })
                .filter((s): s is HighScore => s !== null)
                .sort((a, b) => b.score - a.score)
                .slice(0, LEADERBOARD_SIZE);
            set({ leaderboardState: { scores, isLoading: false, error: null } });
        } catch (error) {
            console.error("Failed to fetch high scores:", error);
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            set({ leaderboardState: { scores: [], isLoading: false, error: errorMessage } });
        }
    },

    startGame: (options) => {
        const { difficulty, startLevel = 1, isDemo = false } = options;
        if (!isDemo) {
            audioManager.initialize();
        }
        const finalSettings = getMergedLevelSettings(startLevel, difficulty);
        devSettingsRef.current = finalSettings;
        devCommandsRef.current = [];

        // Initialize session log
        sessionLogRef.current = {
            startTime: new Date().toISOString(),
            difficulty: difficulty,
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
            gameState: 'playing',
            isSettingsOpen: false, // Ensure settings are closed on game start
        });
        get().play('start');
    },

    handleGameOver: (score, stats) => {
        const finalLog = sessionLogRef.current;
        if (finalLog) {
            finalLog.finalStats = stats;
        }
        set({
            lastScore: score,
            lastSessionLog: finalLog,
            currentSessionStats: null, // Clear current stats on game over
            gameState: 'gameOver',
            isSettingsOpen: false, // Ensure settings are closed
        });
        get().play('gameOver');
    },

    backToIntro: () => {
        get().play('select');
        set({ devStartLevel: null, gameState: 'intro', isSettingsOpen: false });
    },
    
    addNewHighScore: async (name) => {
        const { lastScore, difficulty } = get();
        if (lastScore === null) return;
        
        const newScorePayload = { name, score: lastScore, difficulty };
        
        try {
            await fetch(LEADERBOARD_SUBMIT_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain;charset=utf-8' },
                body: JSON.stringify(newScorePayload),
                redirect: 'follow',
            });
            console.log("High score submitted for", name);
        } catch (error) {
            console.error("Failed to submit high score:", error);
        } finally {
            setTimeout(() => get().fetchHighScores(), LEADERBOARD_REFRESH_DELAY);
        }
    },

    initializeFromConfig: (config) => {
        const difficulty = get().difficulty;
        const newSettings = getInitialDevSettings(config, difficulty);
        devSettingsRef.current = newSettings;
        set({ devSettings: newSettings, gameState: 'intro' });
    },

    setGoogleApiState: (newState) => {
        set(state => ({
            googleApiState: { ...state.googleApiState, ...newState }
        }));
    },
    
    saveLastSessionToSheet: async () => {
        const { lastSessionLog } = get();
        if (!lastSessionLog) {
            get().setGoogleApiState({ saveStatus: 'error', error: 'No session data to save.'});
            return;
        }

        get().setGoogleApiState({ saveStatus: 'saving', error: null });

        try {
            await googleApiManager.appendSessionLog(lastSessionLog);
            get().setGoogleApiState({ saveStatus: 'success' });
        } catch (error: any) {
            console.error('Failed to save session to Google Sheet:', error);
            const errorMessage = error.result?.error?.message || error.message || 'An unknown error occurred.';
            get().setGoogleApiState({ saveStatus: 'error', error: errorMessage });
        }
    }
}));