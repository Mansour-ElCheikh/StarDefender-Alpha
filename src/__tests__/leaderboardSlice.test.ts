import { describe, it, expect, vi, beforeEach } from 'vitest';
import { useGameStore } from '../../contexts/GameContext';
import { db } from '../firebase';

vi.mock('../firebase');

describe('Store: Leaderboard Slice', () => {
  beforeEach(() => {
    useGameStore.getState().reset();
    vi.clearAllMocks();
  });

  it('fetchHighScores should fetch and parse scores from mocked firebase', async () => {
    const mockDocs = [
      { data: () => ({ name: 'Player2', score: 2000, difficulty: 'hard', createdAt: { toDate: () => new Date() } }) },
      { data: () => ({ name: 'Player1', score: 1000, difficulty: 'medium', createdAt: { toDate: () => new Date() } }) },
    ];
    const mockGet = vi.fn().mockResolvedValue({
      docs: mockDocs,
      forEach: (callback: (doc: any) => void) => mockDocs.forEach(callback),
    });

    const mockDb = {
      collection: vi.fn().mockReturnValue({
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        get: mockGet,
      }),
    };
    
    // @ts-ignore - We are dynamically assigning the mock
    vi.spyOn(await import('../firebase'), 'db', 'get').mockReturnValue(mockDb);

    await useGameStore.getState().fetchHighScores();

    const state = useGameStore.getState().leaderboardState;
    expect(state.isLoading).toBe(false);
    expect(state.error).toBeNull();
    expect(state.scores.length).toBe(2);
    expect(state.scores[0].name).toBe('Player2');
    expect(state.scores[0].score).toBe(2000);
  });

  it('fetchHighScores should handle fetch errors', async () => {
    const mockGet = vi.fn().mockRejectedValue(new Error('Mock Firebase error'));
    const mockDb = {
      collection: vi.fn().mockReturnValue({
        orderBy: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        get: mockGet,
      }),
    };
    
    // @ts-ignore
    vi.spyOn(await import('../firebase'), 'db', 'get').mockReturnValue(mockDb);
    
    // Prevent vitest from logging the expected error to the console
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    await useGameStore.getState().fetchHighScores();
    
    const state = useGameStore.getState().leaderboardState;
    expect(state.isLoading).toBe(false);
    expect(state.error).not.toBeNull();
    expect(state.error).toContain('Mock Firebase error');
    expect(state.scores.length).toBe(0);

    consoleErrorSpy.mockRestore();
  });
});
