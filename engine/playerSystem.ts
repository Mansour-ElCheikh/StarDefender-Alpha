import type { GameEngineState, InputState, Alien, Bullet, Player } from '../types';
import { gameConfig } from '../src/config';
import { Rectangle } from '../src/engine/Quadtree';

// Helper function to update all player timers, avoiding code duplication.
function updateTimers(player: Player, delta: number): void {
    if (player.isInvincible) {
        player.invincibilityTimer -= delta;
        if (player.invincibilityTimer <= 0) {
            player.isInvincible = false;
        }
    }
    if (player.hitFlashTimer > 0) {
        player.hitFlashTimer -= delta;
    }
    if (player.controlsReversedTimer > 0) {
        player.controlsReversedTimer -= delta;
        if (player.controlsReversedTimer <= 0) {
            player.isControlsReversed = false;
        }
    }
}

export function updatePlayerSystem(
    state: GameEngineState,
    input: InputState,
    delta: number,
    deltaMultiplier: number
): void {
    const { player, status } = state;
    const config = gameConfig.player!;
    const engineConfig = gameConfig.engine!;

    // --- CINEMATIC MOVEMENT OVERRIDE ---
    // If the player is in an automated sequence, that logic takes precedence.
    // The 'return' statements are crucial to prevent standard gameplay logic from interfering.

    if (player.isExiting) {
        const exitConfig = config.exitLogic;
        
        // 1. Define threat detection area for auto-dodge
        const detectionBox = new Rectangle(
            player.position.x - exitConfig.detectionBoxXPadding,
            player.position.y - exitConfig.detectionBoxHeight,
            player.size.width + exitConfig.detectionBoxWidthPadding,
            exitConfig.detectionBoxHeight
        );

        // 2. Query quadtree for potential threats
        const potentialThreats = state.quadtree.retrieve(detectionBox);
        let closestThreat: Bullet | Alien | null = null;
        let minDistance = Infinity;

        for (const item of potentialThreats) {
            const entity = item.data.entity;
            if (item.data.type === 'alienBullet' || (item.data.type === 'alien' && ((entity as Alien).status === 'diving' || (entity as Alien).type === 'minion'))) {
                const threat = entity as Bullet | Alien;
                const willCollideX = Math.abs((threat.position.x + threat.size.width / 2) - (player.position.x + player.size.width / 2)) < (player.size.width / 2 + threat.size.width / 2 + exitConfig.collisionBuffer);
                if (willCollideX) {
                    const distance = player.position.y - threat.position.y;
                    if (distance > 0 && distance < minDistance) {
                        minDistance = distance;
                        closestThreat = threat;
                    }
                }
            }
        }

        // 3. Determine dodge target X position
        let targetX = engineConfig.gameWidth / 2 - player.size.width / 2; // Default target is center
        if (closestThreat) {
            player.isDodging = true;
            targetX = (closestThreat.position.x < player.position.x)
                ? player.position.x + exitConfig.dodgeDistance
                : player.position.x - exitConfig.dodgeDistance;
        } else {
            player.isDodging = false;
        }
        targetX = Math.max(0, Math.min(engineConfig.gameWidth - player.size.width, targetX));

        // 4. Apply movement
        player.velocity.x = (targetX - player.position.x) * exitConfig.dodgeSpeedFactor;
        player.position.x += player.velocity.x * deltaMultiplier;

        const exitProgress = (engineConfig.gameHeight - player.position.y) / engineConfig.gameHeight;
        const easingFactor = Math.pow(exitProgress, 2);
        const minExitSpeed = config.exitSpeed * 0.2;
        const maxExitSpeed = config.exitSpeed * 1.5;
        const currentExitSpeed = minExitSpeed + (maxExitSpeed - minExitSpeed) * easingFactor;
        player.position.y -= currentExitSpeed * deltaMultiplier;
        
        updateTimers(player, delta);
        return; // Exit early
    }
    
    if (player.isEntering) {
        player.velocity.x = 0;
        const targetY = engineConfig.gameHeight - config.size.height - config.startYPadding;
        const distanceToTarget = player.position.y - targetY;
        const totalDistance = engineConfig.gameHeight - targetY;
    
        if (distanceToTarget > 0) {
            const progress = Math.max(0, 1 - (distanceToTarget / totalDistance));
            const easingFactor = 1 - Math.pow(1 - progress, 3);
            const maxSpeed = config.enterSpeed;
            const minSpeed = config.enterSpeed * 0.1;
            const speed = minSpeed + (maxSpeed - minSpeed) * (1 - easingFactor);
            player.position.y -= speed * deltaMultiplier;
    
            if (player.position.y <= targetY) {
                player.position.y = targetY;
                player.isEntering = false;
            }
        } else {
            player.position.y = targetY;
            player.isEntering = false;
        }
        updateTimers(player, delta);
        return; // Exit early
    }

    // --- STANDARD GAMEPLAY LOGIC ---
    // This section only runs if no cinematic is active.
    if (status === 'playing' || status === 'bossBattle') {
        const keyBindings = gameConfig.controls!.keyBindings;
        const movementMultiplier = player.isControlsReversed ? -1 : 1;

        if (input.activeInputMethod === 'keyboard') {
            const isMovingLeft = input.keysPressed[keyBindings.moveLeftPrimary] || input.keysPressed[keyBindings.moveLeftSecondary] || input.keysPressed[keyBindings.moveLeftSecondaryUpper];
            const isMovingRight = input.keysPressed[keyBindings.moveRightPrimary] || input.keysPressed[keyBindings.moveRightSecondary] || input.keysPressed[keyBindings.moveRightSecondaryUpper];

            if (isMovingLeft) {
                player.velocity.x = -config.speed * movementMultiplier;
            } else if (isMovingRight) {
                player.velocity.x = config.speed * movementMultiplier;
            } else {
                player.velocity.x = 0;
            }
            player.position.x += player.velocity.x * deltaMultiplier;
        } else {
            const targetX = player.isControlsReversed
                ? (engineConfig.gameWidth - input.mousePosition.x) - player.size.width / 2
                : input.mousePosition.x - player.size.width / 2;

            if (input.isTouchActive) {
                const currentDeltaX = targetX - player.position.x;
                player.position.x = targetX;
                player.velocity.x = deltaMultiplier > 0 ? currentDeltaX / deltaMultiplier : 0;
            } else {
                const currentDeltaX = targetX - player.position.x;
                const moveStep = currentDeltaX / config.mouseSmoothingFactor;
                player.position.x += moveStep;
                player.velocity.x = deltaMultiplier > 0 ? moveStep / deltaMultiplier : 0;
            }
        }
    
        if (player.position.x < 0) player.position.x = 0;
        if (player.position.x > engineConfig.gameWidth - player.size.width) player.position.x = engineConfig.gameWidth - player.size.width;

    } else {
        // If not in an active state (e.g., getReady), freeze player movement.
        player.velocity.x = 0;
    }

    updateTimers(player, delta);
}
