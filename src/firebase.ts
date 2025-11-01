// src/firebase.ts
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

// --- Firebase Configuration ---
// This configuration enables leaderboard and session logging features.
// Configuration is now loaded from environment variables for better security.
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID
};

let db: firebase.firestore.Firestore | null = null;

try {
    // Initialize Firebase only if it hasn't been initialized yet.
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
        console.log("Firebase initialized successfully.");
    }
    // Get a Firestore instance
    db = firebase.firestore();
} catch (error) {
    console.error("Firebase initialization failed:", error);
    // db remains null, and dependent features will be gracefully disabled.
}

// Export the initialized db instance. It will be null if initialization failed.
// The parts of the app using `db` will handle this null case gracefully.
export { db };
