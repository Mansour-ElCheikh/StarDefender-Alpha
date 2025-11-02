import type { GameEngineState, Bullet, SoundEffect, DevSettings } from '../types';
import { gameConfig } from '../src/config';

export function updateBulletsSystem(
  state: GameEngineState,
  delta: number,
  deltaMultiplier: number
): void {
  const { pools } = state;
  const { gameWidth, gameHeight } = gameConfig.engine!;
  const {
    bullets: bulletPool,
    alienBullets: alienBulletPool,
    enemyBeams: enemyBeamPool,
    disruptorOrbs: disruptorOrbPool,
  } = pools;

  for (const b of bulletPool.getActiveObjects()) {
    b.position.y += b.velocity.y * deltaMultiplier;
    b.position.x += b.velocity.x * deltaMultiplier;
    if (b.position.y < -b.size.height) {
      if (b.owner === 'player') {
        state.sessionStats.misses++;
      }
      bulletPool.release(b);
    }
  }

  for (const b of alienBulletPool.getActiveObjects()) {
    b.position.y += b.velocity.y * deltaMultiplier;
    b.position.x += b.velocity.x * deltaMultiplier;
    if (b.position.y > gameHeight) {
      alienBulletPool.release(b);
    }
  }

  for (const beam of enemyBeamPool.getActiveObjects()) {
    beam.life -= delta;
    if (beam.life <= 0) {
      enemyBeamPool.release(beam);
    }
  }

  for (const orb of disruptorOrbPool.getActiveObjects()) {
    orb.position.y += orb.velocity.y * deltaMultiplier;
    orb.position.x += orb.velocity.x * deltaMultiplier;
    if (
      orb.position.y > gameHeight ||
      orb.position.y < -orb.size.height ||
      orb.position.x < -orb.size.width ||
      orb.position.x > gameWidth
    ) {
      disruptorOrbPool.release(orb);
    }
  }
}

function createPlayerBullet(
  state: GameEngineState,
  idSuffix: string,
  pos: { x: number; y: number },
  vel: { x: number; y: number }
): void {
  const bullet = state.pools.bullets.get();
  if (!bullet) return;

  const playerBulletConfig = gameConfig.bullets!.player;
  bullet.owner = 'player';
  bullet.position = pos;
  bullet.size = { ...playerBulletConfig.size };
  bullet.velocity = vel;
}

export function handleShootingSystem(
  state: GameEngineState,
  delta: number,
  soundsToPlay: Set<SoundEffect>,
  isFiring: boolean,
  devSettings: DevSettings
): void {
  const playerConfig = gameConfig.player!;
  const bulletConfig = gameConfig.bullets!;
  const playerBulletConfig = bulletConfig.player;

  // Decrement cooldowns
  if (state.playerShotCooldown > 0) state.playerShotCooldown -= delta;
  if (state.alienShotCooldown > 0) state.alienShotCooldown -= delta;

  // Player shooting
  if (
    isFiring &&
    state.player.powerUps.laserTimer <= 0 &&
    state.playerShotCooldown <= 0 &&
    (state.status === 'playing' || state.status === 'bossBattle')
  ) {
    const playerFireRate =
      state.player.powerUps.rapidFireTimer > 0
        ? playerBulletConfig.rapidFireRate
        : playerBulletConfig.fireRate;
    state.playerShotCooldown = playerFireRate;
    soundsToPlay.add('shoot');

    const bulletY = state.player.position.y;
    const centerX =
      state.player.position.x + playerConfig.size.width / 2 - playerBulletConfig.size.width / 2;
    const now = Date.now();
    let bulletsFiredThisTurn = 0;

    if (state.player.powerUps.tripleShotTimer > 0) {
      createPlayerBullet(
        state,
        `L`,
        { x: centerX - playerBulletConfig.tripleShotOffset, y: bulletY },
        { x: 0, y: -playerBulletConfig.speed }
      );
      createPlayerBullet(
        state,
        `C`,
        { x: centerX, y: bulletY },
        { x: 0, y: -playerBulletConfig.speed }
      );
      createPlayerBullet(
        state,
        `R`,
        { x: centerX + playerBulletConfig.tripleShotOffset, y: bulletY },
        { x: 0, y: -playerBulletConfig.speed }
      );
      bulletsFiredThisTurn = 3;
    } else if (state.player.powerUps.spreadShotTimer > 0) {
      createPlayerBullet(
        state,
        `C`,
        { x: centerX, y: bulletY },
        { x: 0, y: -playerBulletConfig.speed }
      );
      createPlayerBullet(
        state,
        `L`,
        { x: centerX, y: bulletY },
        { x: -playerBulletConfig.spreadShotVelocityX, y: -playerBulletConfig.speed }
      );
      createPlayerBullet(
        state,
        `R`,
        { x: centerX, y: bulletY },
        { x: playerBulletConfig.spreadShotVelocityX, y: -playerBulletConfig.speed }
      );
      bulletsFiredThisTurn = 3;
    } else {
      createPlayerBullet(
        state,
        ``,
        { x: centerX, y: bulletY },
        { x: 0, y: -playerBulletConfig.speed }
      );
      bulletsFiredThisTurn = 1;
    }
    state.sessionStats.shotsFired += bulletsFiredThisTurn;
  }

  // Alien shooting (only on normal levels)
  if (
    !devSettings.isAlienShootingPaused &&
    state.status === 'playing' &&
    state.alienShotCooldown <= 0
  ) {
    const alienFireRate = devSettings.alienFireRate;
    state.alienShotCooldown = alienFireRate;

    const ableToShoot = state.pools.aliens.getActiveObjects().filter((a) => a.status === 'alive');
    if (ableToShoot.length > 0) {
      const shooter = ableToShoot[Math.floor(Math.random() * ableToShoot.length)];
      const alienBullet = state.pools.alienBullets.get();
      if (alienBullet) {
        alienBullet.owner = 'alien';
        alienBullet.position = {
          x: shooter.position.x + shooter.size.width / 2 - bulletConfig.player.size.width / 2,
          y: shooter.position.y + shooter.size.height,
        };
        alienBullet.size = { ...bulletConfig.player.size };
        alienBullet.velocity = {
          x: 0,
          y: bulletConfig.player.speed * bulletConfig.alien.speedMultiplier,
        };
      }
    }
  }
}
