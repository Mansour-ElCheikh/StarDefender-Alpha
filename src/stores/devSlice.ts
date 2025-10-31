import { StateCreator } from 'zustand';
import type { GameStore, DevSettings, DevCommand, Difficulty } from '../../types';
import { gameConfig, getInitialDevSettings } from '../config';
import { devSettingsRef, devCommandsRef, sessionLogRef, currentSessionStatsRef } from '../../contexts/GameContext';

const dummyDevSettings: DevSettings = {
    isInvincible: false, forceNextLevel: 'none', isSwarmPaused: false, isAlienShootingPaused: false,
    alienFormationSpeed: 0, alienDiveChance: 0, alienFireRate: 0, maxSimultaneousDiversNormal: 0, maxSimultaneousDiversChallenge: 0,
    diveSpeedTargetedEasy: 0, diveSpeedTargetedMedium: 0, diveSpeedTargetedHard: 0,
    diveSpeedArcadeEasy: 0, diveSpeedArcadeMedium: 0, diveSpeedArcadeHard: 0,
    diveSpeedMaxBonus: 0, arcadeDiveAmplitude: 0, arcadeDiveFrequency: 0,
};

export interface DevSlice {
    devSettings: DevSettings;
    setDevSetting: <K extends keyof DevSettings>(key: K, value: DevSettings[K]) => void;
    setDevSettingsObject: (settings: DevSettings) => void;
    resetDevSettings: (difficulty: Difficulty) => DevSettings;
    addDevCommand: (command: DevCommand) => void;
}

export const createDevSlice: StateCreator<GameStore, [], [], DevSlice> = (set, get) => ({
    devSettings: dummyDevSettings,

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
    
    setDevSettingsObject: (settings) => {
        devSettingsRef.current = settings;
        set({ devSettings: settings });
    },

    resetDevSettings: (difficulty) => {
        const newSettings = getInitialDevSettings(gameConfig, difficulty);
        devSettingsRef.current = newSettings;
        set({ devSettings: newSettings });
        return newSettings;
    },
});