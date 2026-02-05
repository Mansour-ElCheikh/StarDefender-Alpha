// FIX: Updated Firebase imports to use the v9 compatibility layer to resolve API mismatches.
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
// FIX: Imported `StateCreator` from `zustand` to resolve the type error.
import { StateCreator } from 'zustand';
import { db } from '../firebase';
import type { GameStore, HighScore } from '../../types';
import { gameConfig } from '../config';

export interface LeaderboardState {
  scores: HighScore[];
  isLoading: boolean;
  error: string | null;
}

export interface LeaderboardSlice {
  leaderboardState: LeaderboardState;
  fetchHighScores: () => Promise<void>;
  addNewHighScore: (name: string) => void;
}

/** Map Firestore/network errors to user-facing messages. */
function mapLeaderboardError(error: unknown): string {
  if (error instanceof Error) {
    const msg = error.message.toLowerCase();
    if (msg.includes('permission') || msg.includes('permission_denied'))
      return 'Leaderboard unavailable. Check Firestore rules.';
    if (msg.includes('network') || msg.includes('fetch') || msg.includes('failed to fetch'))
      return 'Network error. Check your connection.';
    if (msg.includes('unavailable')) return 'Leaderboard temporarily unavailable.';
    return error.message;
  }
  return 'An unknown error occurred.';
}

export const createLeaderboardSlice: StateCreator<GameStore, [], [], LeaderboardSlice> = (
  set,
  get
) => ({
  leaderboardState: { scores: [], isLoading: true, error: null },

  fetchHighScores: async () => {
    set((state) => ({
      leaderboardState: { ...state.leaderboardState, isLoading: true, error: null },
    }));

    if (!db) {
      const errorMsg = 'Leaderboard unavailable: Firebase not configured.';
      console.warn(errorMsg);
      set({ leaderboardState: { scores: [], isLoading: false, error: errorMsg } });
      return;
    }

    try {
      const leaderboardCol = db.collection('leaderboard');
      const q = leaderboardCol.orderBy('score', 'desc').limit(gameConfig.gameplay!.leaderboardSize);
      const querySnapshot = await q.get();

      const scores: HighScore[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        // Firestore timestamp needs to be converted to a string date
        const date = data.createdAt?.toDate
          ? data.createdAt.toDate().toLocaleDateString()
          : new Date().toLocaleDateString();
        scores.push({
          name: data.name,
          score: data.score,
          difficulty: data.difficulty,
          date: date,
        });
      });

      set({ leaderboardState: { scores, isLoading: false, error: null } });
    } catch (error) {
      console.error('Failed to fetch high scores from Firebase:', error);
      const errorMessage = mapLeaderboardError(error);
      set({ leaderboardState: { scores: [], isLoading: false, error: errorMessage } });
    }
  },

  addNewHighScore: async (name) => {
    const { lastScore, difficulty } = get();
    if (lastScore === null) return;

    if (!db) {
      console.warn('Could not submit high score: Firebase not configured.');
      // We don't need to set an error state here, as the user can continue.
      // A console warning is sufficient for the developer.
      return;
    }

    const newScorePayload = {
      name,
      score: lastScore,
      difficulty,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
    };

    try {
      await db.collection('leaderboard').add(newScorePayload);
      console.warn('High score successfully written to Firebase for', name);
      // Refresh the leaderboard to show the new score
      get().fetchHighScores();
    } catch (error) {
      const errorMessage = mapLeaderboardError(error);
      console.error('Failed to submit high score to Firebase.', error);
      set((state) => ({
        leaderboardState: { ...state.leaderboardState, error: errorMessage },
      }));
    }
  },
});
