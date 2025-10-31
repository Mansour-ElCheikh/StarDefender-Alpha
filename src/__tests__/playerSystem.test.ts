import { describe, it, expect, beforeAll } from 'vitest';
import { updatePlayerSystem } from '../engine/playerSystem';
import type { GameEngineState, InputState, Player } from '../types';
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

const createDefaultPlayer = (): Player => ({
    id: 'player1',
    position: { x: gameConfig.engine.gameWidth / 2 - gameConfig.player.size.width / 2, y: 500 },
    size: { ...gameConfig.player.size },
    velocity: { x: 0, y: 0 },
    lives: 3, isInvincible: false, invincibilityTimer: 0, hitFlashTimer: 0,
    powerUps: { shield: 0, rapidFireTimer: 0, spreadShotTimer: 0, tripleShotTimer: 0, laserTimer: 0, rapidFireMax: 0, spreadShotMax: 0, tripleShotMax: 0, laserMax: 0 },
    isControlsReversed: false, controlsReversedTimer: 0,
});

describe('Engine: Player System', () => {
    it('should move player left with keyboard input', () => {
        const player = createDefaultPlayer();
        const mockState = { player, status: 'playing' } as GameEngineState;
        const mockInput: InputState = { keysPressed: { [gameConfig.controls.keyBindings.moveLeftPrimary]: true }, mousePosition: { x: 0, y: 0 }, isFiring: false, activeInputMethod: 'keyboard' };
        const initialX = player.position.x;
        updatePlayerSystem(mockState, mockInput, 16.67, 1);
        expect(player.position.x).toBeLessThan(initialX);
        expect(player.velocity.x).toBeLessThan(0);
    });

    it('should not move player if game state is not active', () => {
        const player = createDefaultPlayer();
        const mockState = { player, status: 'getReady' } as GameEngineState; // Not 'playing'
        const mockInput: InputState = { keysPressed: { [gameConfig.controls.keyBindings.moveRightPrimary]: true }, mousePosition: { x: 0, y: 0 }, isFiring: false, activeInputMethod: 'keyboard' };
        const initialX = player.position.x;
        updatePlayerSystem(mockState, mockInput, 16.67, 1);
        expect(player.position.x).toBe(initialX);
        expect(player.velocity.x).toBe(0);
    });

    it('should stop player at the right boundary', () => {
        const player = createDefaultPlayer();
        const rightBoundary = gameConfig.engine.gameWidth - player.size.width;
        player.position.x = rightBoundary;
        const mockState = { player, status: 'playing' } as GameEngineState;
        const mockInput: InputState = { keysPressed: { [gameConfig.controls.keyBindings.moveRightPrimary]: true }, mousePosition: { x: 0, y: 0 }, isFiring: false, activeInputMethod: 'keyboard' };
        updatePlayerSystem(mockState, mockInput, 16.67, 1);
        expect(player.position.x).toBe(rightBoundary);
    });

    it('should decrease invincibility timer when active', () => {
        const player = createDefaultPlayer();
        player.isInvincible = true;
        player.invincibilityTimer = 1000;
        const mockState = { player, status: 'playing' } as GameEngineState;
        const mockInput: InputState = { keysPressed: {}, mousePosition: { x: 0, y: 0 }, isFiring: false, activeInputMethod: 'keyboard' };
        updatePlayerSystem(mockState, mockInput, 500, 1); // 500ms delta
        expect(player.invincibilityTimer).toBe(500);
        expect(player.isInvincible).toBe(true);
    });

    it('should deactivate invincibility when timer runs out', () => {
        const player = createDefaultPlayer();
        player.isInvincible = true;
        player.invincibilityTimer = 100;
        const mockState = { player, status: 'playing' } as GameEngineState;
        const mockInput: InputState = { keysPressed: {}, mousePosition: { x: 0, y: 0 }, isFiring: false, activeInputMethod: 'keyboard' };
        updatePlayerSystem(mockState, mockInput, 200, 1); // 200ms delta
        expect(player.isInvincible).toBe(false);
        expect(player.invincibilityTimer).toBeLessThanOrEqual(0);
    });
});
