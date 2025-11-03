// src/firebase.ts
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import { firebaseConfig, isFirebaseConfigValid } from './config/firebase-config';

// --- Firebase Configuration ---
// This configuration enables leaderboard and session logging features.
// Configuration is loaded from the firebase-config file which is generated during build.

let db: firebase.firestore.Firestore | null = null;
let isRunningInDemoMode = false;
let isFirebaseEnabled = false;

// Runtime check: Validate Firebase configuration before initialization
// CRITICAL: Only initialize Firebase/Firestore if config is valid to prevent
// malformed Firestore Listen requests (e.g., projects//databases/(default))
if (!isFirebaseConfigValid(firebaseConfig)) {
  console.warn(
    '🎮 Firebase config missing or incomplete — running in local-only mode.\n' +
      '   Local high scores will be saved to browser localStorage.\n' +
      '   Global leaderboard features require Firebase configuration.\n' +
      '\n' +
      'To enable global leaderboard, configure environment variables during build:\n' +
      '   VITE_FIREBASE_API_KEY, VITE_FIREBASE_AUTH_DOMAIN, VITE_FIREBASE_PROJECT_ID,\n' +
      '   VITE_FIREBASE_STORAGE_BUCKET, VITE_FIREBASE_MESSAGING_SENDER_ID,\n' +
      '   VITE_FIREBASE_APP_ID, VITE_FIREBASE_MEASUREMENT_ID\n' +
      '\n' +
      'See FIREBASE_CONFIG.md for setup instructions.'
  );
  isRunningInDemoMode = true;
  // Do NOT initialize Firebase or Firestore to prevent malformed API requests
} else {
  try {
    // Initialize Firebase only if it hasn't been initialized yet.
    if (!firebase.apps.length) {
      firebase.initializeApp(firebaseConfig);
      console.log('✅ Firebase initialized successfully. Leaderboard features enabled.');
    }
    // Get a Firestore instance only when config is valid
    db = firebase.firestore();
    isFirebaseEnabled = true;
  } catch (error) {
    console.error('❌ Firebase initialization failed:', error);
    console.warn('Falling back to demo/offline mode.');
    isRunningInDemoMode = true;
    db = null;
    isFirebaseEnabled = false;
    // db remains null, and dependent features will be gracefully disabled.
  }
}

/**
 * Safely get Firestore database instance
 * @returns Firestore database instance or null if not available
 */
export function getFirestore(): firebase.firestore.Firestore | null {
  return db;
}

/**
 * Check if Firebase is properly configured and initialized
 * @returns true if Firebase is available, false otherwise
 */
export function isFirebaseAvailable(): boolean {
  return isFirebaseEnabled;
}

// Export the initialized db instance and demo mode flag
// The parts of the app using `db` will handle this null case gracefully.
export { db, isRunningInDemoMode };
