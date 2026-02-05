# GitHub Pages Deployment Guide

This guide explains how to deploy Star Defender to GitHub Pages - the easiest and most guaranteed way to get this project live.

## Why GitHub Pages?

GitHub Pages is perfect for this project because:

- ✅ **Free hosting** with no cost
- ✅ **Automatic HTTPS** with SSL certificates
- ✅ **Easy deployment** via GitHub Actions (already configured)
- ✅ **No additional services** required
- ✅ **Fast CDN delivery** worldwide
- ✅ **Simple setup** - just a few clicks

## Quick Setup (One-Time Configuration)

### Step 1: Enable GitHub Pages

1. Go to your repository on GitHub: https://github.com/mansour-90/StarDefender-Alpha
2. Click on **Settings** (top menu)
3. Click on **Pages** (left sidebar)
4. Under "Source", select:
   - Source: **GitHub Actions**
5. Click **Save**

That's it! The deployment workflow is already configured.

### Step 2: (Optional) Configure Firebase

If you want to enable the leaderboard and session logging features:

1. In your GitHub repository, go to **Settings** → **Secrets and variables** → **Actions**
2. Add the following repository secrets (get these from your Firebase project):
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MEASUREMENT_ID`

**Note:** The game works perfectly without Firebase - it just won't have online leaderboards.

## How It Works

The deployment is fully automated:

1. Every time you push to the `main` branch, the deployment workflow automatically:
   - Installs dependencies
   - Builds the production-ready game
   - Deploys it to GitHub Pages

2. Your game will be live at: **https://mansour-90.github.io/StarDefender-Alpha/**

## Manual Deployment

You can also trigger a deployment manually:

1. Go to **Actions** tab in your repository
2. Click on **Deploy to GitHub Pages** workflow
3. Click **Run workflow** → **Run workflow**

## Verify Deployment

After the first deployment (takes 2-3 minutes):

1. Go to **Actions** tab
2. Wait for the green checkmark on the "Deploy to GitHub Pages" workflow
3. Visit your live site: **https://mansour-90.github.io/StarDefender-Alpha/**

## Monitoring Deployments

- Check deployment status: Repository → **Actions** tab
- View deployment history: Repository → **Settings** → **Pages**
- Each deployment shows:
  - Build logs
  - Deploy time
  - Live URL

## Troubleshooting

### Deployment failed?

- Check the **Actions** tab for error logs
- Verify all required files are committed
- Ensure the build completes successfully locally: `npm run build`

### Page not loading?

- Wait 2-3 minutes after first deployment
- Clear your browser cache
- Check if GitHub Pages is enabled in Settings → Pages

### Assets not loading?

- The `.nojekyll` file is already included to prevent Jekyll processing
- Verify the build artifacts in the workflow logs

### Leaderboard / Firebase not working on the live site?

Firebase config is **baked in at build time**. If it works on localhost but not on GitHub Pages:

1. **Add GitHub Secrets**  
   The deploy workflow only gets Firebase keys from **Repository → Settings → Secrets and variables → Actions**. Add every secret listed in Step 2 (Optional) above. If any are missing, the build runs without Firebase and the app shows "Leaderboard unavailable: Firebase not configured."

2. **Redeploy after adding secrets**  
   Push a commit or run **Actions → Deploy to GitHub Pages → Run workflow** so a new build runs with the secrets.

3. **Firestore rules**  
   In [Firebase Console](https://console.firebase.google.com) → your project → Firestore Database → Rules, ensure reads/writes for the `leaderboard` collection are allowed (e.g. test mode or rules that allow your use case). Restrict them appropriately for production.

## Firebase Setup (Optional)

If you want to enable Firebase features:

1. Create a Firebase project at https://console.firebase.google.com
2. Add a Web App to your Firebase project
3. Copy the configuration values
4. Add them as GitHub secrets (see Step 2 above)
5. Enable Firestore Database in your Firebase project
6. Set up Firestore security rules (see main DEPLOYMENT.md)

## Next Steps

After your site is live:

- Share your game URL: `https://mansour-90.github.io/StarDefender-Alpha/`
- Customize the game in `public/gameConfig.json` and `public/levels.json`
- Any changes pushed to `main` will automatically deploy
- Monitor your site's traffic in GitHub repository → **Insights** → **Traffic**

## Alternative Hosting Options

While GitHub Pages is recommended, you can also deploy to:

- **Vercel**: Import GitHub repo, auto-deploys
- **Netlify**: Drop `dist/` folder or connect GitHub
- **Firebase Hosting**: Run `firebase deploy --only hosting`

See the main [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed instructions on these alternatives.

## Support

For issues:

- Check [DEPLOYMENT.md](./DEPLOYMENT.md) for more details
- Review the [README.md](./README.md) for game documentation
- Check GitHub Actions logs for deployment errors
