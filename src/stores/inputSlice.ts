import { StateCreator } from 'zustand';
import type { GameStore } from '../../types';

export interface InputSlice {
    // This slice is now empty as the isFiring state has been moved to a ref
    // within the game engine for better performance and decoupling.
}

export const createInputSlice: StateCreator<GameStore, [], [], InputSlice> = (set) => ({
});