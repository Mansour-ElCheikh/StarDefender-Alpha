import { StateCreator } from 'zustand';
import type { GameStore, SoundEffect } from '../../types';
import { audioManager } from '../audioManager';

export interface AudioSlice {
    sfxVolume: number;
    bgmVolume: number;
    isMuted: boolean;
    setSfxVolume: (volume: number) => void;
    setBgmVolume: (volume: number) => void;
    toggleMute: () => void;
    play: (sound: SoundEffect) => void;
    stop: (sound: SoundEffect) => void;
    stopAllSounds: () => void;
}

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