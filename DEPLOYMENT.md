# Deployment Guide for Star Defender

This guide covers deploying Star Defender to production environments.

## Deploying elsewhere (Firebase, Netlify, Vercel)

**No code changes are required.** The app already uses `import.meta.env.BASE_URL` for links and Vite’s `base` is driven by `VITE_BASE_PATH`.

| Platform             | What you need to do                                                                                                                                                                                                                                                                                                                                                                                              |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Firebase Hosting** | 1) Build: `npm run build` (or use a CI step). 2) Set hosting public dir to `dist`. 3) Configure as SPA (redirect `/*` → `/index.html`). 4) Set `VITE_FIREBASE_*` env vars when building (e.g. in Firebase Console or CI). 5) **Base path:** If the app is at the **root** of your domain, leave `VITE_BASE_PATH` unset (or `./`). If under a subpath (e.g. `/game/`), set `VITE_BASE_PATH=/game/` for the build. |
| **Netlify**          | 1) Build command: `npm run build`, Publish directory: `dist`. 2) Add a redirect: `/*` → `/index.html` with status 200 (SPA). 3) In Site settings → Environment variables, add all `VITE_FIREBASE_*` (and `VITE_BASE_PATH` only if not at root). 4) Redeploy after changing env vars.                                                                                                                             |
| **Vercel**           | 1) Build command: `npm run build`, Output directory: `dist`. 2) SPA fallback is usually automatic. 3) In Project Settings → Environment Variables, add all `VITE_FIREBASE_*` (and `VITE_BASE_PATH` only if not at root). 4) Redeploy after changing env vars.                                                                                                                                                    |

**Summary:** Use the same **build** (`npm run build`) and **output** (`dist/`). Set the same **env vars** (Firebase + optional `VITE_BASE_PATH`). Only set `VITE_BASE_PATH` when the app is **not** served from the root (e.g. GitHub Pages uses `/StarDefender-Alpha/`).

---

## Prerequisites

- Node.js 18+ and npm
- Firebase project (for leaderboard and session logging)
- A web hosting service (Vercel, Netlify, Firebase Hosting, etc.)

## Environment Variables

The application requires the following environment variables to be configured:

### Required Variables

```bash
# Firebase Configuration
VITE_FIREBASE_API_KEY=your_api_key_here
VITE_FIREBASE_AUTH_DOMAIN=your_project_id.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project_id.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
```

### Optional Variables

