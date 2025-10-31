import type { GameEngineState, Alien, InputState } from '../types';
import { gameConfig } from '../config';

// FIX: Update function signature to use pools and get active objects for aliens and bullets.
export function runDemoAISystem(state: Pick<GameEngineState, 'player' | 'pools'>): InputState {
    const { player, pools } = state;
    const { gameWidth, gameHeight } = gameConfig.engine!;
    const aliens = pools.aliens.getActiveObjects();
    const alienBullets = pools.alienBullets.getActiveObjects();
    const playerConfig = gameConfig.player!;
    const alienConfig = gameConfig.aliens!;
    const aiConfig = gameConfig.ai!;
    
    const keysPressed: Record<string, boolean> = { 'ArrowLeft': false, 'ArrowRight': false };
    let isFiring = false;

    // --- Evasion Logic ---
    const threateningBullet = alienBullets
        .filter(b => b.position.y > gameHeight * aiConfig.bulletDetectionYFactor && b.position.y < player.position.y + aiConfig.bulletDetectionYOffset)
        .sort((a, b) => (player.position.y - a.position.y) - (player.position.y - b.position.y))
        [0];

    if (threateningBullet && Math.abs(threateningBullet.position.x - (player.position.x + player.size.width / 2)) < player.size.width * aiConfig.evasionSensitivity) {
        if (threateningBullet.position.x < player.position.x + player.size.width / 2) {
            keysPressed['ArrowRight'] = true;
        } else {
            keysPressed['ArrowLeft'] = true;
        }
        // FIX: Add missing 'activeInputMethod' property to satisfy the InputState type.
        return { keysPressed, isFiring: false, mousePosition: { x: 0, y: 0 }, activeInputMethod: 'keyboard' };
    }

    // --- Targeting and Firing Logic ---
    if (aliens.length > 0) {
        // FIX: The initial value for reduce must be typed for TypeScript to correctly infer
        // the type of the accumulator and the final result. Without this, `target` would be `unknown`.
        const bottomAliens = aliens.reduce((acc, alien) => {
            const col = Math.round(alien.initialFormationPosition.x / (alienConfig.size.width + alienConfig.formation.spacing.x));
            if (!acc[col] || acc[col].position.y < alien.position.y) {
                acc[col] = alien;
            }
            return acc;
        }, {} as Record<number, Alien>);

        const targetableAliens = Object.values(bottomAliens);
        const target = targetableAliens[Math.floor(Math.random() * targetableAliens.length)];

        if (target) {
            const playerCenterX = player.position.x + playerConfig.size.width / 2;
            const targetCenterX = target.position.x + target.size.width / 2;
            
            if (playerCenterX < targetCenterX - aiConfig.targetingTolerance) {
                keysPressed['ArrowRight'] = true;
            } else if (playerCenterX > targetCenterX + aiConfig.targetingTolerance) {
                keysPressed['ArrowLeft'] = true;
            }
        }
    } else {
        const playerCenterX = player.position.x + playerConfig.size.width / 2;
        if (playerCenterX < gameWidth / 2 - aiConfig.centeringTolerance) {
            keysPressed['ArrowRight'] = true;
        } else if (playerCenterX > gameWidth / 2 + aiConfig.centeringTolerance) {
            keysPressed['ArrowLeft'] = true;
        }
    }

    isFiring = aliens.length > 0;

    // FIX: Add missing 'activeInputMethod' property to satisfy the InputState type.
    return { keysPressed, isFiring, mousePosition: { x: 0, y: 0 }, activeInputMethod: 'keyboard' };
}