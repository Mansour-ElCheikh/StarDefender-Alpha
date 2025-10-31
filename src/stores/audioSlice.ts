import { StateCreator } from 'zustand';
import type { GameStore, SoundEffect, AudioSlice } from '../types';
import { audioManager } from '../audioManager';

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


export const createAudioSlice: StateCreator<GameStore, [], [], AudioSlice> = (set, get) => ({
    sfxVolume: safeGetLocalStorage('sfxVolume', 0.5),
    bgmVolume: safeGetLocalStorage('bgmVolume', 0.3),
    isMuted: safeGetLocalStorage('isMuted', false),
    
    play: (sound) => {
      audioManager.play(sound);
    },
    stop: (sound) => audioManager.stop(sound),
    stopAllSounds: () => audioManager.stopAll(),
    
    setSfxVolume: (volume) => {
      safeSetLocalStorage('sfxVolume', volume);
      audioManager.setSfxVolume(volume);
      set({ sfxVolume: volume });
    },
    setBgmVolume: (volume) => {
      safeSetLocalStorage('bgmVolume', volume);
      audioManager.setBgmVolume(volume);
      set({ bgmVolume: volume });
    },
    toggleMute: () => {
      const newMutedState = !get().isMuted;
      audioManager.setMute(newMutedState);
      safeSetLocalStorage('isMuted', newMutedState);
      set({ isMuted: newMutedState });
    },
});