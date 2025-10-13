import type { GameEngineState, Alien, InputState } from '../types';
import { GAME_HEIGHT, GAME_WIDTH } from '../constants';
import { gameConfig } from '../src/config';

export const AI_CONFIG = {
    BULLET_DETECTION_Y_FACTOR: 1/3,
    BULLET_DETECTION_Y_OFFSET: 20,
    EVASION_SENSITIVITY: 0.8,
    TARGETING_TOLERANCE: 5,
    CENTERING_TOLERANCE: 10,
};

export function runDemoAISystem(state: Pick<GameEngineState, 'player' | 'aliens' | 'alienBullets'>): InputState {
    const { player, aliens, alienBullets } = state;
    const playerConfig = gameConfig.player!;
    const alienConfig = gameConfig.aliens!;
    
    const keysPressed: Record<string, boolean> = { 'ArrowLeft': false, 'ArrowRight': false };
    let isFiring = false;

    // --- Evasion Logic ---
    const threateningBullet = alienBullets
        .filter(b => b.position.y > GAME_HEIGHT * AI_CONFIG.BULLET_DETECTION_Y_FACTOR && b.position.y < player.position.y + AI_CONFIG.BULLET_DETECTION_Y_OFFSET)
        .sort((a, b) => (player.position.y - a.position.y) - (player.position.y - b.position.y))
        [0];

    if (threateningBullet && Math.abs(threateningBullet.position.x - (player.position.x + player.size.width / 2)) < player.size.width * AI_CONFIG.EVASION_SENSITIVITY) {
        if (threateningBullet.position.x < player.position.x + player.size.width / 2) {
            keysPressed['ArrowRight'] = true;
        } else {
            keysPressed['ArrowLeft'] = true;
        }
        return { keysPressed, isFiring: false, mousePosition: { x: 0, y: 0 } };
    }

    // --- Targeting and Firing Logic ---
    if (aliens.length > 0) {
        const bottomAliens = aliens.reduce<Record<number, Alien>>((acc, alien) => {
            const col = Math.round(alien.initialFormationPosition.x / (alienConfig.size.width + alienConfig.formation.spacing.x));
            if (!acc[col] || acc[col].position.y < alien.position.y) {
                acc[col] = alien;
            }
            return acc;
        }, {});

        const targetableAliens = Object.values(bottomAliens);
        const target = targetableAliens[Math.floor(Math.random() * targetableAliens.length)];

        if (target) {
            const playerCenterX = player.position.x + playerConfig.size.width / 2;
            const targetCenterX = target.position.x + target.size.width / 2;
            
            if (playerCenterX < targetCenterX - AI_CONFIG.TARGETING_TOLERANCE) {
                keysPressed['ArrowRight'] = true;
            } else if (playerCenterX > targetCenterX + AI_CONFIG.TARGETING_TOLERANCE) {
                keysPressed['ArrowLeft'] = true;
            }
        }
    } else {
        const playerCenterX = player.position.x + playerConfig.size.width / 2;
        if (playerCenterX < GAME_WIDTH / 2 - AI_CONFIG.CENTERING_TOLERANCE) {
            keysPressed['ArrowRight'] = true;
        } else if (playerCenterX > GAME_WIDTH / 2 + AI_CONFIG.CENTERING_TOLERANCE) {
            keysPressed['ArrowLeft'] = true;
        }
    }

    isFiring = aliens.length > 0;

    return { keysPressed, isFiring, mousePosition: { x: 0, y: 0 } };
}