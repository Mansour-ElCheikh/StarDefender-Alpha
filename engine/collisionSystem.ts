import type { GameEngineState, SoundEffect, PowerUp, Vector, Size, Player } from '../types';
import { activatePowerUpSystem } from './powerUpSystem';
import { gameConfig } from '../src/config';

// AABB collision detection function
function checkCollision(
    obj1: { position: Vector, size: Size },
    obj2: { position: Vector, size: Size }
): boolean {
    return (
        obj1.position.x < obj2.position.x + obj2.size.width &&
        obj1.position.x + obj1.size.width > obj2.position.x &&
        obj1.position.y < obj2.position.y + obj2.size.height &&
        obj1.position.y + obj1.size.height > obj2.position.y
    );
}

// Centralized function to handle player damage and grant invincibility.
function handlePlayerDamage(
    state: GameEngineState,
    soundsToPlay: Set<SoundEffect>,
    onPlayerHit: () => void
): void {
    state.sessionStats.hitsTaken++;
    if (state.player.powerUps.shield > 0) {
        state.player.powerUps.shield--;
        soundsToPlay.add('shieldDown');
    } else {
        state.player.lives--;
        onPlayerHit();
        soundsToPlay.add('playerHit');
    }
    state.player.invincibilityTimer = gameConfig.player!.invincibilityDuration;
    state.player.isInvincible = true;
}


