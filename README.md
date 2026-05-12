# Star Defender

<p align="center">
  <img src="docs/demo.gif" alt="Star Defender gameplay" width="640" />
</p>

Star Defender is a modern, web-based fixed-shooter game that pays homage to classic arcade titles. Built with React, TypeScript, and a high-performance Canvas rendering engine, it delivers a fast-paced, challenging experience wrapped in a stunning retro-futuristic, cyberpunk neon aesthetic.

🎮 **[Play the game live here!](https://star-defender-alpha.vercel.app/)**

## Table of Contents

- [Live Demo](#live-demo)
- [Deployment](#deployment)

- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Core Architecture](#core-architecture)
  - [The Game Loop](#the-game-loop)
  - [State Management](#state-management)
  - [Rendering System](#rendering-system)
  - [Collision Detection](#collision-detection)
  - [Memory Management (Object Pooling)](#memory-management-object-pooling)
- [Game Data & Configuration](#game-data--configuration)
  - [`gameConfig.json`](#gameconfigjson)
  - [`levels.json`](#levelsjson)
  - [Alien Types](#alien-types)
- [Key Features](#key-features)
- [Getting Started](#getting-started)
- [Firebase Integration](#firebase-integration)
- [Documentation](#documentation)

## Tech Stack

- **Frontend:** React, TypeScript
- **State Management:** Zustand
- **Rendering:** HTML5 Canvas API
- **Styling:** Tailwind CSS (via CDN)
- **Backend:** Firebase (Firestore for leaderboards and session logging)

## Project Structure

The codebase is organized to separate concerns, making it modular and maintainable.

```
/
├── public/
│   ├── gameConfig.json   # Core gameplay mechanics, stats, and balance values
│   └── levels.json       # Defines the sequence and patterns for each level
├── engine/               # Game systems (player, aliens, bullets, collision, render, etc.)
├── components/            # React UI (HUD, menus, intro, game screen)
├── contexts/              # Zustand store setup
├── hooks/                 # Custom hooks, including the main game engine hook
├── src/
│   ├── engine/           # Shared engine utilities (Quadtree, objectPool) and tests
│   ├── stores/           # Zustand store slices
│   ├── config.ts         # Game config loader
│   └── firebase.ts       # Firebase integration
├── App.tsx
├── index.tsx
└── README.md
```

**Engine layout:** Game systems live in `engine/` (e.g. `alienSystem.ts`, `collisionSystem.ts`). Shared utilities (Quadtree, object pool) and engine tests live in `src/engine/`. Both are used by the game loop in `hooks/useGameEngine.ts`.

## Core Architecture

The game's architecture is designed for performance, separating the high-frequency game logic from the React UI layer. It employs patterns common in professional game development.

### The Game Loop

The heart of the game is a **fixed-timestep game loop** located in `hooks/useGameEngine.ts`.

- **Decoupled Logic and Rendering:** It separates game logic updates from the rendering `requestAnimationFrame` cycle. This ensures deterministic and consistent game behavior regardless of the user's screen refresh rate.
- **Delta Time Capping:** The loop caps the maximum delta time to prevent a "spiral of death" where a single long frame causes a cascade of catch-up logic that freezes the game.

### State Management

A hybrid approach is used to manage state effectively:

- **Zustand (`GameStore`):** Manages global, low-frequency UI state such as the current screen (`gameState`), settings, scores, and dev panel visibility. This is ideal for driving React's component tree.
- **React Refs (`gameStateRef`):** The entire high-frequency game engine state (`GameEngineState`) is stored in a `useRef`. This is critical for performance as it allows the game loop to mutate state 60 times per second _without_ triggering any React re-renders. The UI observes this ref in a separate, throttled loop (`useEngineStateObserver`) only to update on major state changes (e.g., 'playing' -> 'gameOver').

### Rendering System

The rendering pipeline in `engine/renderSystem.ts` is heavily optimized for Canvas performance.

- **Dual Canvas Layers:** The game uses two canvases: one for game entities (ships, aliens) and a higher one for particles and bullets, preventing costly redraws of the entire scene for every particle effect.
- **SVG Pre-rendering:** At startup, all SVG-defined game assets (player ship, aliens, power-ups) are rendered once to hidden, offscreen `HTMLCanvasElement`s. During the game loop, the renderer uses the highly optimized `drawImage` operation to blit these pre-rendered sprites onto the main canvas. This is significantly faster than re-calculating and drawing complex SVG paths every frame.

### Collision Detection

To avoid the O(n²) complexity of brute-force collision checks, the game uses a **Quadtree**.

- **Spatial Partitioning:** The `engine/Quadtree.ts` implementation subdivides the game area into four quadrants recursively. Each game entity is inserted into the smallest quadrant that fully contains it.
- **Efficient Querying:** When checking for collisions (e.g., for the player ship), we only need to query the Quadtree for objects in the same or adjacent quadrants, drastically reducing the number of pairs to check each frame. This ensures performance remains high even with hundreds of entities on screen.

### Memory Management (Object Pooling)

To prevent stuttering caused by JavaScript's garbage collector, the game uses a custom **Object Pool** (`src/engine/objectPool.ts`) for frequently created/destroyed objects like bullets, particles, and aliens.

- **Object Reuse:** Instead of creating new objects, the game "gets" them from the pool. When an object is no longer needed, it's "released" back to the pool, marking it as inactive.
- **O(1) `releaseAll`:** The pool is implemented with a partitioning strategy. Active objects are kept in a contiguous block at the start of an array. Releasing all objects is an instantaneous O(1) operation that simply resets an `activeCount` pointer to zero, making level transitions seamless and lag-free.

## Game Data & Configuration

The game is highly data-driven, allowing for easy tuning and content creation without changing core code.

### `gameConfig.json`

This is the master configuration file for all gameplay mechanics.

- **Player:** Defines ship speed, lives, shield properties, etc.
- **Bullets:** Configures speed, fire rate, and properties for special shots (triple, spread).
- **Aliens:**
  - **Formation:** Sets the grid size and spacing.
  - **Diving:** Controls the logic for how and when aliens break from formation to attack. This includes parameters for different dive patterns ('arcade' vs. 'targeted').
  - **Difficulty Settings:** Contains distinct values for `easy`, `medium`, and `hard` difficulties, affecting formation speed, alien fire rate, and dive chance.
- **UFO, PowerUps, Boss:** Defines behaviors, stats, and spawn logic for these special entities.
- **Scoring:** Centralizes all point values for different actions.
- **Object Pooling:** Sets the initial pre-allocated sizes for all object pools.

### `levels.json`

This file defines the progression of the game, level by level. Each entry specifies:

- **`level`**: The level number.
- **`type`**: The level archetype:
  - `swarm`: A standard formation-based level.
  - `challenge`: A faster-paced level, often with more aggressive alien types and dive patterns.
  - `boss`: A boss battle encounter.
- **`pattern`**: The name of the alien formation pattern (e.g., `standardGrid`, `vShape`, `allStars`). This pattern is used by the `alienSystem` to determine which alien types to place where in the formation.
- **`hasSpecialCrate`**: A boolean flag that determines if a special power-up crate will drop when the "final rush" phase of the level begins.
- **`overrides`**: An optional object that can override any value from `gameConfig.json` for this specific level (used for fine-tuning).

### Alien Types

The game features several alien types, each with unique behaviors configured in `gameConfig.json`:

- **Standard:** The basic grunt.
- **Swooper:** A faster, more agile alien that often appears in frontline rows.
- **Minion:** Weak aliens spawned by the boss.
- **Beamer:** A stationary attacker that fires a persistent laser beam.
- **Tank:** A durable alien with higher health that requires multiple hits.
- **Disruptor:** Fires a slow-moving orb that reverses the player's controls on impact.

## Key Features

- **Retro Aesthetics:** Achieved through CSS shaders for a CRT scanline effect and barrel distortion, along with a neon-glow filter on all game assets.
- **Dynamic Starfield:** A multi-layered, procedurally generated starfield background gives a sense of parallax and speed.
- **Demo Mode:** If the player is idle on the intro screen, the game automatically starts a "demo mode" where an AI (`engine/aiSystem.ts`) takes control, mimicking classic arcade cabinet attract modes.
- **Dev Panel:** Press `Ctrl+Alt+D` to open an in-game development panel. It allows for real-time tweaking of all gameplay variables defined in `gameConfig.json`, live performance monitoring, and spawning of entities for easy testing and balancing.

## Live Demo

🚀 **Play now:** [https://star-defender-alpha.vercel.app/](https://star-defender-alpha.vercel.app/)

The game is automatically deployed to GitHub Pages from the `main` branch.

## Deployment

This project is configured for easy deployment to GitHub Pages. See [DEPLOYMENT_GITHUB_PAGES.md](./DEPLOYMENT_GITHUB_PAGES.md) for setup instructions.

For other hosting platforms (Vercel, Netlify, Firebase Hosting), see [DEPLOYMENT.md](./DEPLOYMENT.md).

## Getting Started (Local Development)

### Option 1: Quick Start (No Build Required)

1.  Open `index.html` in a web browser that supports modern JavaScript (ES modules).
2.  All dependencies are loaded via CDN, so no `npm install` is required.

### Option 2: Development Mode

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

3. Open your browser to `http://localhost:3000`

4. Build for production:
   ```bash
   npm run build
   ```

## Firebase Integration

The project uses Firebase Firestore for two key features:

1.  **Leaderboard:** High scores are saved to and fetched from a `leaderboard` collection.
2.  **Session Logging:** Anonymous gameplay data (stats, difficulty, calibration changes) is saved to a `sessions` collection on game over. This is invaluable for game balancing and analysis.

**IMPORTANT: Setup Required**

For the leaderboard and session logging to work, you must configure your own Firebase project.

### Local Development Setup

1. **Create a Firebase Project:** Go to [firebase.google.com](https://firebase.google.com) and create a new project.
2. **Create a Web App:** In your project's settings, add a new Web App.
3. **Get Config:** Firebase will provide you with a `firebaseConfig` object with 7 configuration values.
4. **Create Local Env File:** Copy `.env.example` to `.env.local` and fill in your Firebase configuration values:
   ```bash
   cp .env.example .env.local
   ```
5. **Edit `.env.local`:** Add your Firebase configuration values (the file is gitignored for security).
6. **Enable Firestore:** In the Firebase console, go to the "Firestore Database" section and create a new database in production mode.
7. **Set up Security Rules:** Configure Firestore security rules to allow reads and writes to your `leaderboard` and `sessions` collections. For development, you can start with permissive rules, but be sure to secure these for production.

### GitHub Actions / CI/CD Setup

For GitHub Actions to build and deploy successfully with Firebase integration, you must add repository secrets. See **[GITHUB_SECRETS_SETUP.md](./GITHUB_SECRETS_SETUP.md)** for detailed instructions on configuring GitHub repository secrets.

---

**Note:** If you do not complete this setup, the game will still be fully playable, but the leaderboard and session logging features will be disabled.

## Documentation

- **Contributing:** [CONTRIBUTING.md](./CONTRIBUTING.md): code style, PR process, bug reports
- **Local setup:** [SETUP_INSTRUCTIONS.md](./SETUP_INSTRUCTIONS.md): quick deploy and Pages setup
- **Deploy:** [DEPLOYMENT_GITHUB_PAGES.md](./DEPLOYMENT_GITHUB_PAGES.md) · [DEPLOYMENT.md](./DEPLOYMENT.md): GitHub Pages and other hosts
- **Firebase:** [FIREBASE_CONFIG.md](./FIREBASE_CONFIG.md) · [docs/FIREBASE_AND_GITHUB_SECRETS.md](./docs/FIREBASE_AND_GITHUB_SECRETS.md): config and secrets
- **Security:** [SECURITY.md](./SECURITY.md): reporting vulnerabilities
