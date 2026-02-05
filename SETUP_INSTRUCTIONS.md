# 🚀 Setup Instructions - Get Your Game Live in 5 Minutes!

Your Star Defender game is now ready to be deployed! Follow these simple steps to get it live on the internet.

## ✅ What's Already Done

The deployment system is fully configured and ready to use:

- ✅ GitHub Actions workflow for automatic deployment
- ✅ Build configuration optimized for production
- ✅ Vite configuration set up correctly
- ✅ All necessary files in place

## 📋 Quick Setup (Just 2 Steps!)

### Step 1: Enable GitHub Pages (30 seconds)

1. Go to your repository: **https://github.com/mansour-90/StarDefender-Alpha**
2. Click **Settings** (top navigation bar)
3. Click **Pages** (left sidebar under "Code and automation")
4. Under **"Build and deployment"**:
   - **Source**: Select "**GitHub Actions**" from the dropdown
   - (That's it - no need to select a branch!)
5. Scroll down and click **Save** if prompted

### Step 2: Merge This PR and Deploy (1 minute)

1. Merge this pull request to the `main` branch
2. Go to the **Actions** tab in your repository
3. Watch the "Deploy to GitHub Pages" workflow run (takes 2-3 minutes)
4. Once complete (green checkmark ✓), your game will be live!

## 🎮 Your Live Game URL

After deployment completes, your game will be available at:

**https://mansour-90.github.io/StarDefender-Alpha/**

Share this URL with anyone - it's publicly accessible!

## 🔧 Optional: Enable Firebase Features

The game works perfectly without this, but if you want online leaderboards and session tracking:

1. Create a Firebase project at https://console.firebase.google.com
2. Add a Web App and copy the configuration
3. In your GitHub repository:
   - Go to **Settings** → **Secrets and variables** → **Actions**
   - Add these secrets with your Firebase config:
     - `VITE_FIREBASE_API_KEY`
     - `VITE_FIREBASE_AUTH_DOMAIN`
     - `VITE_FIREBASE_PROJECT_ID`
     - `VITE_FIREBASE_STORAGE_BUCKET`
     - `VITE_FIREBASE_MESSAGING_SENDER_ID`
     - `VITE_FIREBASE_APP_ID`
     - `VITE_FIREBASE_MEASUREMENT_ID`
4. Trigger a new deployment (push any change to `main` or manually run the workflow)

## 🎯 What Happens Next?

**Automatic Deployments:**

- Every time you push to the `main` branch, your game automatically updates
- No manual deployment needed!
- Changes go live in 2-3 minutes

**Manual Deployments:**

- Go to **Actions** → **Deploy to GitHub Pages**
- Click **Run workflow** → **Run workflow**

## 📊 Monitoring

Check your deployment status:

- **Actions tab**: See all deployments and logs
- **Settings → Pages**: View deployment history and live URL
- **Insights → Traffic**: See visitor statistics

## 🐛 Troubleshooting

### "404 - Page not found" after deployment

- Wait 2-3 minutes after the first deployment
- Clear your browser cache (Ctrl+Shift+R or Cmd+Shift+R)
- Verify GitHub Pages is enabled in Settings → Pages

### Workflow not running

- Ensure you merged to the `main` branch (not `develop` or another branch)
- Check the Actions tab for any failed runs
- Review error messages in the workflow logs

### Assets not loading

- The `.nojekyll` file is included to fix this
- If issues persist, check the browser console for errors
- Verify all files are in the `dist/` folder after building

## 📚 Additional Resources

- **[DEPLOYMENT_GITHUB_PAGES.md](./DEPLOYMENT_GITHUB_PAGES.md)** - Detailed deployment guide
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Alternative hosting options (Vercel, Netlify, etc.)
- **[README.md](./README.md)** - Game documentation and development guide

## 🎉 That's It!

You're all set! Once you complete Steps 1 and 2 above, your game will be live and accessible to anyone on the internet.

Have fun, and enjoy sharing your game! 🚀