export function updateCollisionSystem(
    state: GameEngineState,
    soundsToPlay: Set<SoundEffect>,
    onPlayerHit: () => void,
    isDevInvincible: boolean
): void {
    const { player, aliens, bullets, alienBullets, ufo, powerUps, boss, laserBeam } = state;
    const gameplayConfig = gameConfig.gameplay!;
    const powerUpConfig = gameConfig.powerUps!;
    const laserConfig = gameConfig.laser!;
    const scoring = gameplayConfig.scoring;

    if (!player.isInvincible && !isDevInvincible) {
        // Player vs Alien bullets
        for (let i = alienBullets.length - 1; i >= 0; i--) {
            if (checkCollision(player, alienBullets[i])) {
                alienBullets.splice(i, 1);
                handlePlayerDamage(state, soundsToPlay, onPlayerHit);
                return;
            }
        }

        // Player vs Diving aliens
        for (let i = aliens.length - 1; i >= 0; i--) {
            const alien = aliens[i];
            if ((alien.status === 'diving' || alien.type === 'minion') && checkCollision(player, alien)) {
                alien.status = 'dying';
                alien.hitTimer = gameplayConfig.hitAnimationDuration;
                soundsToPlay.add('alienHit');
                handlePlayerDamage(state, soundsToPlay, onPlayerHit);
                return;
            }
        }

        // Player vs Swarm aliens (direct collision)
        for (const alien of aliens) {
            if (alien.status === 'alive' && checkCollision(player, alien)) {
                alien.status = 'dying';
                alien.hitTimer = gameplayConfig.hitAnimationDuration;
                soundsToPlay.add('alienHit');
                handlePlayerDamage(state, soundsToPlay, onPlayerHit);
                return;
            }
        }
        
        // Player vs Boss
        if (boss && boss.phase !== 'entering' && boss.defeatedPhase === 'waiting' && checkCollision(player, boss)) {
            handlePlayerDamage(state, soundsToPlay, onPlayerHit);
            return;
        }
    }

    // 1. Player bullets vs Aliens
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        let bulletRemoved = false;
        for (let j = aliens.length - 1; j >= 0; j--) {
            const alien = aliens[j];
            if (alien.status !== 'dying' && checkCollision(bullet, alien)) {
                bullets.splice(i, 1);
                state.sessionStats.hits++;
                bulletRemoved = true;
                soundsToPlay.add('alienHit');
                alien.health--;
                if (alien.health <= 0) {
                    alien.status = 'dying';
                    alien.hitTimer = gameplayConfig.hitAnimationDuration;
                    state.score += alien.type === 'swooper' ? scoring.alien.swooper : (alien.type === 'minion' ? scoring.alien.minion : scoring.alien.standard);
                    state.sessionStats.aliensKilled[alien.type]++;

                    // New Rare Drop Logic: 2% chance for a special crate, max one per level.
                    if (!state.rareDropOccurredInLevel && Math.random() < powerUpConfig.rareDropChanceAlien) {
                        state.rareDropOccurredInLevel = true;
                        state.powerUps.push({
                            id: `powerup_special_${Date.now()}`,
                            position: { ...alien.position },
                            type: 'specialCrate',
                            size: { width: powerUpConfig.size, height: powerUpConfig.size },
                        });
                    }
                }
                break;
            }
        }
        if(bulletRemoved) continue;

        // Player bullets vs Boss
        if (boss && boss.phase !== 'entering' && boss.defeatedPhase === 'waiting' && checkCollision(bullet, boss)) {
             bullets.splice(i, 1);
             state.sessionStats.hits++;
             if (!boss.isHit) {
                 boss.health--;
                 state.score += scoring.boss.hit;
                 soundsToPlay.add('bossHit');
                 boss.isHit = true;
                 boss.hitTimer = gameplayConfig.hitAnimationDuration;
             }
             continue;
        }

        // Player bullets vs UFO
        if (ufo && checkCollision(bullet, ufo)) {
             bullets.splice(i, 1);
             state.sessionStats.hits++;
             state.sessionStats.ufosKilled++;
             state.score += scoring.ufo;
             soundsToPlay.add('alienHit');
             const powerUpTypes: PowerUp['type'][] = ['shield', 'rapidFire', 'spreadShot', 'tripleShot', 'laser'];
             const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
             state.powerUps.push({
                 id: `powerup_ufo_${Date.now()}`,
                 position: { ...ufo.position },
                 type: type,
                 size: { width: powerUpConfig.size, height: powerUpConfig.size },
             });
             state.ufo = null;
             continue;
        }
    }
    
    // Player vs Power-ups
    for (let i = powerUps.length - 1; i >= 0; i--) {
        if (checkCollision(player, powerUps[i])) {
            const powerUp = powerUps.splice(i, 1)[0];
            state.sessionStats.powerupsCollected[powerUp.type]++;
            soundsToPlay.add('powerup');
            activatePowerUpSystem(state, powerUp.type);
        }
    }
    
    if (laserBeam) {
         soundsToPlay.add('laser');
         // Laser vs Aliens
         for (let j = aliens.length - 1; j >= 0; j--) {
            const alien = aliens[j];
            if (alien.status !== 'dying' && checkCollision(laserBeam, alien)) {
                soundsToPlay.add('alienHit');
                alien.health -= laserConfig.damage.alien;
                if (alien.health <= 0) {
                    alien.status = 'dying';
                    alien.hitTimer = gameplayConfig.hitAnimationDuration;
                    state.score += alien.type === 'swooper' ? scoring.alien.swooper : scoring.alien.standard;
                    state.sessionStats.aliensKilled[alien.type]++;
                }
            }
        }
        
        // Laser vs Boss
        if (boss && boss.phase !== 'entering' && boss.defeatedPhase === 'waiting' && checkCollision(laserBeam, boss)) {
             if (!boss.isHit) {
                boss.health -= laserConfig.damage.boss;
                state.score += scoring.boss.laserHit;
                soundsToPlay.add('bossHit');
                boss.isHit = true;
                boss.hitTimer = gameplayConfig.hitAnimationDuration;
            }
        }

        // Fix: Add collision detection for the laser beam against the UFO.
        if (ufo && checkCollision(laserBeam, ufo)) {
             state.score += scoring.ufo;
             soundsToPlay.add('alienHit'); // Re-use alien hit sound
             state.sessionStats.ufosKilled++;
             const powerUpTypes: PowerUp['type'][] = ['shield', 'rapidFire', 'spreadShot', 'tripleShot', 'laser'];
             const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
             state.powerUps.push({
                 id: `powerup_ufo_${Date.now()}`,
                 position: { ...ufo.position },
                 type: type,
                 size: { width: powerUpConfig.size, height: powerUpConfig.size },
             });
             state.ufo = null;
        }
    }
}