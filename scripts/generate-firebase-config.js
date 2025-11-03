#!/usr/bin/env node
/**
 * Generate Firebase configuration file from environment variables
 * This script runs during the build process to create firebase-config.ts
 * from the environment variables passed during CI/CD
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const configDir = path.join(__dirname, '..', 'src', 'config');
const configFile = path.join(configDir, 'firebase-config.ts');

// Read environment variables
const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY || '',
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || '',
  projectId: process.env.VITE_FIREBASE_PROJECT_ID || '',
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET || '',
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '',
  appId: process.env.VITE_FIREBASE_APP_ID || '',
  measurementId: process.env.VITE_FIREBASE_MEASUREMENT_ID || '',
};

// Check if any Firebase config is provided
const hasFirebaseConfig = Object.values(firebaseConfig).some((value) => value !== '');

let configContent;

if (hasFirebaseConfig) {
  // Generate config with actual values
  console.log('✅ Firebase environment variables detected. Generating configuration...');

  configContent = `// src/config/firebase-config.ts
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
  apiKey: ${JSON.stringify(firebaseConfig.apiKey)},
  authDomain: ${JSON.stringify(firebaseConfig.authDomain)},
  projectId: ${JSON.stringify(firebaseConfig.projectId)},
  storageBucket: ${JSON.stringify(firebaseConfig.storageBucket)},
  messagingSenderId: ${JSON.stringify(firebaseConfig.messagingSenderId)},
  appId: ${JSON.stringify(firebaseConfig.appId)},
  measurementId: ${JSON.stringify(firebaseConfig.measurementId)},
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
`;
} else {
  // Generate fallback config that uses import.meta.env
  console.log(
    '⚠️  No Firebase environment variables found. Generating fallback configuration...'
  );
  console.log('   The app will run in demo/offline mode unless env vars are provided at runtime.');

  configContent = `// src/config/firebase-config.ts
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

// Default configuration - will be replaced by build script if env vars are available
export const firebaseConfig: FirebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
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
`;
}

// Ensure config directory exists
if (!fs.existsSync(configDir)) {
  fs.mkdirSync(configDir, { recursive: true });
}

// Write the config file
fs.writeFileSync(configFile, configContent, 'utf-8');
console.log(`✅ Firebase config written to: ${configFile}`);
