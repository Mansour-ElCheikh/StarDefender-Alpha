import type { GameEngineState, Difficulty, DevSettings, LevelDesign, Alien, Bullet, Particle, PowerUp, Ufo, AlienManifestItem, QuadtreeData, EnemyBeam, DisruptorOrb } from '../types';
import { getLevelDesign } from '../src/config';
import { setupBossSystem } from './bossSystem';
import { gameConfig } from '../src/config';
import { ObjectPool } from '../src/engine/objectPool';
import { Quadtree, Rectangle } from '../src/engine/Quadtree';

// --- Object Factories for Pooling ---
const createAlien = (): Alien => ({
    id: `alien_${Math.random()}`, isActive: false, position: { x: 0, y: 0 }, size: { ...gameConfig.aliens!.size },
    velocity: { x: 0, y: 0 }, type: 'standard', health: 1, status: 'alive',
    initialFormationPosition: { x: 0, y: 0 }, isReturning: false,
});
const createPlayerBullet = (): Bullet => ({
    id: `p_bullet_${Math.random()}`, isActive: false, owner: 'player', position: { x: -100, y: -100 },
    size: { ...gameConfig.bullets!.player.size }, velocity: { x: 0, y: 0 },
});
const createAlienBullet = (): Bullet => ({
    id: `a_bullet_${Math.random()}`, isActive: false, owner: 'alien', position: { x: -100, y: -100 },
    size: { ...gameConfig.bullets!.player.size }, velocity: { x: 0, y: 0 },
});
const createParticle = (): Particle => ({
    id: `particle_${Math.random()}`, isActive: false, position: { x: 0, y: 0 }, size: { width: 0, height: 0 },
    velocity: { x: 0, y: 0 }, life: 0, maxLife: 0, color: '#fff',
});
const createPowerUp = (): PowerUp => ({
    id: `powerup_${Math.random()}`, isActive: false, type: 'shield', position: { x: 0, y: 0 },
    size: { width: gameConfig.powerUps!.size, height: gameConfig.powerUps!.size },
});
const createUfo = (): Ufo => ({
    id: 'ufo', isActive: false, position: { x: 0, y: 0 }, size: { ...gameConfig.ufo!.size }, velocity: { x: 0, y: 0 }, isExploding: false, initialY: 0, oscillationAngle: 0
});
const createAlienManifestItem = (): AlienManifestItem => ({
    isActive: false, type: 'standard', initialFormationPosition: { x: 0, y: 0 },
});
const createEnemyBeam = (): EnemyBeam => ({
    id: `e_beam_${Math.random()}`, isActive: false, position: { x: -100, y: -100 },
    size: { width: 0, height: 0 }, life: 0, maxLife: 0,
});
const createDisruptorOrb = (): DisruptorOrb => ({
    id: `d_orb_${Math.random()}`, isActive: false, position: { x: -100, y: -100 },
    size: { width: gameConfig.aliens!.disruptor.orbSize, height: gameConfig.aliens!.disruptor.orbSize }, 
    velocity: { x: 0, y: 0 },
});


export function initializeGameState(difficulty: Difficulty, startLevel: number): GameEngineState {
    const level = startLevel;
    const levelDesign = getLevelDesign(level);
    
    const isBoss = levelDesign.type === 'boss';
    const isChallenge = levelDesign.type === 'challenge';

    const boss = isBoss ? setupBossSystem(level) : null;
    const playerConfig = gameConfig.player!;
    const gameplayConfig = gameConfig.gameplay!;
    const engineConfig = gameConfig.engine!;
    const poolSizes = gameConfig.objectPooling!.initialSizes;
    
    const initialManifestGenerator = isBoss ? {
        pattern: levelDesign.pattern,
        difficulty: difficulty,
        currentRow: 0,
        isComplete: true,
    } : {
        pattern: levelDesign.pattern,
        difficulty: difficulty,
        currentRow: 0,
        isComplete: false,
    };
    
    return {
        player: {
            id: 'player1',
            position: { x: engineConfig.gameWidth / 2 - playerConfig.size.width / 2, y: engineConfig.gameHeight },
            size: { ...playerConfig.size },
            velocity: { x: 0, y: 0 },
            lives: playerConfig.lives,
            isInvincible: false,
            invincibilityTimer: 0,
            hitFlashTimer: 0,
            powerUps: {
                shield: 0,
                rapidFireTimer: 0,
                spreadShotTimer: 0,
                tripleShotTimer: 0,
                laserTimer: 0,
                rapidFireMax: 0,
                spreadShotMax: 0,
                tripleShotMax: 0,
                laserMax: 0,
            },
            isEntering: true,
            isExiting: false,
            isDodging: false,
            isControlsReversed: false,
            controlsReversedTimer: 0,
        },
        pools: {
            aliens: new ObjectPool(createAlien, poolSizes.aliens, 'aliens'),
            bullets: new ObjectPool(createPlayerBullet, poolSizes.playerBullets, 'playerBullets'),
            alienBullets: new ObjectPool(createAlienBullet, poolSizes.alienBullets, 'alienBullets'),
            particles: new ObjectPool(createParticle, poolSizes.particles, 'particles'),
            powerUps: new ObjectPool(createPowerUp, poolSizes.powerUps, 'powerUps'),
            ufo: new ObjectPool(createUfo, poolSizes.ufo, 'ufo'),
            alienManifestItems: new ObjectPool(createAlienManifestItem, poolSizes.alienManifestItems, 'alienManifestItems'),
            enemyBeams: new ObjectPool(createEnemyBeam, poolSizes.enemyBeams, 'enemyBeams'),
            disruptorOrbs: new ObjectPool(createDisruptorOrb, poolSizes.disruptorOrbs, 'disruptorOrbs'),
        },
        quadtree: new Quadtree<QuadtreeData>(
            new Rectangle(0, 0, engineConfig.gameWidth, engineConfig.gameHeight),
            gameConfig.objectPooling!.quadtree.maxObjects,
            gameConfig.objectPooling!.quadtree.maxLevels,
        ),
        alienManifest: [],
        manifestGenerator: initialManifestGenerator,
        boss,
        laserBeam: null,
        score: 0,
        level: level,
        status: 'getReady',
        difficulty: difficulty,
        isChallengeLevel: isChallenge,
        playerShotCooldown: 0,
        alienShotCooldown: 0,
        formation: {
            x: 0,
            y: 0,
            dx: gameConfig.aliens!.difficultySettings[difficulty].formationSpeed,
        },
        getReadyTimer: gameplayConfig.getReadyDuration,
        levelCompleteTimer: 0,
        transitionStep: 0,
        rareDropOccurredInLevel: false,
        finalRushTriggeredInLevel: false,
        sessionStats: {
            survivalTime: 0,
            shotsFired: 0,
            hits: 0,
            misses: 0,
            aliensKilled: {
                standard: 0,
                swooper: 0,
                minion: 0,
                beamer: 0,
                tank: 0,
                disruptor: 0,
            },
            ufosKilled: 0,
            powerupsCollected: {
                shield: 0,
                rapidFire: 0,
                spreadShot: 0,
                tripleShot: 0,
                laser: 0,
                specialCrate: 0,
            },
            hitsTaken: 0,
            finalLevel: startLevel,
            finalScore: 0,
        },
    };
}