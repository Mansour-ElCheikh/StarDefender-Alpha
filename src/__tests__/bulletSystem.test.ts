import { describe, it, expect, beforeAll } from 'vitest';
import { updateBulletsSystem, handleShootingSystem } from '../engine/bulletSystem';
import { initializeGameState } from '../engine/gameStateSystem';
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

describe('Engine: Bullet System', () => {
    it('updateBulletsSystem: should move player bullet up', () => {
        const state = initializeGameState('medium', 1);
        const bullet = state.pools.bullets.get()!;
        bullet.position = { x: 100, y: 300 };
        bullet.velocity = { x: 0, y: -10 };
        updateBulletsSystem(state, 16.67, 1);
        expect(bullet.position.y).toBe(300 - 10);
    });

    it('updateBulletsSystem: should release player bullet off-screen and count as miss', () => {
        const state = initializeGameState('medium', 1);
        const bullet = state.pools.bullets.get()!;
        bullet.owner = 'player';
        bullet.position = { x: 100, y: -20 };
        bullet.velocity = { x: 0, y: -10 };
        bullet.size = { width: 5, height: 10 };
        const initialActive = state.pools.bullets.getActiveObjects().length;
        updateBulletsSystem(state, 16.67, 1);
        expect(state.pools.bullets.getActiveObjects().length).toBe(initialActive - 1);
        expect(state.sessionStats.misses).toBe(1);
    });

    it('handleShootingSystem: should create a player bullet on fire', () => {
        const state = initializeGameState('medium', 1);
        state.playerShotCooldown = 0;
        state.status = 'playing';
        const soundsToPlay = new Set<string>();
        handleShootingSystem(state, 16.67, soundsToPlay, true, state.devSettings);
        expect(state.pools.bullets.getActiveObjects().length).toBe(1);
        expect(state.sessionStats.shotsFired).toBe(1);
        expect(soundsToPlay.has('shoot')).toBe(true);
    });

    it('handleShootingSystem: should respect player shot cooldown', () => {
        const state = initializeGameState('medium', 1);
        state.playerShotCooldown = 100;
        state.status = 'playing';
        const soundsToPlay = new Set<string>();
        handleShootingSystem(state, 16.67, soundsToPlay, true, state.devSettings);
        expect(state.pools.bullets.getActiveObjects().length).toBe(0);
    });

    it('handleShootingSystem: should create 3 bullets for tripleShot', () => {
        const state = initializeGameState('medium', 1);
        state.playerShotCooldown = 0;
        state.player.powerUps.tripleShotTimer = 1000;
        state.status = 'playing';
        const soundsToPlay = new Set<string>();
        handleShootingSystem(state, 16.67, soundsToPlay, true, state.devSettings);
        expect(state.pools.bullets.getActiveObjects().length).toBe(3);
        expect(state.sessionStats.shotsFired).toBe(3);
    });

    it('handleShootingSystem: should allow an alien to shoot', () => {
        const state = initializeGameState('medium', 1);
        state.alienShotCooldown = 0;
        state.status = 'playing';
        const alien = state.pools.aliens.get()!;
        alien.status = 'alive';
        const soundsToPlay = new Set<string>();
        handleShootingSystem(state, 16.67, soundsToPlay, false, state.devSettings);
        expect(state.pools.alienBullets.getActiveObjects().length).toBe(1);
    });
});
