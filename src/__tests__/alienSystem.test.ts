import { describe, it, expect, beforeAll } from 'vitest';
import { generateManifestChunk, updateAliensSystem } from '../engine/alienSystem';
import { initializeGameState } from '../engine/gameStateSystem';
import { ParticleSpawner } from '../engine/spawnerSystem';
import { gameConfig, loadGameConfig, loadLevels } from '../config';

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

describe('Engine: Alien System', () => {
    it('generateManifestChunk: should generate a row of aliens', () => {
        const state = initializeGameState('medium', 1);
        generateManifestChunk(state);
        const cols = gameConfig.aliens.formation.cols;
        expect(state.alienManifest.length).toBe(cols);
        expect(state.manifestGenerator!.currentRow).toBe(1);
    });

    it('generateManifestChunk: should complete after all rows', () => {
        const state = initializeGameState('medium', 1);
        const rows = gameConfig.aliens.formation.rows;
        for (let i = 0; i < rows; i++) {
            generateManifestChunk(state);
        }
        expect(state.manifestGenerator!.isComplete).toBe(true);
    });

    it('updateAliensSystem: should move formation horizontally', () => {
        const state = initializeGameState('medium', 1);
        state.status = 'playing';
        const alien = state.pools.aliens.get()!;
        alien.status = 'alive';
        const initialX = state.formation.x;
        updateAliensSystem(state, 16.67, 1, new ParticleSpawner(), state.devSettings);
        expect(state.formation.x).toBeGreaterThan(initialX);
    });

    it('updateAliensSystem: should make a swooper alien dive', () => {
        const state = initializeGameState('medium', 1);
        state.status = 'playing';
        state.devSettings.alienDiveChance = 1.0; // Force dive
        const alien = state.pools.aliens.get()!;
        alien.status = 'alive';
        alien.type = 'swooper';
        updateAliensSystem(state, 16.67, 1, new ParticleSpawner(), state.devSettings);
        expect(alien.status).toBe('diving');
    });

    it('updateAliensSystem: should process and release a dying alien', () => {
        const state = initializeGameState('medium', 1);
        state.status = 'playing';
        const alien = state.pools.aliens.get()!;
        alien.status = 'dying';
        alien.hitTimer = 50;
        const initialActive = state.pools.aliens.getActiveObjects().length;
        updateAliensSystem(state, 100, 1, new ParticleSpawner(), state.devSettings); // delta > hitTimer
        expect(state.pools.aliens.getActiveObjects().length).toBe(initialActive - 1);
    });
});
