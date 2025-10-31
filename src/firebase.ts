// src/firebase.ts
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';

// --- Firebase Configuration ---
// This configuration enables leaderboard and session logging features.
const firebaseConfig = {
  apiKey: "AIzaSyDPDjxrE1_a-gB5yFBPwny51R9vHm6Vk-M",
  authDomain: "star-defender-backstage.firebaseapp.com",
  projectId: "star-defender-backstage",
  storageBucket: "star-defender-backstage.appspot.com",
  messagingSenderId: "159896868076",
  appId: "1:159896868076:web:5411a68977c956cc3101c9",
  measurementId: "G-T70RK13E67"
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
