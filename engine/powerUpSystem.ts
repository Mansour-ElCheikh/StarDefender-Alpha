import type { PowerUp, Player, GameEngineState } from '../types';
import { gameConfig } from '../src/config';

export function updatePowerUpsSystem(state: GameEngineState, delta: number, deltaMultiplier: number): void {
    const { pools, player, status } = state;
    const powerUpPool = pools.powerUps;
    const powerUpConfig = gameConfig.powerUps!;
    const gameHeight = gameConfig.engine!.gameHeight;

    for (const p of powerUpPool.getActiveObjects()) {
        p.position.y += powerUpConfig.descentSpeed * deltaMultiplier;
        if (p.position.y > gameHeight) {
            powerUpPool.release(p);
        }
    }

    // Pause timers during the get ready screen
    if (status === 'getReady') {
        return;
    }

    const playerPowerUps = player.powerUps;
    if (playerPowerUps.rapidFireTimer > 0) playerPowerUps.rapidFireTimer -= delta;
    if (playerPowerUps.spreadShotTimer > 0) playerPowerUps.spreadShotTimer -= delta;
    if (playerPowerUps.tripleShotTimer > 0) playerPowerUps.tripleShotTimer -= delta;
    if (playerPowerUps.laserTimer > 0) playerPowerUps.laserTimer -= delta;
}

export function activatePowerUpSystem(state: GameEngineState, type: PowerUp['type']): void {
    const playerPowerUps = state.player.powerUps;
    const playerConfig = gameConfig.player!;
    const powerUpConfig = gameConfig.powerUps!;

    switch (type) {
        case 'shield': 
            if (playerPowerUps.shield < playerConfig.maxShields) {
                playerPowerUps.shield++;
            }
            break;
        case 'rapidFire': 
            playerPowerUps.rapidFireTimer = powerUpConfig.duration; 
            playerPowerUps.rapidFireMax = powerUpConfig.duration;
            break;
        case 'spreadShot': 
            playerPowerUps.spreadShotTimer = powerUpConfig.duration; 
            playerPowerUps.spreadShotMax = powerUpConfig.duration;
            playerPowerUps.tripleShotTimer = 0;
            playerPowerUps.laserTimer = 0;
            break;
        case 'tripleShot': 
            playerPowerUps.tripleShotTimer = powerUpConfig.duration; 
            playerPowerUps.tripleShotMax = powerUpConfig.duration;
            playerPowerUps.spreadShotTimer = 0;
            playerPowerUps.laserTimer = 0;
            break;
        case 'laser': 
            playerPowerUps.laserTimer = powerUpConfig.duration; 
            playerPowerUps.laserMax = powerUpConfig.duration;
            playerPowerUps.spreadShotTimer = 0;
            playerPowerUps.tripleShotTimer = 0;
            break;
        case 'specialCrate': {
            const combos: [PowerUp['type'], PowerUp['type']][] = [
                ['shield', 'rapidFire'],
                ['shield', 'tripleShot'],
                ['shield', 'spreadShot'],
                ['rapidFire', 'tripleShot'],
                ['rapidFire', 'spreadShot'],
            ];
            const chosenCombo = combos[Math.floor(Math.random() * combos.length)];
            
            // Activate both power-ups from the chosen combo
            activatePowerUpSystem(state, chosenCombo[0]);
            activatePowerUpSystem(state, chosenCombo[1]);
            break;
        }
    }
}