// src/firebase.ts
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import { firebaseConfig, isFirebaseConfigValid } from './config/firebase-config';

// --- Firebase Configuration ---
// This configuration enables leaderboard and session logging features.
// Configuration is loaded from the firebase-config file which is generated during build.

let db: firebase.firestore.Firestore | null = null;
let isRunningInDemoMode = false;

// Runtime check: Validate Firebase configuration before initialization
if (!isFirebaseConfigValid(firebaseConfig)) {
  console.warn(
    '🎮 Firebase config missing or incomplete — running in demo/offline mode.\n' +
      'Leaderboard and session logging features will be disabled.\n' +
      'To enable Firebase features, configure environment variables during build.'
  );
  isRunningInDemoMode = true;
} else {
  try {
    // Initialize Firebase only if it hasn't been initialized yet.
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
      console.log('✅ Firebase initialized successfully. Leaderboard features enabled.');
    }
    // Get a Firestore instance
    db = firebase.firestore();
  } catch (error) {
    console.error('❌ Firebase initialization failed:', error);
    console.warn('Falling back to demo/offline mode.');
    isRunningInDemoMode = true;
    // db remains null, and dependent features will be gracefully disabled.
  }
}

// Export the initialized db instance and demo mode flag
// The parts of the app using `db` will handle this null case gracefully.
export { db, isRunningInDemoMode };
