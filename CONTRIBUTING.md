# Contributing to Star Defender

Thank you for your interest in contributing to Star Defender! This document provides guidelines and instructions for contributing to the project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Code Style](#code-style)
- [Testing](#testing)
- [Submitting Changes](#submitting-changes)
- [Reporting Bugs](#reporting-bugs)
- [Suggesting Features](#suggesting-features)

## Code of Conduct

By participating in this project, you agree to maintain a respectful and inclusive environment. Be kind, be professional, and be constructive in your feedback.

## Getting Started

1. **Fork the repository** on GitHub
2. **Clone your fork** locally:
   ```bash
   git clone https://github.com/your-username/StarDefender-Alpha.git
   cd StarDefender-Alpha
   ```
3. **Add the upstream repository**:
   ```bash
   git remote add upstream https://github.com/mansour-90/StarDefender-Alpha.git
   ```

## Development Setup

1. **Install Node.js 18+** if you haven't already

2. **Install dependencies**:

   ```bash
   npm install
   ```

3. **Copy the environment file**:

   ```bash
   cp .env.example .env
   ```

4. **Configure Firebase** (optional, for leaderboard features):
   - Create a Firebase project
   - Add your Firebase configuration to `.env`
   - See [DEPLOYMENT.md](./DEPLOYMENT.md) for detailed instructions

5. **Start the development server**:

   ```bash
   npm run dev
   ```

6. **Open the game** in your browser at `http://localhost:3000`

## Making Changes

1. **Create a new branch** for your changes:

   ```bash
   git checkout -b feature/your-feature-name
   ```

2. **Make your changes** following the code style guidelines

3. **Test your changes** thoroughly:
   - Test in different browsers (Chrome, Firefox, Safari)
   - Test on different devices (desktop, tablet, mobile)
   - Verify no TypeScript errors: `npm run type-check`
   - Verify no linting errors: `npm run lint`

4. **Commit your changes**:
   ```bash
   git add .
   git commit -m "feat: Add your feature description"
   ```

### Commit Message Format

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

- `feat:` - A new feature
- `fix:` - A bug fix
- `docs:` - Documentation changes
- `style:` - Code style changes (formatting, etc.)
- `refactor:` - Code refactoring without changing functionality
- `perf:` - Performance improvements
- `test:` - Adding or updating tests
- `chore:` - Maintenance tasks, dependency updates, etc.

Examples:

```
feat: Add new alien type with laser beam attack
fix: Resolve collision detection issue with fast-moving bullets
docs: Update README with installation instructions
perf: Optimize particle rendering system
```

## Code Style

### TypeScript/JavaScript

- Use **TypeScript** for type safety
- Follow the **ESLint** configuration
- Use **Prettier** for consistent formatting
- Prefer **functional components** and hooks over class components
- Use **meaningful variable names**
- Add **comments for complex logic**

### Formatting

Run Prettier before committing:

```bash
npm run format
```

Check formatting:

```bash
npm run format:check
```

### Linting

Fix linting issues:

```bash
npm run lint:fix
```

Check for linting errors:

```bash
npm run lint
```

### Type Checking

Always ensure TypeScript compilation succeeds:

```bash
npm run type-check
```

### Run All Checks

Run all quality checks at once:

```bash
npm run validate
```

## Project Structure

```
.
├── App.tsx                 # Main application component
├── index.tsx              # Application entry point
├── components/            # React UI components
│   ├── common/           # Reusable components
│   ├── dev/              # Development panel components
│   └── ErrorBoundary.tsx # Error handling component
├── engine/               # Core game engine (decoupled from React)
│   ├── gameStateSystem.ts
│   ├── renderSystem.ts
│   ├── collisionSystem.ts
│   ├── alienSystem.ts
│   └── ...
├── hooks/                # Custom React hooks
├── src/                  # Additional source files
│   ├── config.ts        # Game configuration loader
│   ├── firebase.ts      # Firebase integration
│   └── stores/          # Zustand state management
├── public/              # Static assets
│   ├── gameConfig.json  # Game balance and mechanics
│   └── levels.json      # Level definitions
└── types.ts             # TypeScript type definitions
```

## Testing

Currently, the project uses manual testing. When adding new features:

1. **Test all game modes**: Intro, gameplay, boss battles, game over
2. **Test different difficulties**: Easy, medium, hard
3. **Test edge cases**: Low health, power-ups, collision scenarios
4. **Test performance**: Ensure smooth 60 FPS gameplay
5. **Test responsiveness**: Different screen sizes and orientations

## Submitting Changes

1. **Push your branch** to your fork:

   ```bash
   git push origin feature/your-feature-name
   ```

2. **Create a Pull Request** on GitHub:
   - Go to the original repository
   - Click "New Pull Request"
   - Select your fork and branch
   - Fill in the PR template with details about your changes

3. **PR Requirements**:
   - Clear description of what changes you made and why
   - Reference any related issues
   - Screenshots/videos for visual changes
   - Confirmation that all checks pass
   - No merge conflicts with main branch

4. **Review Process**:
   - Maintainers will review your PR
   - Address any feedback or requested changes
   - Once approved, your PR will be merged

## Reporting Bugs

When reporting a bug, please include:

1. **Clear description** of the bug
2. **Steps to reproduce** the issue
3. **Expected behavior** vs actual behavior
4. **Screenshots or videos** if applicable
5. **Environment details**:
   - Browser and version
   - Operating system
   - Device type (desktop/mobile)
   - Screen resolution
6. **Console errors** if any (check browser DevTools)

## Suggesting Features

We welcome feature suggestions! When suggesting a feature:

1. **Check existing issues** to avoid duplicates
2. **Describe the feature** clearly and in detail
3. **Explain the use case** - why would this be useful?
4. **Provide examples** or mockups if possible
5. **Consider implementation** - any technical considerations?

## Areas for Contribution

Here are some areas where contributions are especially welcome:

### Gameplay

- New alien types with unique behaviors
- New power-up types
- Additional boss battle patterns
- New level patterns and formations

### Technical

- Performance optimizations
- Accessibility improvements (ARIA labels, keyboard navigation)
- Cross-browser compatibility fixes
- Mobile responsiveness improvements
- Test coverage

### Content

- Sound effects and music
- Visual effects and particles
- UI/UX improvements
- Documentation improvements

### Infrastructure

- CI/CD pipeline setup
- Automated testing
- Performance monitoring
- Error tracking integration

## Questions?

If you have questions about contributing:

1. Check the [README.md](./README.md) for general information
2. Check the [DEPLOYMENT.md](./DEPLOYMENT.md) for deployment information
3. Open a discussion on GitHub
4. Reach out to the maintainers

## License

By contributing to Star Defender, you agree that your contributions will be licensed under the same license as the project.

---

Thank you for contributing to Star Defender! 🚀✨
