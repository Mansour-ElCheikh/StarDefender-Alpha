import { StateCreator } from 'zustand';
import type { GameStore, FontTheme, UiSlice } from '../types';

const safeGetLocalStorage = (key: string, defaultValue: any): any => {
    try {
        const item = localStorage.getItem(key);
        return item ? JSON.parse(item) : defaultValue;
    } catch (e) {
        console.warn(`Could not read from localStorage for key "${key}":`, e);
        return defaultValue;
    }
};

const safeSetLocalStorage = (key: string, value: any) => {
    try {
        localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {
        console.warn(`Could not write to localStorage for key "${key}":`, e);
    }
};

export const createUiSlice: StateCreator<GameStore, [], [], UiSlice> = (set) => ({
    uiScale: 1,
    isSettingsOpen: false,
    isDevPanelOpen: false,
    font: safeGetLocalStorage('fontTheme', 'Orbitron') as FontTheme,
    isVibrationEnabled: safeGetLocalStorage('isVibrationEnabled', true),
    loadingError: null,
    setUiScale: (scale) => set({ uiScale: scale }),
    toggleSettings: () => set(state => ({ isSettingsOpen: !state.isSettingsOpen })),
    toggleDevPanel: () => set(state => ({ isDevPanelOpen: !state.isDevPanelOpen })),
    setFont: (font) => {
        safeSetLocalStorage('fontTheme', font);
        set({ font });
    },
    toggleVibration: () => set(state => {
        const newValue = !state.isVibrationEnabled;
        safeSetLocalStorage('isVibrationEnabled', newValue);
        return { isVibrationEnabled: newValue };
    }),
    setLoadingError: (errorInfo) => set({ loadingError: errorInfo }),
});