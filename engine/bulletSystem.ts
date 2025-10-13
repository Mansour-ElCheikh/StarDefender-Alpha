import type { GameEngineState, Bullet, SoundEffect, DevSettings } from '../types';
import { GAME_HEIGHT } from '../constants';
import { gameConfig } from '../src/config';

export function updateBulletsSystem(state: GameEngineState, deltaMultiplier: number): void {
    const { bullets, alienBullets } = state;
    const playerBulletConfig = gameConfig.bullets!.player;

    for (let i = bullets.length - 1; i >= 0; i--) {
        const b = bullets[i];
        b.position.y += b.velocity.y * deltaMultiplier;
        b.position.x += b.velocity.x * deltaMultiplier;
        if (b.position.y < -b.size.height) {
            if (b.owner === 'player') {
                state.sessionStats.misses++;
            }
            bullets.splice(i, 1);
        }
    }
    
    for (let i = alienBullets.length - 1; i >= 0; i--) {
        const b = alienBullets[i];
        b.position.y += b.velocity.y * deltaMultiplier;
        b.position.x += b.velocity.x * deltaMultiplier;
        if (b.position.y > GAME_HEIGHT) {
            alienBullets.splice(i, 1);
        }
    }
}

export function handleShootingSystem(
    state: GameEngineState,
    delta: number,
    soundsToPlay: Set<SoundEffect>,
    isFiring: boolean,
    devSettings: DevSettings,
): void {
    const playerConfig = gameConfig.player!;
    const bulletConfig = gameConfig.bullets!;
    const playerBulletConfig = bulletConfig.player;

    // Decrement cooldowns
    if (state.playerShotCooldown > 0) state.playerShotCooldown -= delta;
    if (state.alienShotCooldown > 0) state.alienShotCooldown -= delta;
    
    // Player shooting
    if (isFiring && state.player.powerUps.laserTimer <= 0 && state.playerShotCooldown <= 0) {
      const playerFireRate = state.player.powerUps.rapidFireTimer > 0 ? playerBulletConfig.rapidFireRate : playerBulletConfig.fireRate;
      state.playerShotCooldown = playerFireRate;
      soundsToPlay.add('shoot');
      
      const bulletY = state.player.position.y;
      const centerX = state.player.position.x + playerConfig.size.width / 2 - playerBulletConfig.size.width / 2;
      const now = Date.now(); // For unique IDs only
      let bulletsFiredThisTurn = 0;

      const createBullet = (id: string, pos: {x:number, y:number}, vel: {x:number, y:number}): Bullet => ({
          id, owner: 'player', position: pos, size: { ...playerBulletConfig.size }, velocity: vel
      });

      if (state.player.powerUps.tripleShotTimer > 0) {
          state.bullets.push(createBullet(`bullet_${now}_L`, { x: centerX - playerBulletConfig.tripleShotOffset, y: bulletY }, { x: 0, y: -playerBulletConfig.speed }));
          state.bullets.push(createBullet(`bullet_${now}_C`, { x: centerX, y: bulletY }, { x: 0, y: -playerBulletConfig.speed }));
          state.bullets.push(createBullet(`bullet_${now}_R`, { x: centerX + playerBulletConfig.tripleShotOffset, y: bulletY }, { x: 0, y: -playerBulletConfig.speed }));
          bulletsFiredThisTurn = 3;
      } else if (state.player.powerUps.spreadShotTimer > 0) {
          state.bullets.push(createBullet(`bullet_${now}_C`, { x: centerX, y: bulletY }, { x: 0, y: -playerBulletConfig.speed }));
          state.bullets.push(createBullet(`bullet_${now}_L`, { x: centerX, y: bulletY }, { x: -playerBulletConfig.spreadShotVelocityX, y: -playerBulletConfig.speed }));
          state.bullets.push(createBullet(`bullet_${now}_R`, { x: centerX, y: bulletY }, { x: playerBulletConfig.spreadShotVelocityX, y: -playerBulletConfig.speed }));
          bulletsFiredThisTurn = 3;
      } else {
          state.bullets.push(createBullet(`bullet_${now}`, { x: centerX, y: bulletY }, { x: 0, y: -playerBulletConfig.speed }));
          bulletsFiredThisTurn = 1;
      }
      state.sessionStats.shotsFired += bulletsFiredThisTurn;
    }

    // Alien shooting (only on normal levels)
    if (!devSettings.isAlienShootingPaused && state.status === 'playing' && state.alienShotCooldown <= 0) {
      const alienFireRate = devSettings.alienFireRate;
      state.alienShotCooldown = alienFireRate;
      
      const ableToShoot = state.aliens.filter(a => a.status === 'alive');
      if (ableToShoot.length > 0) {
          const shooter = ableToShoot[Math.floor(Math.random() * ableToShoot.length)];
          state.alienBullets.push({
              id: `abullet_${shooter.id}_${Date.now()}`, owner: 'alien',
              position: { x: shooter.position.x + shooter.size.width / 2 - bulletConfig.player.size.width / 2, y: shooter.position.y + shooter.size.height },
              size: { ...bulletConfig.player.size },
              velocity: { x: 0, y: bulletConfig.player.speed * bulletConfig.alien.speedMultiplier },
          });
      }
    }
}
