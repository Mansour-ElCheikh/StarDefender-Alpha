import { describe, it, expect, beforeAll } from 'vitest';
import { setupBossSystem, updateBossSystem } from '../engine/bossSystem';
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

describe('Engine: Boss System', () => {
    it('setupBossSystem: should create a boss with correct initial state', () => {
        const boss = setupBossSystem(15);
        expect(boss.phase).toBe('entering');
        expect(boss.health).toBe(gameConfig.boss.baseHealth + gameConfig.boss.healthScalingPerEncounter);
        expect(boss.position.y).toBeLessThan(0);
    });

    it('updateBossSystem: should move boss onto the screen during "entering" phase', () => {
        const state = initializeGameState('medium', 15);
        state.status = 'bossBattle'; // Manually set status for test
        const boss = state.boss!;
        const initialY = boss.position.y;
        updateBossSystem(state, 16.67, 1, new ParticleSpawner());
        expect(boss.position.y).toBeGreaterThan(initialY);
    });

    it('updateBossSystem: should transition to phase1 after entering', () => {
        const state = initializeGameState('medium', 15);
        state.status = 'bossBattle';
        const boss = state.boss!;
        boss.position.y = gameConfig.boss.enterY;
        updateBossSystem(state, 16.67, 1, new ParticleSpawner());
        expect(boss.phase).toBe('phase1');
        expect(boss.velocity.x).not.toBe(0);
    });

    it('updateBossSystem: should transition to phase2 when health drops', () => {
        const state = initializeGameState('medium', 15);
        state.status = 'bossBattle';
        const boss = state.boss!;
        boss.phase = 'phase1';
        boss.health = boss.maxHealth * (gameConfig.boss.phase2HealthThreshold - 0.01);
        updateBossSystem(state, 16.67, 1, new ParticleSpawner());
        expect(boss.phase).toBe('phase2');
    });

    it('updateBossSystem: should enter "dying" phase when health is zero', () => {
        const state = initializeGameState('medium', 15);
        state.status = 'bossBattle';
        const boss = state.boss!;
        boss.phase = 'phase1';
        boss.health = 0;
        updateBossSystem(state, 16.67, 1, new ParticleSpawner());
        expect(boss.defeatedPhase).toBe('dying');
    });

    it('updateBossSystem: should enter "finished" phase after dying timer expires', () => {
        const state = initializeGameState('medium', 15);
        state.status = 'bossBattle';
        const boss = state.boss!;
        boss.defeatedPhase = 'dying';
        boss.defeatedTimer = 100;
        updateBossSystem(state, 200, 1, new ParticleSpawner()); // delta > timer
        expect(boss.defeatedPhase).toBe('finished');
        expect(boss.finalExplosionTriggered).toBe(true);
    });
});
