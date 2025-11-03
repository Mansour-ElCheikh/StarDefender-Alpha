// FIX: Updated Firebase imports to use the v9 compatibility layer to resolve API mismatches.
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
// FIX: Imported `StateCreator` from `zustand` to resolve the type error.
import { StateCreator } from 'zustand';
import { db } from '../firebase';
import type { GameStore, HighScore } from '../../types';
import { gameConfig } from '../config';

const LOCAL_STORAGE_KEY = 'starDefender_highScores';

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

// Helper functions for localStorage fallback
const getLocalScores = (): HighScore[] => {
  try {
    const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!stored) return [];
    return JSON.parse(stored) as HighScore[];
  } catch (error) {
    console.warn('Failed to read high scores from localStorage:', error);
    return [];
  }
};

const saveLocalScores = (scores: HighScore[]): void => {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(scores));
  } catch (error) {
    console.warn('Failed to save high scores to localStorage:', error);
  }
};

export const createLeaderboardSlice: StateCreator<GameStore, [], [], LeaderboardSlice> = (
  set,
  get
) => ({
  leaderboardState: { scores: [], isLoading: true, error: null },

  fetchHighScores: async () => {
    set((state) => ({
      leaderboardState: { ...state.leaderboardState, isLoading: true, error: null },
    }));

    // Use localStorage fallback when Firebase is not configured
    if (!db) {
      console.log('📊 Loading high scores from localStorage (Firebase not configured)');
      const localScores = getLocalScores();
      set({ leaderboardState: { scores: localScores, isLoading: false, error: null } });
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
      const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
      set({ leaderboardState: { scores: [], isLoading: false, error: errorMessage } });
    }
  },

  addNewHighScore: async (name) => {
    const { lastScore, difficulty } = get();
    if (lastScore === null) return;

    // Use localStorage fallback when Firebase is not configured
    if (!db) {
      console.log('💾 Saving high score to localStorage (Firebase not configured)');
      
      const newScore: HighScore = {
        name,
        score: lastScore,
        difficulty,
        date: new Date().toLocaleDateString(),
      };

      // Get existing scores, add new one, sort, and limit
      const localScores = getLocalScores();
      localScores.push(newScore);
      localScores.sort((a, b) => b.score - a.score);
      const limitedScores = localScores.slice(0, gameConfig.gameplay!.leaderboardSize);
      
      saveLocalScores(limitedScores);
      
      // Refresh the leaderboard to show the new score
      get().fetchHighScores();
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
      console.log('High score successfully written to Firebase for', name);
      // Refresh the leaderboard to show the new score
      get().fetchHighScores();
    } catch (error) {
      const errorMessage = 'Failed to submit high score to Firebase.';
      console.error(errorMessage, error);
      // Optionally, update the state to show an error to the user
      set((state) => ({
        leaderboardState: { ...state.leaderboardState, error: errorMessage },
      }));
    }
  },
});
