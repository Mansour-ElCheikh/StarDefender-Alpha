# Copilot Coding Agent Instructions - Star Defender

## Repository Overview

**Star Defender** is a React/TypeScript web-based space shooter game (60 source files). Uses Vite for build, Canvas API for rendering, Zustand for state, Firebase for leaderboard (optional). **Node 18.x/20.x required.**

**Tech Stack:** React 19.2, TypeScript (ES2022), Vite 6.2, Zustand 4.5, Firebase Firestore

---

## Build & Validation - CRITICAL COMMANDS

### Essential Setup

**ALWAYS run immediately after cloning:** `npm install` (~5-35s, 400+ packages)

### Development

- **Dev server:** `npm run dev` (localhost:3000, hot reload, no build needed)
- **Production build:** `npm run build` (~650-700ms, outputs to `dist/`)
- **Preview build:** `npm run preview` (requires build first)

### Validation (Run BEFORE committing)

- **Type check:** `npm run type-check` (MUST pass, 0 errors)
- **Lint:** `npm run lint` (65 existing warnings OK, no NEW errors)
- **Format check:** `npm run format:check` (MUST pass)
- **Format fix:** `npm run format` (auto-fixes formatting)
- **Lint fix:** `npm run lint:fix` (auto-fixes linting)
- **Quick validate:** `npm run validate` (type-check + build, ~10-15s)
- **Full CI simulation:** `npm run type-check && npm run lint && npm run format:check && npm run build`

**Expected CI results:** type-check ✓, lint ✓ (warnings OK), format:check ✓, build ✓ (<1s)

---

## GitHub Workflows

### CI (`.github/workflows/ci.yml`)

- Triggers: Push/PR to `main` or `develop`
- Matrix: Node 18.x, 20.x
- Steps: npm ci → type-check → lint → format:check → build → security audit
- Note: Build uses Firebase secrets (optional, app works without)

### Deploy (`.github/workflows/deploy.yml`)

- Triggers: Push to `main` or manual
- Steps: npm ci → build → upload → deploy to GitHub Pages
- Live URL: https://mansour-90.github.io/StarDefender-Alpha/
- Duration: 2-3 minutes

---

## Project Structure & Architecture

### Key Directories

```
/
├── components/        # React UI (IntroScreen, GameScreen, Hud, etc.)
├── engine/           # Core game logic (NO React - renderSystem, collisionSystem, alienSystem, etc.)
├── hooks/            # React hooks (useGameEngine = main 60 FPS game loop)
├── src/
│   ├── engine/      # Quadtree, objectPool, tests (excluded from build)
│   └── stores/      # Zustand slices (gameSlice, audioSlice, etc.)
├── contexts/         # GameContext (combines stores, exports useGameStore())
├── public/           # gameConfig.json, levels.json (CRITICAL: copied to dist, loaded at runtime)
├── App.tsx          # Main component
├── index.tsx        # Entry point
├── types.ts         # Global TypeScript definitions
└── constants.ts     # Game constants
```

### Critical Files

- **`public/gameConfig.json`**: Master gameplay config (player, bullets, aliens, difficulty, scoring, pools)
- **`public/levels.json`**: Level progression (type, pattern, special crate flag, overrides)
- **`tsconfig.json`**: Target ES2022, path alias `@/*` → root, excludes `*.test.ts`
- **`vite.config.ts`**: Dev port 3000, path alias `@/`, Firebase/Gemini env vars
- **`eslint.config.js`**: Warnings for unused vars, console (except warn/error), no-explicit-any
- **`.prettierrc.json`**: Semi=true, single quotes, width=100, tabs=2

### Architecture Rules

- **React components** (components/, hooks/) → UI layer only
- **Game logic** (engine/) → NO React imports, pure functions on game state
- **State management:** Zustand for UI state, `useRef` for high-frequency game state (avoids re-renders)
- **Game loop:** `hooks/useGameEngine.ts` - fixed timestep, 60 FPS, decoupled from render
- **Performance:** Object pooling (bullets/particles/aliens), Quadtree collision detection, dual-layer canvas, pre-rendered SVG sprites

---

## Common Workflows

### Making Changes

1. `npm install` (if fresh clone or package.json changed)
2. Make changes
3. Validate: `npm run type-check && npm run lint && npm run build`
4. Before commit: `npm run format && npm run validate`

### Adding Components

- Place in `components/`, use `.tsx`, import types from `types.ts`
- Use functional components + hooks
- Global state: `useGameStore()`, high-frequency: `useRef`

### Modifying Game Logic

- Edit files in `engine/` (NO React imports)
- State shape in `types.ts` (`GameEngineState`)
- Game loop in `hooks/useGameEngine.ts` calls engine functions

### Changing Game Balance

- Edit `public/gameConfig.json` (mechanics) or `public/levels.json` (level design)
- Rebuild (`npm run build`) - configs copied to dist/
- Hard refresh browser (Ctrl+Shift+R)

---

## Known Issues & Solutions

### "Cannot find module" errors

→ Run `npm install`, check path alias `@/` usage, verify imports

### "Empty chunk" build warnings

→ EXPECTED and harmless (vite pre-defines chunks)

### 65 lint warnings

→ EXISTING, acceptable. Only fix if: (1) modifying that file, (2) warning on YOUR code, (3) prefix unused params with `_`

### gameConfig/levels changes not reflecting

→ Rebuild + hard refresh (Ctrl+Shift+R)

### Firebase console errors

→ Expected without Firebase env vars. App fully functional without them. To fix: add vars to `.env` (see `.env.example`)

---

## Testing

**NO automated test runner** (no Jest/Vitest). Test files: `src/engine/engine.test.ts`, `src/stores/store.test.ts` (excluded from build/lint/CI).

**Manual testing required:**

- Run `npm run dev`, play game
- Test: intro, gameplay, boss battles, game over, all difficulties
- Check: 60 FPS performance, browser console for errors
- Use dev panel: Ctrl+Alt+D (performance monitoring)

---

## Performance Critical

60 FPS target. Key patterns:

- **Object pooling:** Use pool methods, NEVER `new` for bullets/particles/aliens
- **Avoid allocations** in game loop/render loop
- **Prefer `for` loops** over array methods in hot paths
- **Test performance** with dev panel (Ctrl+Alt+D)

---

## Conventions & Gotchas

1. **CI uses `npm ci`** (not `npm install`)
2. **Commit format:** Conventional Commits (feat:, fix:, docs:, refactor:, etc.)
3. **TypeScript strict mode:** Respect type safety
4. **No force push:** Feature branches → PRs, no direct push to main
5. **Firebase optional:** Code must work without Firebase
6. **Static assets:** Use absolute paths (e.g., `/gameConfig.json`)
7. **Clean builds:** `rm -rf dist` if cache issues

---

## Pre-Commit Checklist

1. `npm run validate` → MUST pass
2. `npm run lint` → warnings OK, no NEW errors
3. `npm run format:check` → MUST pass
4. Manual test in browser if UI/logic changed
5. Check browser console for runtime errors

---

## Final Notes

**Trust these instructions.** Validated by running actual commands. Only search if: (1) instructions incomplete, (2) error not covered, (3) need implementation details.

**Architecture:** React in components/hooks, game logic in engine/, state in stores/. Separation critical for performance.

**Don't:** Remove/modify test files, fix unrelated warnings, introduce security vulnerabilities, break existing functionality, assume tests catch issues.
