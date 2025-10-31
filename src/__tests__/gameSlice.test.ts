import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { useGameStore } from '../../contexts/GameContext';
import { sessionLogRef } from '../../contexts/GameContext';
import { loadGameConfig, loadLevels } from '../config';

beforeAll(async () => {
    if (!global.fetch) {
        global.fetch = async (url) => {
            const fs = await import('fs');
            const path = await import('path');
            const filePath = path.join(process.cwd(), 'public', url.toString());
            const fileContent = fs.readFileSync(filePath, 'utf-8');
            return new Response(fileContent, {
                headers: { 'Content-Type': 'application/json' },
            });
        };
    }
    await loadGameConfig();
    await loadLevels();
});

describe('Store: Game Slice', () => {
    beforeEach(() => {
        useGameStore.getState().reset();
    });

    it('startGame should set state correctly for a new game', () => {
        const options = { difficulty: 'hard' as const, startLevel: 5 };
        useGameStore.getState().startGame(options);
        const state = useGameStore.getState();
        expect(state.gameState).toBe('getReady');
        expect(state.difficulty).toBe('hard');
        expect(state.devStartLevel).toBe(5);
        expect(state.isUserInteracted).toBe(true);
    });

    it('startGame should set state correctly for demo mode', () => {
        const options = { difficulty: 'easy' as const, isDemo: true };
        useGameStore.getState().startGame(options);
        const state = useGameStore.getState();
        expect(state.isUserInteracted).toBe(false);
    });

    it('handleGameOver should transition state and set scores', () => {
        sessionLogRef.current = { playerId: 'test-player', startTime: '', difficulty: 'medium', isDemo: false, initialSettings: {} as any, calibrationChanges: [], finalStats: {} as any };
        useGameStore.getState().handleGameOver(12345, { finalScore: 12345 } as any);
        const state = useGameStore.getState();
        expect(state.gameState).toBe('gameOver');
        expect(state.lastScore).toBe(12345);
        expect(state.lastSessionLog).not.toBeNull();
    });

    it('backToIntro should reset to the intro screen', () => {
        useGameStore.getState().backToIntro();
        expect(useGameStore.getState().gameState).toBe('intro');
    });
});
