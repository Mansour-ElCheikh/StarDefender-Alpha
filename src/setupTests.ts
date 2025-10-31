import { vi } from 'vitest';

// Mock the audioManager to prevent audio from playing during tests
vi.mock('./audioManager', () => ({
  audioManager: {
    play: vi.fn(),
    stop: vi.fn(),
    stopAll: vi.fn(),
    stopLoopingSfx: vi.fn(),
    initialize: vi.fn(),
    unlockAndStart: vi.fn(),
    setSfxVolume: vi.fn(),
    setBgmVolume: vi.fn(),
    setMute: vi.fn(),
    toggleMute: vi.fn(),
  },
  __setMockAudioManager: vi.fn(),
}));

// Mock firebase
vi.mock('./firebase', () => ({
  db: null, // Default to null, tests can override if they need db
}));
