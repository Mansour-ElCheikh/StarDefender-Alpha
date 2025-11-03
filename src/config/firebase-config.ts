// src/config/firebase-config.ts
// This file is auto-generated during build from environment variables.
// The template version uses import.meta.env and is tracked in git.
// During CI/CD builds, this file is regenerated with actual values from secrets.

export interface FirebaseConfig {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId?: string;
  measurementId?: string;
}

// Configuration generated from environment variables
export const firebaseConfig: FirebaseConfig = {
  apiKey: "AIzaSyTest123",
  authDomain: "test.firebaseapp.com",
  projectId: "test-project",
  storageBucket: "test.appspot.com",
  messagingSenderId: "123456789",
  appId: "1:123:web:abc",
  measurementId: "G-TEST123",
};

/**
 * Check if Firebase configuration is valid and complete
 */
export function isFirebaseConfigValid(config: FirebaseConfig): boolean {
  return !!(
    config.apiKey &&
    config.authDomain &&
    config.projectId &&
    config.storageBucket &&
    config.appId
  );
}