```bash
# Gemini API Key (if using AI features)
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

## Firebase Setup

1. **Create a Firebase Project**
   - Go to [Firebase Console](https://console.firebase.google.com)
   - Click "Add project" and follow the setup wizard

2. **Register a Web App**
   - In your Firebase project, click the web icon (</>) to add a web app
   - Register your app and copy the configuration

3. **Enable Firestore Database**
   - In the Firebase console, go to "Firestore Database"
   - Click "Create database"
   - Start in production mode
   - Choose a location close to your users

4. **Configure Security Rules**

   For development:

   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       // Allow reads to leaderboard
       match /leaderboard/{document=**} {
         allow read: if true;
         allow write: if true; // In production, add proper validation
       }

       // Allow writes to sessions for analytics
       match /sessions/{document=**} {
         allow read: if false; // Don't allow public reads
         allow write: if true;
       }
     }
   }
   ```

   For production, implement proper validation:

   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /leaderboard/{document=**} {
         allow read: if true;
         allow create: if request.resource.data.keys().hasAll(['name', 'score', 'level', 'difficulty', 'timestamp'])
                       && request.resource.data.score is int
                       && request.resource.data.score >= 0
                       && request.resource.data.level is int
                       && request.resource.data.level > 0
                       && request.resource.data.timestamp is timestamp;
         allow update, delete: if false;
       }

       match /sessions/{document=**} {
         allow read: if false;
         allow create: if request.resource.data.keys().hasAll(['difficulty', 'finalScore', 'timestamp']);
         allow update, delete: if false;
       }
     }
   }
   ```

## Build for Production

1. **Install Dependencies**

   ```bash
   npm install
   ```

2. **Set Environment Variables**
   - Copy `.env.example` to `.env`
   - Fill in your Firebase configuration values

3. **Run Quality Checks**

   ```bash
   # Type checking
   npm run type-check

   # Linting
   npm run lint

   # Format checking
   npm run format:check

   # Or run all at once
   npm run validate
   ```

4. **Build the Application**

   ```bash
   npm run build
   ```

   This creates an optimized production build in the `dist/` directory.

5. **Test the Production Build Locally**
   ```bash
   npm run preview
   ```

## Deployment Platforms

### Vercel

1. **Install Vercel CLI** (optional)

   ```bash
   npm i -g vercel
   ```

2. **Deploy**

   ```bash
   vercel
   ```

3. **Configure Environment Variables**
   - Go to your project settings in Vercel dashboard
   - Add all `VITE_*` environment variables
   - Redeploy for changes to take effect

### Netlify

1. **Install Netlify CLI** (optional)

   ```bash
   npm i -g netlify-cli
   ```

2. **Build Configuration** (netlify.toml)

   ```toml
   [build]
     command = "npm run build"
     publish = "dist"

   [[redirects]]
     from = "/*"
     to = "/index.html"
     status = 200
   ```

3. **Deploy**

   ```bash
   netlify deploy --prod
   ```

4. **Configure Environment Variables**
   - Go to Site settings > Environment variables
   - Add all `VITE_*` environment variables

### Firebase Hosting

1. **Install Firebase CLI**

   ```bash
   npm install -g firebase-tools
   ```

2. **Login to Firebase**

   ```bash
   firebase login
   ```

3. **Initialize Firebase Hosting**

   ```bash
   firebase init hosting
   ```

   - Select your Firebase project
   - Set public directory to `dist`
   - Configure as a single-page app: Yes
   - Don't overwrite index.html

4. **Build and Deploy**
   ```bash
   npm run build
   firebase deploy --only hosting
   ```

### GitHub Pages

1. **Install gh-pages**

   ```bash
   npm install -D gh-pages
   ```

2. **Add to package.json**

   ```json
   {
     "scripts": {
       "deploy": "npm run build && gh-pages -d dist"
     }
   }
   ```

3. **Update vite.config.ts** (if not deploying to root)

   ```typescript
   export default defineConfig({
     base: '/your-repo-name/',
     // ... rest of config
   });
   ```

4. **Deploy**
   ```bash
   npm run deploy
   ```

## Performance Optimization

### Recommended Headers

Configure these headers on your hosting platform:

```
# Cache static assets
/assets/*
  Cache-Control: public, max-age=31536000, immutable

# Cache HTML with revalidation
/*.html
  Cache-Control: public, max-age=0, must-revalidate

# Security headers
/*
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: geolocation=(), microphone=(), camera=()
```

### Content Security Policy (CSP)

Add a CSP meta tag to your HTML or configure via headers:

```html
<meta
  http-equiv="Content-Security-Policy"
  content="default-src 'self'; 
               script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.gstatic.com; 
               style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; 
               font-src 'self' https://fonts.gstatic.com; 
               connect-src 'self' https://*.googleapis.com https://*.firebaseio.com; 
               img-src 'self' data: https:;"
/>
```

## Monitoring and Analytics

### Firebase Analytics

Firebase Analytics is automatically enabled if you configured the `measurementId`.

### Error Monitoring

Consider integrating an error monitoring service:

1. **Sentry**

   ```bash
   npm install @sentry/react
   ```

2. **Configure in your app**

   ```typescript
   import * as Sentry from '@sentry/react';

   Sentry.init({
     dsn: 'your-sentry-dsn',
     environment: import.meta.env.MODE,
   });
   ```

### Performance Monitoring

Enable Firebase Performance Monitoring:

1. In Firebase Console, go to Performance
2. Follow the setup guide for web
3. Add the performance SDK to your app

## Troubleshooting

### Build Fails

- Ensure all dependencies are installed: `npm install`
- Clear node_modules and reinstall: `rm -rf node_modules package-lock.json && npm install`
- Check TypeScript errors: `npm run type-check`

### Firebase Connection Issues

- Verify all environment variables are set correctly
- Check Firebase console for service status
- Review Firestore security rules
- Check browser console for CORS errors

### Performance Issues

- Enable gzip/brotli compression on your hosting platform
- Verify caching headers are properly configured
- Use the browser's Performance tab to identify bottlenecks
- Consider using a CDN for static assets

## Production Checklist

Before deploying to production, ensure:

- [ ] All environment variables are configured
- [ ] Firebase security rules are properly set
- [ ] Build completes without errors
- [ ] Type checking passes: `npm run type-check`
- [ ] Linting passes: `npm run lint`
- [ ] All tests pass (if applicable)
- [ ] Security headers are configured
- [ ] CSP is properly configured
- [ ] Error monitoring is set up
- [ ] Analytics are configured
- [ ] Performance has been tested
- [ ] Mobile responsiveness has been verified
- [ ] Cross-browser compatibility has been tested

## Support

For issues or questions:

- Check the main [README.md](./README.md) for general information
- Review [Firebase Documentation](https://firebase.google.com/docs)
- Open an issue on GitHub
