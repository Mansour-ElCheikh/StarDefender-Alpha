# Firebase config & GitHub Secrets checklist

Use this to **get your Firebase config again** and **double-check** GitHub Secrets so the leaderboard works on the deployed site.

---

## 1. Get your Firebase config again

1. Open **[Firebase Console](https://console.firebase.google.com/)** and sign in.
2. In the left sidebar, click **Build** (or the product icon) → **Project settings** (gear next to “Project overview”), or open:  
   **https://console.firebase.google.com/project/_/settings/general**
3. Under **“Your apps”**, find your **Web app** (</> icon).
   - If you don’t see one: **Add app** → **Web** (</>) → register a nickname → **Register app**.
4. In the app’s config snippet you’ll see something like:

   ```javascript
   const firebaseConfig = {
     apiKey: 'AIzaSy...',
     authDomain: 'YOUR_PROJECT_ID.firebaseapp.com',
     projectId: 'YOUR_PROJECT_ID',
     storageBucket: 'YOUR_PROJECT_ID.appspot.com',
     messagingSenderId: '123456789',
     appId: '1:123456789:web:abcdef',
     measurementId: 'G-XXXXXXXXXX',
   };
   ```

5. Copy each value. You’ll map them to GitHub Secrets in the next section.

---

## 2. Map Firebase → GitHub Secret names

| Firebase key in config | GitHub Secret name (exact)          |
| ---------------------- | ----------------------------------- |
| `apiKey`               | `VITE_FIREBASE_API_KEY`             |
| `authDomain`           | `VITE_FIREBASE_AUTH_DOMAIN`         |
| `projectId`            | `VITE_FIREBASE_PROJECT_ID`          |
| `storageBucket`        | `VITE_FIREBASE_STORAGE_BUCKET`      |
| `messagingSenderId`    | `VITE_FIREBASE_MESSAGING_SENDER_ID` |
| `appId`                | `VITE_FIREBASE_APP_ID`              |
| `measurementId`        | `VITE_FIREBASE_MEASUREMENT_ID`      |

Names are **case-sensitive**. No spaces before/after the value when you paste.

---

## 3. Check / fix GitHub Actions secrets

1. Repo → **Settings** → **Secrets and variables** → **Actions**.
2. If your secrets are under **Environments** → **github-pages** (not under Repository secrets): the **build** job must run in that environment to see them. The deploy workflow sets `environment: github-pages` on the build job for this.
3. Under **Repository secrets** (or under **github-pages** environment), confirm you have **all 7** names above.
4. If any name is wrong (e.g. `FIREBASE_API_KEY` instead of `VITE_FIREBASE_API_KEY`):
   - Add a **new** secret with the correct name and value from Firebase.
   - Delete the old one if you want.
5. If you’re not sure about values:
   - Re-copy each value from Firebase (step 1).
   - Edit the secret (or delete and re-add) and paste again. Avoid extra spaces or newlines.

You **cannot** view secret values in GitHub; you can only update them.

---

## 4. Firestore: enable DB and rules (leaderboard)

The app uses a collection named **`leaderboard`**. Firestore must be enabled and rules must allow read/write.

1. In Firebase Console: **Build** → **Firestore Database** (or **Firestore**).
2. If it says “Create database”:
   - **Create database** → choose **Start in test mode** (or production and then add rules below) → pick a region → **Enable**.
3. Open the **Rules** tab. For a simple public leaderboard (scores only, no auth), you can use:

   ```text
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /leaderboard/{document=**} {
         allow read, write: if true;
       }
     }
   }
   ```

   Then **Publish**.  
   For production you’d later restrict this (e.g. by domain or with App Check). This is enough to get the leaderboard working.

4. Optional: in the **Data** tab, create a `leaderboard` collection (the app will create it on first write if you don’t).

---

## 5. Redeploy and verify

1. Trigger a new deployment:
   - **Actions** → **Deploy to GitHub Pages** → **Run workflow** → **Run workflow**,  
     or push a commit to `main`.
2. After the workflow finishes, open the live site and open **Developer tools** (F12) → **Console**.
3. Check the message:
   - **“Firebase initialized successfully. Leaderboard features enabled.”** → config is in the build; if leaderboard still fails, check Firestore rules and Network tab.
   - **“Firebase config missing or incomplete — running in demo/offline mode”** → the build did not get the config; re-check secret **names** and that you redeployed **after** saving the secrets.

---

## 6. Optional: confirm build used Firebase (Actions log)

After a deploy, open that workflow run → **build** job → **Build application** step. In the log you should see:

- **“Firebase environment variables detected. Generating configuration...”**  
  → prebuild saw the env vars and wrote real config.
- **“No Firebase environment variables found. Generating fallback configuration...”**  
  → no env vars in that run; fix secret names or add missing secrets, then redeploy.

This way you can **check your secrets** by re-copying from Firebase, fixing names/values in GitHub, and confirming Firestore and rules; redeploy and the console message + log tell you if the build has Firebase config.
