import type { GameEngineState, InputState } from '../types';
import { GAME_WIDTH, KEY_BINDINGS } from '../constants';
import { gameConfig } from '../src/config';

export function updatePlayerSystem(
    state: GameEngineState,
    input: InputState,
    delta: number,
    deltaMultiplier: number
): void {
    const { player } = state;
    const config = gameConfig.player!;

    if (player.isReturningToStart) {
        const targetX = GAME_WIDTH / 2 - player.size.width / 2;
        const dx = targetX - player.position.x;
        const speed = config.returnSpeed * deltaMultiplier;
        if (Math.abs(dx) < speed) {
            player.position.x = targetX;
            player.isReturningToStart = false;
        } else {
            player.position.x += Math.sign(dx) * speed;
        }
        player.velocity.x = 0;
        return;
    }
    
    if (input.keysPressed[KEY_BINDINGS.MOVE_LEFT_PRIMARY] || input.keysPressed[KEY_BINDINGS.MOVE_RIGHT_PRIMARY] || input.keysPressed[KEY_BINDINGS.FIRE]) {
        state.keyboardInputDetected = true;
    }

    if (state.keyboardInputDetected) {
        // Keyboard controls
        const isMovingLeft = input.keysPressed[KEY_BINDINGS.MOVE_LEFT_PRIMARY] || input.keysPressed[KEY_BINDINGS.MOVE_LEFT_SECONDARY] || input.keysPressed[KEY_BINDINGS.MOVE_LEFT_SECONDARY_UPPER];
        const isMovingRight = input.keysPressed[KEY_BINDINGS.MOVE_RIGHT_PRIMARY] || input.keysPressed[KEY_BINDINGS.MOVE_RIGHT_SECONDARY] || input.keysPressed[KEY_BINDINGS.MOVE_RIGHT_SECONDARY_UPPER];

        if (isMovingLeft) {
            player.velocity.x = -config.speed;
        } else if (isMovingRight) {
            player.velocity.x = config.speed;
        } else {
            player.velocity.x = 0;
        }
        player.position.x += player.velocity.x * deltaMultiplier;
    } else {
        // Mouse or Touch controls
        const targetX = input.mousePosition.x - player.size.width / 2;
        const currentDeltaX = targetX - player.position.x;

        if (input.isTouchActive) {
            // Direct movement for touch
            player.position.x = targetX;
            // Approximate velocity for thruster graphic
            player.velocity.x = deltaMultiplier > 0 ? currentDeltaX / deltaMultiplier : 0;
        } else {
            // Smoothed movement for mouse
            const moveStep = currentDeltaX / config.mouseSmoothingFactor;
            player.position.x += moveStep;
            player.velocity.x = deltaMultiplier > 0 ? moveStep / deltaMultiplier : 0;
        }
    }


    // Boundary checks
    if (player.position.x < 0) {
        player.position.x = 0;
        player.velocity.x = 0;
    }
    if (player.position.x > GAME_WIDTH - player.size.width) {
        player.position.x = GAME_WIDTH - player.size.width;
        player.velocity.x = 0;
    }

    // Update invincibility
    if (player.isInvincible) {
        player.invincibilityTimer -= delta;
        if (player.invincibilityTimer <= 0) {
            player.isInvincible = false;
        }
    }
}
