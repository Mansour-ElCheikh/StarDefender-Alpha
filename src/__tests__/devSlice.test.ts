import { describe, it, expect, beforeEach, beforeAll } from 'vitest';
import { useGameStore } from '../../contexts/GameContext';
import { devSettingsRef, sessionLogRef, currentSessionStatsRef } from '../../contexts/GameContext';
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

describe('Store: Dev Slice', () => {
    beforeEach(() => {
        useGameStore.getState().reset();
    });

    it('setDevSetting should update devSettings and log change during game', () => {
        useGameStore.getState().setGameState('playing');
        sessionLogRef.current = { playerId: 'test-player', startTime: '', difficulty: 'medium', isDemo: false, initialSettings: {} as any, calibrationChanges: [], finalStats: {} as any };
        currentSessionStatsRef.current = { survivalTime: 1000 } as any;

        useGameStore.getState().setDevSetting('alienFormationSpeed', 5);
        
        const state = useGameStore.getState();
        expect(state.devSettings.alienFormationSpeed).toBe(5);
        expect(devSettingsRef.current.alienFormationSpeed).toBe(5);
        expect(sessionLogRef.current?.calibrationChanges.length).toBe(1);
    });

    it('resetDevSettings should restore defaults for a difficulty', () => {
        useGameStore.getState().setDevSetting('alienFormationSpeed', 999);
        useGameStore.getState().resetDevSettings('easy');
        const state = useGameStore.getState();
        expect(state.devSettings.alienFormationSpeed).not.toBe(999);
        expect(state.devSettings.alienFireRate).toBeGreaterThan(0);
    });
});
