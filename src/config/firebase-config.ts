// src/config/firebase-config.ts
// This file is auto-generated during build from environment variables
// DO NOT commit this file - it is generated during CI/CD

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
  apiKey: 'test_key',
  authDomain: 'test.firebaseapp.com',
  projectId: 'test_project',
  storageBucket: 'test.appspot.com',
  messagingSenderId: '123456',
  appId: '1:123456:web:abc',
  measurementId: 'G-ABC',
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
