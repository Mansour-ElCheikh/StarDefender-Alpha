import React from 'react';
import { create, StateCreator } from 'zustand';
import type { GameStore, DevSettings, DevCommand, PerfData, GameSessionStats, SessionLog, FontTheme } from '../types';

import { createGameSlice } from '../src/stores/gameSlice';
import { createUiSlice } from '../src/stores/uiSlice';
import { createAudioSlice } from '../src/stores/audioSlice';
import { createDevSlice } from '../src/stores/devSlice';
import { createLeaderboardSlice } from '../src/stores/leaderboardSlice';
import { createSessionSlice } from '../src/stores/sessionSlice';
import { createInputSlice } from '../src/stores/inputSlice';

const dummyDevSettings: DevSettings = {
    isInvincible: false, forceNextLevel: 'none', isSwarmPaused: false, isAlienShootingPaused: false,
    alienFormationSpeed: 0, alienDiveChance: 0, alienFireRate: 0, maxSimultaneousDiversNormal: 0, maxSimultaneousDiversChallenge: 0,
    diveSpeedTargetedEasy: 0, diveSpeedTargetedMedium: 0, diveSpeedTargetedHard: 0,
    diveSpeedArcadeEasy: 0, diveSpeedArcadeMedium: 0, diveSpeedArcadeHard: 0,
    diveSpeedMaxBonus: 0, arcadeDiveAmplitude: 0, arcadeDiveFrequency: 0,
};


// Refs for the game engine to use without triggering re-renders
export const devSettingsRef: React.MutableRefObject<DevSettings> = { current: dummyDevSettings };
export const devCommandsRef: React.MutableRefObject<DevCommand[]> = { current: [] };
export const performanceDataRef: React.MutableRefObject<PerfData[]> = { current: [] };
export const currentSessionStatsRef: React.MutableRefObject<GameSessionStats | null> = { current: null };
export const sessionLogRef: React.MutableRefObject<SessionLog | null> = { current: null };


// FIX: Correctly type the combined slice creator. It receives the full GameStore state creator functions but returns an object that omits the 'reset' function.
const allSlices: StateCreator<GameStore, [], [], Omit<GameStore, 'reset'>> = (...a) => ({
    ...createGameSlice(...a),
    ...createUiSlice(...a),
    ...createAudioSlice(...a),
    ...createDevSlice(...a),
    ...createLeaderboardSlice(...a),
    ...createSessionSlice(...a),
    ...createInputSlice(...a),
});

export const useGameStore = create<GameStore>()((set, get, api) => {
    const initialState = allSlices(set, get, api);
    const stateToReset = Object.fromEntries(
        Object.entries(initialState).filter(([, value]) => typeof value !== 'function')
    );

    return {
        ...initialState,
        reset: () => {
            // FIX: Use a partial update to reset state values. `replace: true` is invalid here because stateToReset is not a full GameStore object (it's missing functions).
            set(stateToReset);
        },
    };
});