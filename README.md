# Star Defender

Star Defender is a modern, web-based fixed-shooter game that pays homage to classic arcade titles. Built with React, TypeScript, and a high-performance Canvas rendering engine, it delivers a fast-paced, challenging experience wrapped in a stunning retro-futuristic, cyberpunk neon aesthetic.

## Table of Contents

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
- [Testing](#testing)
- [Firebase Integration](#firebase-integration)
  - [Setup Required](#setup-required)
  - [Firestore Security Rules](#firestore-security-rules)

## Tech Stack

- **Frontend:** React, TypeScript
- **Build Tool:** Vite
- **State Management:** Zustand
- **Rendering:** HTML5 Canvas API
- **Styling:** Tailwind CSS
- **Testing:** Vitest, JSDOM
- **Backend:** Firebase (Firestore for leaderboards and session logging)

## Project Structure

The codebase is organized to separate concerns, making it modular and maintainable.

```
/
├── public/
│   ├── gameConfig.json   # Core gameplay mechanics, stats, and balance values
│   └── levels.json       # Defines the sequence and patterns for each level
├── src/
│   ├── __tests__/        # Vitest test files
│   ├── assets/           # SVG definitions and icons
│   ├── components/       # React components for UI (HUD, menus, etc.)
│   ├── contexts/         # Zustand store setup
│   ├── engine/           # Core game logic, decoupled from React
│   ├── hooks/            # Custom React hooks, including the main game engine hook
│   ├── stores/           # Zustand store slices for state management
│   ├── App.tsx           # Main application component
│   └── index.tsx         # Application entry point
├── package.json          # Project dependencies and scripts
└── vite.config.ts        # Vite and Vitest configuration
```

## Core Architecture

The game's architecture is designed for performance, separating the high-frequency game logic from the React UI layer. It employs patterns common in professional game development.

### The Game Loop

The heart of the game is a **fixed-timestep game loop** located in `hooks/useGameEngine.ts`.
- **Decoupled Logic and Rendering:** It separates game logic updates from the rendering `requestAnimationFrame` cycle. This ensures deterministic and consistent game behavior regardless of the user's screen refresh rate.
- **Delta Time Capping:** The loop caps the maximum delta time to prevent a "spiral of death" where a single long frame causes a cascade of catch-up logic that freezes the game.

### State Management

A hybrid approach is used to manage state effectively:

- **Zustand (`GameStore`):** Manages global, low-frequency UI state such as the current screen (`gameState`), settings, scores, and dev panel visibility. This is ideal for driving React's component tree.
- **React Refs (`gameStateRef`):** The entire high-frequency game engine state (`GameEngineState`) is stored in a `useRef`. This is critical for performance as it allows the game loop to mutate state 60 times per second *without* triggering any React re-renders. The UI observes this ref in a separate, throttled loop (`useEngineStateObserver`) only to update on major state changes (e.g., 'playing' -> 'gameOver').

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

- **Retro Aesthetics:** Achieved through CSS for a CRT scanline effect and barrel distortion, along with a neon-glow filter on all game assets.
- **Dynamic Starfield:** A multi-layered, procedurally generated starfield background gives a sense of parallax and speed.
- **Demo Mode:** If the player is idle on the intro screen, the game automatically starts a "demo mode" where an AI (`engine/aiSystem.ts`) takes control, mimicking classic arcade cabinet attract modes.
- **Dev Panel:** Press `Ctrl+Alt+D` to open an in-game development panel. It allows for real-time tweaking of all gameplay variables defined in `gameConfig.json`, live performance monitoring, and spawning of entities for easy testing and balancing.

## Getting Started

1.  **Install Dependencies:** You need Node.js and npm installed. Open a terminal in the project root and run:
    ```bash
    npm install
    ```
2.  **Start the Development Server:**
    ```bash
    npm run dev
    ```
3.  Open your browser and navigate to the local URL provided by Vite (usually `http://localhost:5173`).

## Testing

The project uses [Vitest](https://vitest.dev/) for unit and integration testing.

- **Run all tests once:**
  ```bash
  npm test
  ```
- **Run tests in watch mode:**
  ```bash
  npm test -- --watch
  ```

Test files are located in the `src/__tests__` directory and follow the `*.test.ts` naming convention. The test environment is configured in `vite.config.ts`.

## Firebase Integration

The project uses Firebase Firestore for two key features:

1.  **Leaderboard:** High scores are saved to and fetched from a `leaderboard` collection.
2.  **Session Logging:** Anonymous gameplay data (stats, difficulty, calibration changes) is saved to a `sessions` collection on game over. This is invaluable for game balancing and analysis.

### Setup Required

**IMPORTANT:** For the leaderboard and session logging to work, you must configure your own Firebase project.

1.  **Create a Firebase Project:** Go to [firebase.google.com](https://firebase.google.com) and create a new project.
2.  **Create a Web App:** In your project's settings, add a new Web App.
3.  **Get Config:** Firebase will provide you with a `firebaseConfig` object. Copy this object.
4.  **Update the Code:** Open the file `src/firebase.ts`. Paste your `firebaseConfig` object into this file, replacing the placeholder values.
5.  **Enable Firestore:** In the Firebase console, go to the "Firestore Database" section and create a new database in production mode.
6.  **Set up Security Rules:** The default security rules are too restrictive. You must update them to allow the game to function. See the section below for the recommended rules.

If you do not complete this setup, the game will still be fully playable, but the leaderboard and session logging features will be disabled.

### Firestore Security Rules

To protect your database from abuse, you must apply security rules. In the Firebase console, go to `Firestore Database > Rules`, and replace the default rules with the following. These rules are designed to be secure while allowing the game's features to work.

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    
    // Leaderboard Collection: Publicly readable, but writes are validated to prevent cheating.
    match /leaderboard/{scoreId} {
      // Allow anyone to read the list of high scores.
      allow list, read: if true;
      
      // Allow anyone to create a new score, but only with valid data.
      allow create: if request.resource.data.keys().hasAll(['name', 'score', 'difficulty', 'createdAt'])
                      && request.resource.data.size() == 4
                      && request.resource.data.name is string
                      && request.resource.data.name.size() > 0 && request.resource.data.name.size() <= 10
                      && request.resource.data.score is number
                      && request.resource.data.score >= 0
                      && request.resource.data.difficulty in ['easy', 'medium', 'hard']
                      && request.resource.data.createdAt == request.time;
                      
      // Do not allow updates or deletes to prevent tampering with existing scores.
      allow update, delete: if false;
    }
    
    // Sessions Collection: Write-only for anonymous gameplay analytics.
    match /sessions/{sessionId} {
      // Nobody can read, list, update, or delete session data from the client.
      // This data is for developer analysis only and should be accessed via the Firebase console or admin SDKs.
      allow list, read, update, delete: if false;
      
      // Allow anyone to submit a new session log.
      // Basic validation ensures the submitted data has the correct structure.
      allow create: if request.resource.data.keys().hasAll(['playerId', 'startTime', 'difficulty', 'isDemo', 'initialSettings', 'calibrationChanges', 'finalStats'])
                      && request.resource.data.playerId is string
                      && request.resource.data.difficulty in ['easy', 'medium', 'hard']
                      && request.resource.data.isDemo is bool
                      && request.resource.data.finalStats.finalScore is number;
    }
  }
}
```
