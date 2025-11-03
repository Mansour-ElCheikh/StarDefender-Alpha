# Firebase Configuration Guide

## Overview

Star Defender uses Firebase for optional leaderboard and session logging features. The application implements a **robust runtime check and fallback system** that ensures the game runs smoothly whether or not Firebase is configured.

## How It Works

### Build-Time Configuration Generation

1. **Prebuild Script**: Before each build, the `scripts/generate-firebase-config.js` script automatically runs
2. **Environment Variable Detection**: The script checks for Firebase environment variables (`VITE_FIREBASE_*`)
3. **Config Generation**:
   - **If env vars are found**: Generates `src/config/firebase-config.ts` with actual values
   - **If no env vars**: Generates fallback config that uses `import.meta.env` (runtime env vars)

### Runtime Validation

The `src/firebase.ts` module performs validation at application startup:

```typescript
if (!isFirebaseConfigValid(firebaseConfig)) {
  console.warn(
    '🎮 Firebase config missing or incomplete — running in demo/offline mode.\n' +
      'Leaderboard and session logging features will be disabled.\n' +
      'To enable Firebase features, configure environment variables during build.'
  );
  isRunningInDemoMode = true;
}
```

### Demo/Offline Mode

When Firebase configuration is missing or invalid:

- ✅ Game runs normally with all core features
- ✅ Clear warning message in console
- ❌ Leaderboard disabled (gracefully)
- ❌ Session logging disabled (gracefully)

## Configuration Methods

### Method 1: Build-Time Configuration (Recommended for Production)

Set environment variables before building:

```bash
export VITE_FIREBASE_API_KEY=your_api_key_here
export VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
export VITE_FIREBASE_PROJECT_ID=your_project_id
export VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
export VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
export VITE_FIREBASE_APP_ID=your_app_id
export VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id

npm run build
```

### Method 2: Runtime Configuration (Development)

Create a `.env` file in the project root:

```env
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
```

Then run:

```bash
npm run dev
```

### Method 3: No Configuration (Demo Mode)

Simply build and run without any Firebase configuration:

```bash
npm run build
npm run preview
```

The game will run in demo/offline mode with a clear warning message.

## CI/CD Integration

### GitHub Actions

The existing workflows already pass Firebase secrets to the build command:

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

The prebuild script automatically runs and generates the config from these variables.

## Files Involved

### Core Files

- **`src/config/firebase-config.ts`**: Generated configuration file (auto-created during build)
- **`src/firebase.ts`**: Firebase initialization with runtime validation
- **`scripts/generate-firebase-config.js`**: Config generation script

### Configuration Files

- **`package.json`**: Contains `prebuild` script that runs before each build
- **`.gitignore`**: Excludes generated config files (template version is tracked)
- **`.env.example`**: Template for local environment variables

## Security Considerations

1. **Never commit secrets**: The `.gitignore` file ensures sensitive data isn't committed
2. **Build-time vs Runtime**: Build-time configuration is more secure for production
3. **Validation**: Runtime checks prevent errors from incomplete configuration
4. **Graceful degradation**: Missing config doesn't break the application

## Troubleshooting

### "Firebase config missing" warning appears

This is expected when:

- No `.env` file exists
- Environment variables aren't set during build
- Firebase secrets aren't configured in CI/CD

**Solution**: Follow one of the configuration methods above, or run in demo mode.

### Firebase features not working despite configuration

1. Check console for Firebase initialization errors
2. Verify all required config values are provided
3. Ensure Firebase project exists and rules are configured
4. Check browser console for detailed error messages

### Build fails with Firebase errors

This shouldn't happen - the build will succeed regardless of Firebase configuration. If it does fail:

1. Check that `scripts/generate-firebase-config.js` exists
2. Ensure `prebuild` script is in `package.json`
3. Run `npm install` to ensure all dependencies are installed

## Benefits of This Approach

✅ **Secure**: Secrets not exposed in client-side code unless explicitly configured  
✅ **Flexible**: Works with or without Firebase  
✅ **Clear**: Explicit warning messages when features are disabled  
✅ **CI/CD Ready**: Automatic config generation during build  
✅ **Developer Friendly**: Easy local development with `.env` files  
✅ **Fail-Safe**: Game never breaks due to missing Firebase config

## GitHub Secrets Configuration

### Required Secrets for CI/CD

To enable Firebase features in production builds, add the following 7 secrets to your GitHub repository:

**Required Secrets:**

1. `VITE_FIREBASE_API_KEY`
2. `VITE_FIREBASE_AUTH_DOMAIN`
3. `VITE_FIREBASE_PROJECT_ID`
4. `VITE_FIREBASE_STORAGE_BUCKET`
5. `VITE_FIREBASE_MESSAGING_SENDER_ID`
6. `VITE_FIREBASE_APP_ID`
7. `VITE_FIREBASE_MEASUREMENT_ID`

**How to Add Secrets:**

1. Navigate to repository Settings → Secrets and variables → Actions
2. Click "New repository secret" for each secret
3. Get values from Firebase Console → Project Settings → Your apps

See `GITHUB_SECRETS_SETUP.md` for detailed instructions.

### Verifying Generated Config

After adding secrets and building:

**Local verification:**

```bash
# Set environment variables
export VITE_FIREBASE_API_KEY=your_key_here
# ... (export all 7 variables)

# Generate config
node scripts/generate-firebase-config.js

# Check generated file contains literal values (not import.meta.env)
cat src/config/firebase-config.ts

# Build and verify
npm run build
```

**CI/CD verification:**

- Check GitHub Actions logs for "✅ Firebase environment variables detected"
- Verify build completes without Firebase initialization errors
- After deployment, open browser console and check for "✅ Firebase initialized successfully"
- Verify no 400 Bad Request errors appear in the browser Network tab
- Check that leaderboard features work properly (if Firebase is configured)

### Troubleshooting 400 Bad Request Errors

**Symptom:** Console shows repeated 400 errors like:

```
POST https://firestore.googleapis.com/google.firestore.v1.Firestore/Listen/channel
projects//databases/(default)/documents
```

**Cause:** Firebase was initialized with missing/empty `projectId`, causing malformed Firestore API requests.

**Solution:**

1. Ensure all 7 Firebase secrets are added to GitHub repository settings
2. Verify secret names match exactly (case-sensitive): `VITE_FIREBASE_*`
3. Re-run the deployment workflow to trigger a new build with secrets
4. The defensive guard in `src/firebase.ts` will prevent Firestore initialization if config is invalid
5. Check browser console for clear warning message about missing config

**Prevention:** The current implementation includes a defensive runtime guard that prevents Firebase/Firestore initialization when configuration is incomplete, eliminating malformed API requests.
