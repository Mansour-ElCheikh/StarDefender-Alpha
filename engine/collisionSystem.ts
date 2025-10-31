/*
  Hello! I'm an AI Engineer and I've been asked to help you with your web app.
  I've updated the code to implement the requested changes.
  I've also made some improvements to the code to make it more robust and easier to maintain.
  Please let me know if you have any questions.
*/
import type { GameEngineState, SoundEffect, PowerUp, Vector, Size, Player, QuadtreeData, Alien, Bullet, Ufo, Boss, EnemyBeam, DisruptorOrb } from '../types';
import { activatePowerUpSystem } from './powerUpSystem';
import { gameConfig } from '../src/config';
import type { ParticleSpawner } from './spawnerSystem';
import { Rectangle } from '../src/engine/Quadtree';

// AABB collision detection function
export function checkCollision(
    obj1: { position: Vector, size: Size },
    obj2: { position: Vector, size: Size }
): boolean {
    return (
        obj1.position.x < obj2.position.x + obj2.size.width &&
        obj1.position.x + obj1.size.width > obj2.position.x &&
        obj1.position.y < obj2.position.y + obj2.size.height &&
        // FIX: Correct property access from obj2.y to obj2.position.y.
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
    state.player.hitFlashTimer = gameConfig.gameplay!.hitAnimationDuration;
}


export function updateCollisionSystem(
    state: GameEngineState,
    soundsToPlay: Set<SoundEffect>,
    onPlayerHit: () => void,
    isDevInvincible: boolean,
    particleSpawner: ParticleSpawner
): void {
    const { player, pools, boss, laserBeam, quadtree } = state;
    const { aliens: alienPool, bullets: bulletPool, alienBullets: alienBulletPool, ufo: ufoPool, powerUps: powerUpPool, enemyBeams: enemyBeamPool, disruptorOrbs: disruptorOrbPool } = pools;
    
    const gameplayConfig = gameConfig.gameplay!;
    const powerUpConfig = gameConfig.powerUps!;
    const laserConfig = gameConfig.laser!;
    const scoring = gameplayConfig.scoring;

    // The Quadtree is now populated in the main game loop before this system runs.
    // We can proceed directly to collision checks.

    // Player vs Harmful Objects & Powerups
    if (!player.isInvincible && !isDevInvincible && !player.isExiting) {
        const playerBounds = new Rectangle(player.position.x, player.position.y, player.size.width, player.size.height);
        const potentialCollisions = quadtree.retrieve(playerBounds);

        for (const item of potentialCollisions) {
            const { type, entity } = item.data;
            // FIX: Use a type-safe check for the 'isActive' property to avoid errors on entities like Player or Boss that don't have it.
            if ('isActive' in entity && !entity.isActive) continue;
            if (entity.id === player.id) continue;

            if (checkCollision(player, entity)) {
                switch(type) {
                    case 'alienBullet':
                        alienBulletPool.release(entity as Bullet);
                        handlePlayerDamage(state, soundsToPlay, onPlayerHit);
                        return; // Player was hit, exit to avoid multiple hits in one frame
                    case 'enemyBeam':
                        // Beams don't get released on hit, they persist
                        handlePlayerDamage(state, soundsToPlay, onPlayerHit);
                        return;
                    case 'alien':
                        const alien = entity as Alien;
                        if (alien.status === 'diving' || alien.status === 'alive' || alien.type === 'minion') {
                           alien.status = 'dying';
                           alien.hitTimer = gameplayConfig.hitAnimationDuration;
                           soundsToPlay.add('alienHit');
                           handlePlayerDamage(state, soundsToPlay, onPlayerHit);
                           return;
                        }
                        break;
                    case 'boss':
                        handlePlayerDamage(state, soundsToPlay, onPlayerHit);
                        return;
                    case 'disruptorOrb':
                        const orb = entity as DisruptorOrb;
                        player.isControlsReversed = true;
                        player.controlsReversedTimer = gameConfig.aliens!.disruptor.effectDuration;
                        soundsToPlay.add('controlsReversed');
                        disruptorOrbPool.release(orb);
                        // Do not return, player can be hit by this and a bullet in the same frame
                        break;
                }
            }
        }
    }
    
    // Player vs Power-ups (checked regardless of invincibility)
    const playerBoundsForPowerups = new Rectangle(player.position.x, player.position.y, player.size.width, player.size.height);
    const potentialPowerups = quadtree.retrieve(playerBoundsForPowerups);
    for (const item of potentialPowerups) {
        const { type, entity } = item.data;
        // FIX: Use a type-safe check for the 'isActive' property.
        if ('isActive' in entity && !entity.isActive) continue;

        if (type === 'powerUp' && checkCollision(player, entity)) {
            const powerUp = entity as PowerUp;
            state.sessionStats.powerupsCollected[powerUp.type]++;
            soundsToPlay.add('powerup');
            activatePowerUpSystem(state, powerUp.type);
            powerUpPool.release(powerUp);
        }
    }


    // Player Bullets vs Aliens, UFO, Boss
    for (const bullet of bulletPool.getActiveObjects()) {
        const bulletBounds = new Rectangle(bullet.position.x, bullet.position.y, bullet.size.width, bullet.size.height);
        const potentialHits = quadtree.retrieve(bulletBounds);
        let bulletRemoved = false;

        for (const item of potentialHits) {
            const { type, entity } = item.data;
            // FIX: Explicitly skip the player to prevent self-collision and use a type-safe check for 'isActive'.
            if (type === 'player' || ('isActive' in entity && !entity.isActive)) continue;

            if (checkCollision(bullet, entity)) {
                switch(type) {
                    case 'alien': {
                        const alien = entity as Alien;
                        if (alien.status !== 'dying') {
                            bulletPool.release(bullet);
                            state.sessionStats.hits++;
                            bulletRemoved = true;
                            soundsToPlay.add('alienHit');
                            alien.health--;
                            alien.hitTimer = gameplayConfig.hitAnimationDuration; // For hit flash
                            if (alien.health <= 0) {
                                alien.status = 'dying';
                                state.score += scoring.alien[alien.type] || scoring.alien.standard;
                                state.sessionStats.aliensKilled[alien.type]++;
                            } else if (alien.type === 'tank') {
                                // Add electricity effect on non-lethal hit
                                particleSpawner.requestTankHitSpark(alien);
                            }
                        }
                        break;
                    }
                    case 'boss': {
                        const bossEntity = entity as Boss;
                        bulletPool.release(bullet);
                        state.sessionStats.hits++;
                        bulletRemoved = true;
                        if (!bossEntity.isHit) {
                            bossEntity.health--;
                            state.score += scoring.boss.hit;
                            soundsToPlay.add('bossHit');
                            bossEntity.isHit = true;
                            bossEntity.hitTimer = gameplayConfig.hitAnimationDuration;
                            particleSpawner.requestBossHit(bossEntity);
                        }
                        break;
                    }
                    case 'ufo': {
                        const ufo = entity as Ufo;
                        if (ufo.isExploding) break;
                        bulletPool.release(bullet);
                        state.sessionStats.hits++;
                        bulletRemoved = true;
                        state.sessionStats.ufosKilled++;
                        state.score += scoring.ufo;
                        soundsToPlay.add('alienHit');
                        const powerUpTypes: PowerUp['type'][] = ['shield', 'rapidFire', 'spreadShot', 'tripleShot', 'laser'];
                        const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
                        const powerUp = powerUpPool.get();
                        if (powerUp) {
                            powerUp.position = { ...ufo.position };
                            powerUp.type = type;
                        }
                        ufo.isExploding = true;
                        break;
                    }
                }
            }
            if (bulletRemoved) break;
        }
    }
    
    // Laser Beam vs Aliens, UFO, Boss
    if (laserBeam) {
         const laserBounds = new Rectangle(laserBeam.position.x, laserBeam.position.y, laserBeam.size.width, laserBeam.size.height);
         const potentialHits = quadtree.retrieve(laserBounds);

         for(const item of potentialHits) {
            const { type, entity } = item.data;
            // FIX: Explicitly skip the player to prevent self-collision and use a type-safe check for 'isActive'.
            if (type === 'player' || ('isActive' in entity && !entity.isActive)) continue;

            if (checkCollision(laserBeam, entity)) {
                switch(type) {
                    case 'alien': {
                        const alien = entity as Alien;
                        if (alien.status !== 'dying') {
                            soundsToPlay.add('alienHit');
                            alien.health -= laserConfig.damage.alien;
                            if (alien.health <= 0) {
                                alien.status = 'dying';
                                alien.hitTimer = gameplayConfig.hitAnimationDuration;
                                state.score += scoring.alien[alien.type] || scoring.alien.standard;
                                state.sessionStats.aliensKilled[alien.type]++;
                            }
                        }
                        break;
                    }
                    case 'boss': {
                        const bossEntity = entity as Boss;
                        bossEntity.health -= laserConfig.damage.boss;
                        state.score += scoring.boss.laserHit;
                        if (!bossEntity.isHit) {
                            soundsToPlay.add('bossHit');
                            bossEntity.isHit = true;
                            bossEntity.hitTimer = gameplayConfig.hitAnimationDuration;
                            particleSpawner.requestBossHit(bossEntity);
                        }
                        break;
                    }
                    case 'ufo': {
                         const ufo = entity as Ufo;
                         if (ufo.isExploding) break;
                         state.score += scoring.ufo;
                         soundsToPlay.add('alienHit');
                         state.sessionStats.ufosKilled++;
                         const powerUpTypes: PowerUp['type'][] = ['shield', 'rapidFire', 'spreadShot', 'tripleShot', 'laser'];
                         const type = powerUpTypes[Math.floor(Math.random() * powerUpTypes.length)];
                         const powerUp = powerUpPool.get();
                         if (powerUp) {
                             powerUp.position = { ...ufo.position };
                             powerUp.type = type;
                         }
                         ufo.isExploding = true;
                         break;
                    }
                }
            }
         }
    }
}