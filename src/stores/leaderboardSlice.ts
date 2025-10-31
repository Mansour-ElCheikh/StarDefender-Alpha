import { 
  getFirestore, 
  collection, 
  query, 
  orderBy, 
  limit, 
  getDocs,
  addDoc,
  serverTimestamp
} from 'firebase/firestore';
import { StateCreator } from 'zustand';
import { db } from '../firebase';
import type { GameStore, HighScore, LeaderboardSlice, LeaderboardState } from '../types';
import { gameConfig } from '../config';

export const createLeaderboardSlice: StateCreator<GameStore, [], [], LeaderboardSlice> = (set, get) => ({
    leaderboardState: { scores: [], isLoading: true, error: null },

    fetchHighScores: async () => {
        set(state => ({ leaderboardState: { ...state.leaderboardState, isLoading: true, error: null } }));
        
        if (!db) {
            const errorMsg = "Leaderboard unavailable: Firebase not configured.";
            console.warn(errorMsg);
            set({ leaderboardState: { scores: [], isLoading: false, error: errorMsg } });
            return;
        }

        try {
            const leaderboardCol = collection(db, 'leaderboard');
            const q = query(leaderboardCol, orderBy('score', 'desc'), limit(gameConfig.gameplay!.leaderboardSize));
            const querySnapshot = await getDocs(q);
            
            const scores: HighScore[] = [];
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                const date = data.createdAt?.toDate ? data.createdAt.toDate().toLocaleDateString() : new Date().toLocaleDateString();
                scores.push({
                    name: data.name,
                    score: data.score,
                    difficulty: data.difficulty,
                    date: date,
                });
            });
            
            set({ leaderboardState: { scores, isLoading: false, error: null } });
        } catch (error) {
            console.error("Failed to fetch high scores from Firebase:", error);
            const errorMessage = error instanceof Error ? error.message : "An unknown error occurred.";
            set({ leaderboardState: { scores: [], isLoading: false, error: errorMessage } });
        }
    },
    
    addNewHighScore: async (name) => {
        const { lastScore, difficulty } = get();
        if (lastScore === null) return;
        
        if (!db) {
            console.warn("Could not submit high score: Firebase not configured.");
            return;
        }

        const newScorePayload = { 
            name, 
            score: lastScore, 
            difficulty,
            createdAt: serverTimestamp()
        };
        
        try {
            await addDoc(collection(db, 'leaderboard'), newScorePayload);
            console.log("High score successfully written to Firebase for", name);
            get().fetchHighScores();
        } catch (error) {
            const errorMessage = "Failed to submit high score to Firebase.";
            console.error(errorMessage, error);
            set(state => ({
                leaderboardState: { ...state.leaderboardState, error: errorMessage }
            }));
        }
    },
});