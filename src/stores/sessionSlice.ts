// FIX: Updated Firestore call to match the v8 compatible/namespaced API, consistent with the fix in src/firebase.ts.
// FIX: Imported `StateCreator` from `zustand` to resolve the type error.
import { StateCreator } from 'zustand';
import { db } from '../firebase';
import type { GameStore, GameSessionStats, SessionLog, SaveStatus } from '../../types';

export interface SessionSlice {
    currentSessionStats: GameSessionStats | null;
    lastSessionLog: SessionLog | null;
    saveStatus: SaveStatus;
    error: string | null;
    setCurrentSessionStats: (stats: GameSessionStats) => void;
    saveLastSessionLog: () => Promise<void>;
}

export const createSessionSlice: StateCreator<GameStore, [], [], SessionSlice> = (set, get) => ({
    currentSessionStats: null,
    lastSessionLog: null,
    saveStatus: 'idle',
    error: null,
    setCurrentSessionStats: (stats) => set({ currentSessionStats: { ...stats } }),
    saveLastSessionLog: async () => {
        const { lastSessionLog } = get();
        if (!lastSessionLog) {
            set({ saveStatus: 'error', error: 'No session data to save.' });
            return;
        }

        if (!db) {
            const errorMsg = "Session logging disabled: Firebase not configured.";
            console.warn(errorMsg);
            set({ saveStatus: 'error', error: errorMsg });
            return;
        }

        set({ saveStatus: 'saving', error: null });

        try {
            await db.collection('sessions').add(lastSessionLog);
            set({ saveStatus: 'success' });
        } catch (error: any) {
            const errorMessage = error.message || "A network error occurred while saving the session.";
            console.error('Failed to save session log to Firebase:', errorMessage);
            set({ saveStatus: 'error', error: errorMessage });
        }
    }
});
