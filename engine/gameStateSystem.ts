import type { GameEngineState, Difficulty, DevSettings, LevelDesign } from '../types';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';
import { setupLevelSystem } from './alienSystem';
import { setupBossSystem } from './bossSystem';
import { gameConfig, getLevelDesign } from '../src/config';

export function initializeGameState(difficulty: Difficulty, startLevel: number): GameEngineState {
    const level = startLevel;
    const levelDesign = getLevelDesign(level);
    
    const isBoss = levelDesign.type === 'boss';
    const isChallenge = levelDesign.type === 'challenge';

    const boss = isBoss ? setupBossSystem(level) : null;
    const playerConfig = gameConfig.player!;
    const gameplayConfig = gameConfig.gameplay!;
    
    return {
        player: {
            id: 'player1',
            position: { x: GAME_WIDTH / 2 - playerConfig.size.width / 2, y: GAME_HEIGHT - playerConfig.size.height - playerConfig.startYPadding },
            size: { ...playerConfig.size },
            velocity: { x: 0, y: 0 },
            lives: playerConfig.lives,
            isInvincible: false,
            invincibilityTimer: 0,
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
            isReturningToStart: false,
        },
        aliens: isBoss ? [] : setupLevelSystem(levelDesign.pattern, difficulty),
        bullets: [],
        alienBullets: [],
        ufo: null,
        powerUps: [],
        particles: [],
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
        keyboardInputDetected: false,
        rareDropOccurredInLevel: false,
        // FIX: Initialize the 'finalRushTriggeredInLevel' property as required by the GameEngineState type.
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

// Moved from useGameStateManager.ts
export function resetLevel(state: GameEngineState, devSettings: DevSettings): void {
    const gameplayConfig = gameConfig.gameplay!;
    const powerUpConfig = gameConfig.powerUps!;
    
    state.level++;
    state.status = 'getReady';
    state.getReadyTimer = gameplayConfig.getReadyDuration;
    state.rareDropOccurredInLevel = false;
    // FIX: Reset finalRushTriggeredInLevel at the start of each level.
    state.finalRushTriggeredInLevel = false;
    
    state.bullets = [];
    state.alienBullets = [];
    state.powerUps = [];
    state.particles = [];
    state.ufo = null;
    state.laserBeam = null;
    
    state.player.isReturningToStart = true;
    
    const powerUps = state.player.powerUps;
    const standardBonus = powerUpConfig.bonusDuration;
    const laserBonus = powerUpConfig.laserBonusDuration;

    // --- Power-up Carry-over Logic ---
    // If a power-up is active, its new timer is capped at the bonus duration.
    // The 'max' value is also reset to this new time, so the HUD bar is always full for the carried-over amount.
    if (powerUps.rapidFireTimer > 0) {
        const newTime = Math.min(powerUps.rapidFireTimer, standardBonus);
        powerUps.rapidFireTimer = newTime;
        powerUps.rapidFireMax = newTime;
    }
    if (powerUps.spreadShotTimer > 0) {
        const newTime = Math.min(powerUps.spreadShotTimer, standardBonus);
        powerUps.spreadShotTimer = newTime;
        powerUps.spreadShotMax = newTime;
    }
    if (powerUps.tripleShotTimer > 0) {
        const newTime = Math.min(powerUps.tripleShotTimer, standardBonus);
        powerUps.tripleShotTimer = newTime;
        powerUps.tripleShotMax = newTime;
    }
    if (powerUps.laserTimer > 0) {
        const newTime = Math.min(powerUps.laserTimer, laserBonus);
        powerUps.laserTimer = newTime;
        powerUps.laserMax = newTime;
    }
    
    const levelDesign = getLevelDesign(state.level);
    
    // Determine level type, allowing dev settings to override
    let levelType: LevelDesign['type'] = levelDesign.type;
    if (devSettings.forceNextLevel !== 'none') {
        levelType = devSettings.forceNextLevel;
    }

    const isBoss = levelType === 'boss';
    const isChallenge = levelType === 'challenge';
    
    state.isChallengeLevel = isChallenge;

    if (isBoss) {
        state.boss = setupBossSystem(state.level);
        state.aliens = [];
    } else {
        state.boss = null;
        state.aliens = setupLevelSystem(levelDesign.pattern, state.difficulty);
    }
    
    state.formation.x = 0;
    state.formation.y = 0;
    state.formation.dx = gameConfig.aliens!.difficultySettings[state.difficulty].formationSpeed;
}