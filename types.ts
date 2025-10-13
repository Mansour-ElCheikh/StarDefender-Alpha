import type { ReactNode } from "react";

export interface Vector {
    x: number;
    y: number;
}

export interface Size {
    width: number;
    height: number;
}

export type Difficulty = 'easy' | 'medium' | 'hard';

export type GameState = 'loading' | 'intro' | 'playing' | 'gameOver';

export interface HighScore {
    name: string;
    score: number;
    date: string;
    difficulty: Difficulty;
}

export interface PowerUpState {
    shield: number;
    rapidFireTimer: number;
    spreadShotTimer: number;
    tripleShotTimer: number;
    laserTimer: number;
    rapidFireMax: number;
    spreadShotMax: number;
    tripleShotMax: number;
    laserMax: number;
}

export interface Player {
    id: string;
    position: Vector;
    size: Size;
    velocity: Vector;
    lives: number;
    isInvincible: boolean;
    invincibilityTimer: number;
    powerUps: PowerUpState;
    isReturningToStart?: boolean;
}

export type AlienType = 'standard' | 'swooper' | 'minion';
export type AlienStatus = 'alive' | 'diving' | 'dying';

export interface Alien {
    id: string;
    position: Vector;
    size: Size;
    velocity: Vector;
    type: AlienType;
    health: number;
    status: AlienStatus;
    initialFormationPosition: Vector;
    isReturning: boolean;
    diveParams?: {
        type: 'arcade' | 'targeted';
        amplitude?: number;
        frequency?: number;
        startY?: number;
        delay?: number;
        targetReached?: boolean;
    };
    hitTimer?: number;
}

export interface Bullet {
    id: string;
    owner: 'player' | 'alien' | 'boss';
    position: Vector;
    size: Size;
    velocity: Vector;
}

export interface Ufo {
    id: string;
    position: Vector;
    size: Size;
    velocity: Vector;
}

export type PowerUpType = 'shield' | 'rapidFire' | 'spreadShot' | 'tripleShot' | 'laser' | 'specialCrate';

export interface PowerUp {
    id: string;
    position: Vector;
    type: PowerUpType;
    size: Size;
}

export interface Particle {
    id: string;
    position: Vector;
    size: Size;
    velocity: Vector;
    life: number;
    maxLife: number;
    color: string;
}

export interface Boss {
    id:string;
    position: Vector;
    size: Size;
    velocity: Vector;
    health: number;
    maxHealth: number;
    phase: 'entering' | 'phase1' | 'phase2' | 'phase3' | 'dashing' | 'returning';
    actionTimer: number;
    isHit: boolean;
    hitTimer: number;
    defeatedPhase: 'waiting' | 'dying' | 'finished';
    defeatedTimer: number;
    finalExplosionTriggered?: boolean;
    isChargingDash: boolean;
    isDashing: boolean;
    dashChargeTimer: number;
    dashDurationTimer: number;
    dashCooldownTimer: number;
    sweepAngle: number;
    sweepDirection: number;
    sweepProjectileCount: number;
    predictiveVolley?: { shotsFired: number; targetPos: Vector; cooldown: number };
    targetedVolley?: { shotsFired: number; targetPos: Vector; cooldown: number };
}

export interface LaserBeam {
    id:string;
    position: Vector;
    size: Size;
    velocity: Vector;
}

export type SoundEffect =
    | 'start'
    | 'gameOver'
    | 'select'
    | 'shoot'
    | 'playerHit'
    | 'alienHit'
    | 'bossHit'
    | 'powerup'
    | 'shieldDown'
    | 'laser'
    | 'ufo'
    | 'bgm';

export interface InputState {
    keysPressed: Record<string, boolean>;
    mousePosition: Vector;
    isFiring: boolean;
    isTouchActive?: boolean;
}

export interface GameSessionStats {
    survivalTime: number; // in ms
    shotsFired: number;
    hits: number;
    misses: number;
    aliensKilled: {
        standard: number;
        swooper: number;
        minion: number;
    };
    ufosKilled: number;
    powerupsCollected: Record<PowerUpType, number>;
    hitsTaken: number;
    finalLevel: number;
    finalScore: number;
}

export interface GameEngineState {
    player: Player;
    aliens: Alien[];
    bullets: Bullet[];
    alienBullets: Bullet[];
    ufo: Ufo | null;
    powerUps: PowerUp[];
    particles: Particle[];
    boss: Boss | null;
    laserBeam: LaserBeam | null;
    score: number;
    level: number;
    status: 'getReady' | 'playing' | 'bossBattle' | 'levelComplete' | 'gameOver';
    difficulty: Difficulty;
    isChallengeLevel: boolean;
    playerShotCooldown: number;
    alienShotCooldown: number;
    formation: {
        x: number;
        y: number;
        dx: number;
    };
    getReadyTimer: number;
    levelCompleteTimer: number;
    keyboardInputDetected: boolean;
    rareDropOccurredInLevel: boolean;
    sessionStats: GameSessionStats;
    finalRushTriggeredInLevel: boolean;
}

// --- Dev Mode Types ---
export interface DevSettings {
    isInvincible: boolean;
    forceNextLevel: 'none' | 'challenge' | 'boss';
    // New Pause Toggles
    isSwarmPaused: boolean;
    isAlienShootingPaused: boolean;
    // New Calibration Settings
    alienFormationSpeed: number;
    alienDiveChance: number;

    alienFireRate: number;
    
    maxSimultaneousDiversNormal: number;
    maxSimultaneousDiversChallenge: number;

    diveSpeedTargetedEasy: number;
    diveSpeedTargetedMedium: number;
    diveSpeedTargetedHard: number;

    diveSpeedArcadeEasy: number;
    diveSpeedArcadeMedium: number;
    diveSpeedArcadeHard: number;

    diveSpeedMaxBonus: number;
    
    arcadeDiveAmplitude: number;
    arcadeDiveFrequency: number;
}

export interface LevelDesign {
    level: number;
    type: 'swarm' | 'challenge' | 'boss';
    pattern: string;
    overrides?: Partial<DevSettings>;
}

export type DevCommandType = 'spawnUfo' | 'spawnPowerUp' | 'addLife' | 'removeLife';

export interface DevCommand {
    type: DevCommandType;
    payload?: any;
}

export interface PerfData {
    timestamp: number;
    frameTime: number; // delta
    logicTime: number; // time taken by game logic
}

export interface CalibrationChangeEvent {
    timestamp: number; // ms into the session
    settingKey: keyof DevSettings;
    oldValue: number | string | boolean;
    newValue: number | string | boolean;
}

export interface SessionLog {
    startTime: string; // ISO string for when the session started
    difficulty: Difficulty;
    initialSettings: DevSettings;
    calibrationChanges: CalibrationChangeEvent[];
    finalStats: GameSessionStats;
}


// This is a temporary type import that will be used during the refactor.
// It will be sourced from src/config.ts in a future step.
export interface GameConfig {
    [key: string]: any;
}

// --- Google Sheets API Types ---
export type SaveStatus = 'idle' | 'saving' | 'success' | 'error';

export interface GoogleProfile {
    name: string;
    email: string;
    picture: string;
}

export interface GoogleApiState {
    isApiReady: boolean;
    isSignedIn: boolean;
    profile: GoogleProfile | null;
    saveStatus: SaveStatus;
    error: string | null;
}