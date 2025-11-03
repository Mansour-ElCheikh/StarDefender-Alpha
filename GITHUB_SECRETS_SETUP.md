# GitHub Repository Secrets Setup

This document explains how to configure GitHub repository secrets for Firebase integration in the Star Defender project.

## Required Secrets

The following secrets must be configured in your GitHub repository settings for the CI/CD workflows to build and deploy the application successfully:

### Firebase Configuration Secrets

1. `VITE_FIREBASE_API_KEY`
2. `VITE_FIREBASE_AUTH_DOMAIN`
3. `VITE_FIREBASE_PROJECT_ID`
4. `VITE_FIREBASE_STORAGE_BUCKET`
5. `VITE_FIREBASE_MESSAGING_SENDER_ID`
6. `VITE_FIREBASE_APP_ID`
7. `VITE_FIREBASE_MEASUREMENT_ID`

### Optional Secrets

- `VITE_GEMINI_API_KEY` - Only needed if using AI features

## How to Add Secrets to GitHub Repository

### Step 1: Navigate to Repository Settings

1. Go to your GitHub repository: `https://github.com/mansour-90/StarDefender-Alpha` (or your fork's URL)
2. Click on **Settings** (top right menu)
3. In the left sidebar, click on **Secrets and variables** → **Actions**

### Step 2: Add Each Secret

For each secret listed above:

1. Click the **New repository secret** button
2. Enter the **Name** (e.g., `VITE_FIREBASE_API_KEY`)
3. Enter the **Value** from your Firebase project settings
4. Click **Add secret**

### Step 3: Get Firebase Configuration Values

To get your Firebase configuration values:

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your Firebase project (e.g., **star-defender-backstage**)
3. Click the gear icon (⚙️) → **Project settings**
4. Scroll down to **Your apps** section
5. Select your web app or click **Add app** if you haven't created one
6. Copy the configuration values from the `firebaseConfig` object

Example configuration structure:

```javascript
const firebaseConfig = {
  apiKey: 'AIzaSy...', // → VITE_FIREBASE_API_KEY
  authDomain: 'project.firebaseapp.com', // → VITE_FIREBASE_AUTH_DOMAIN
  projectId: 'project-id', // → VITE_FIREBASE_PROJECT_ID
  storageBucket: 'project.appspot.com', // → VITE_FIREBASE_STORAGE_BUCKET
  messagingSenderId: '123456789', // → VITE_FIREBASE_MESSAGING_SENDER_ID
  appId: '1:123:web:abc', // → VITE_FIREBASE_APP_ID
  measurementId: 'G-XXXXXXXXXX', // → VITE_FIREBASE_MEASUREMENT_ID
};
```

## Current Workflow Configuration

The secrets are already configured in the GitHub Actions workflows:

### CI Workflow (`.github/workflows/ci.yml`)

The build step includes all Firebase environment variables:

```yaml
- name: Build application
  run: npm run build
  env:
    VITE_FIREBASE_API_KEY: ${{ secrets.VITE_FIREBASE_API_KEY }}
    VITE_FIREBASE_AUTH_DOMAIN: ${{ secrets.VITE_FIREBASE_AUTH_DOMAIN }}
    VITE_FIREBASE_PROJECT_ID: ${{ secrets.VITE_FIREBASE_PROJECT_ID }}
    VITE_FIREBASE_STORAGE_BUCKET: ${{ secrets.VITE_FIREBASE_STORAGE_BUCKET }}
    VITE_FIREBASE_MESSAGING_SENDER_ID: ${{ secrets.VITE_FIREBASE_MESSAGING_SENDER_ID }}
    VITE_FIREBASE_APP_ID: ${{ secrets.VITE_FIREBASE_APP_ID }}
    VITE_FIREBASE_MEASUREMENT_ID: ${{ secrets.VITE_FIREBASE_MEASUREMENT_ID }}
```

### Deploy Workflow (`.github/workflows/deploy.yml`)

The build step in the deploy workflow includes the same environment variables.

## Local Development

For local development, create a `.env.local` file in the project root (this file is gitignored):

```bash
# Copy from .env.example
cp .env.example .env.local
```

Then edit `.env.local` with your Firebase configuration values.

**⚠️ IMPORTANT**: Never commit `.env.local` or any file containing real credentials to git!

## Verification

After adding the secrets:

1. The CI workflow should build successfully without Firebase initialization errors
2. The deployed application should have working Firebase features (leaderboard, session logging)
3. Check the GitHub Actions logs to confirm the build completed without errors

## Troubleshooting

### Build fails with Firebase errors

- Verify all 7 Firebase secrets are added to the repository
- Check that secret names match exactly (case-sensitive)
- Ensure secret values don't have extra spaces or newlines

### Firebase initialization fails at runtime

- Open browser console and check for Firebase errors
- Verify the built application includes the correct Firebase configuration
- Check that the Firebase project is active and accessible

### Secrets not available in workflow

- Secrets are only available in the repository where they are defined
- Forked repositories don't inherit secrets from the parent repository
- Check workflow permissions in repository settings

## Security Notes

1. **Never commit credentials**: The `.env.local` file is gitignored to prevent accidental commits
2. **Use GitHub Secrets**: All production credentials should be stored as GitHub repository secrets
3. **Rotate credentials**: If credentials are ever exposed, rotate them immediately in Firebase console
4. **Limit access**: Only grant repository access to trusted collaborators
5. **Firebase Security Rules**: Ensure proper Firestore security rules are configured in Firebase console

## Reference

- [GitHub Actions - Encrypted Secrets](https://docs.github.com/en/actions/security-guides/encrypted-secrets)
- [Firebase Web Setup](https://firebase.google.com/docs/web/setup)
- [Vite Environment Variables](https://vitejs.dev/guide/env-and-mode.html)
