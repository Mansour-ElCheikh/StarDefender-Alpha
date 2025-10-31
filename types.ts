import type { ReactNode } from "react";
import type { ObjectPool } from "./engine/objectPool";
import type { Quadtree } from "./engine/Quadtree";

export interface Vector {
    x: number;
    y: number;
}

export interface Size {
    width: number;
    height: number;
}

export type Difficulty = 'easy' | 'medium' | 'hard';
export type FontTheme = 'Orbitron' | 'Press Start 2P' | 'VT323' | 'Share Tech Mono';

export type GameState = 'loading' | 'intro' | 'getReady' | 'playing' | 'bossBattle' | 'levelComplete' | 'transitioning' | 'gameOver';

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
    hitFlashTimer: number;
    powerUps: PowerUpState;
    isEntering?: boolean;
    isExiting?: boolean;
    isDodging?: boolean;
    isControlsReversed: boolean;
    controlsReversedTimer: number;
}

export type AlienType = 'standard' | 'swooper' | 'minion' | 'beamer' | 'tank' | 'disruptor';
export type AlienStatus = 'alive' | 'diving' | 'dying' | 'attacking';

export interface Alien {
    id: string;
    isActive: boolean;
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
    isCharging?: boolean;
    chargeTimer?: number;
    fireTimer?: number;
    hasFired?: boolean;
    attackState?: 'movingDown' | 'charging' | 'firing' | 'movingUp';
    attackTargetPosition?: Vector;
}

export interface Bullet {
    id: string;
    isActive: boolean;
    owner: 'player' | 'alien' | 'boss';
    position: Vector;
    size: Size;
    velocity: Vector;
}

export interface DisruptorOrb {
    id: string;
    isActive: boolean;
    position: Vector;
    size: Size;
    velocity: Vector;
}

export interface Ufo {
    id: string;
    isActive: boolean;
    position: Vector;
    size: Size;
    velocity: Vector;
    isExploding?: boolean;
    initialY: number;
    oscillationAngle: number;
}

export type PowerUpType = 'shield' | 'rapidFire' | 'spreadShot' | 'tripleShot' | 'laser' | 'specialCrate';

export interface PowerUp {
    id: string;
    isActive: boolean;
    position: Vector;
    type: PowerUpType;
    size: Size;
}

export interface Particle {
    id: string;
    isActive: boolean;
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

export interface EnemyBeam {
    id: string;
    isActive: boolean;
    position: Vector;
    size: Size;
    life: number;
    maxLife: number;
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
    | 'shipEnter'
    | 'shipExit'
    | 'controlsReversed'
    | 'bgm';

export interface InputState {
    keysPressed: Record<string, boolean>;
    mousePosition: Vector;
    isFiring: boolean;
    isTouchActive?: boolean;
    activeInputMethod: 'keyboard' | 'mouse';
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
        beamer: number;
        tank: number;
        disruptor: number;
    };
    ufosKilled: number;
    powerupsCollected: Record<PowerUpType, number>;
    hitsTaken: number;
    finalLevel: number;
    finalScore: number;
}

export interface AlienManifestItem {
    isActive: boolean;
    initialFormationPosition: Vector;
    type: AlienType;
}

export interface ManifestGenerator {
    pattern: string;
    difficulty: Difficulty;
    currentRow: number;
    isComplete: boolean;
}

export type EntityType = 'player' | 'alien' | 'playerBullet' | 'alienBullet' | 'ufo' | 'powerUp' | 'boss' | 'enemyBeam' | 'disruptorOrb';
export type CollidableEntity = Player | Alien | Bullet | Ufo | PowerUp | Boss | EnemyBeam | DisruptorOrb;

export interface QuadtreeData {
    type: EntityType;
    entity: CollidableEntity;
}


export interface GameEngineState {
    player: Player;
    pools: {
        aliens: ObjectPool<Alien>;
        bullets: ObjectPool<Bullet>;
        alienBullets: ObjectPool<Bullet>;
        particles: ObjectPool<Particle>;
        powerUps: ObjectPool<PowerUp>;
        ufo: ObjectPool<Ufo>;
        alienManifestItems: ObjectPool<AlienManifestItem>;
        enemyBeams: ObjectPool<EnemyBeam>;
        disruptorOrbs: ObjectPool<DisruptorOrb>;
    };
    boss: Boss | null;
    laserBeam: LaserBeam | null;
    quadtree: Quadtree<QuadtreeData>;
    score: number;
    level: number;
    status: 'getReady' | 'playing' | 'bossBattle' | 'levelComplete' | 'transitioning' | 'gameOver';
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
    transitionStep: number;
    rareDropOccurredInLevel: boolean;
    sessionStats: GameSessionStats;
    finalRushTriggeredInLevel: boolean;
    alienManifest: AlienManifestItem[];
    manifestGenerator: ManifestGenerator | null;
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
    hasSpecialCrate: boolean;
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
    playerId: string;
    startTime: string; // ISO string for when the session started
    difficulty: Difficulty;
    isDemo: boolean;
    initialSettings: DevSettings;
    calibrationChanges: CalibrationChangeEvent[];
    finalStats: GameSessionStats;
}


// This is a temporary type import that will be used during the refactor.
// It will be sourced from src/config.ts in a future step.
export interface GameConfig {
    [key: string]: any;
}

export type SaveStatus = 'idle' | 'saving' | 'success' | 'error';

// --- Zustand Store Slice Interfaces ---

export interface GameSlice {
    gameState: GameState;
    difficulty: Difficulty;
    lastScore: number | null;
    isUserInteracted: boolean;
    devStartLevel: number | null;
    setGameState: (gameState: GameState) => void;
    setDifficulty: (difficulty: Difficulty) => void;
    startGame: (options: { difficulty: Difficulty; startLevel?: number; isDemo?: boolean }) => void;
    handleGameOver: (score: number, stats: GameSessionStats) => void;
    backToIntro: () => void;
    initializeFromConfig: (config: GameConfig) => void;
}

export interface UiSlice {
    uiScale: number;
    isSettingsOpen: boolean;
    isDevPanelOpen: boolean;
    font: FontTheme;
    isVibrationEnabled: boolean;
    loadingError: { title: string; message: string; } | null;
    setUiScale: (scale: number) => void;
    toggleSettings: () => void;
    toggleDevPanel: () => void;
    setFont: (font: FontTheme) => void;
    toggleVibration: () => void;
    setLoadingError: (errorInfo: { title: string; message: string; }) => void;
}

export interface AudioSlice {
    sfxVolume: number;
    bgmVolume: number;
    isMuted: boolean;
    setSfxVolume: (volume: number) => void;
    setBgmVolume: (volume: number) => void;
    toggleMute: () => void;
    play: (sound: SoundEffect) => void;
    stop: (sound: SoundEffect) => void;
    stopAllSounds: () => void;
}

export interface DevSlice {
    devSettings: DevSettings;
    setDevSetting: <K extends keyof DevSettings>(key: K, value: DevSettings[K]) => void;
    setDevSettingsObject: (settings: DevSettings) => void;
    resetDevSettings: (difficulty: Difficulty) => DevSettings;
    addDevCommand: (command: DevCommand) => void;
}

export interface LeaderboardState {
  scores: HighScore[];
  isLoading: boolean;
  error: string | null;
}

export interface LeaderboardSlice {
    leaderboardState: LeaderboardState;
    fetchHighScores: () => Promise<void>;
    addNewHighScore: (name: string) => void;
}

export interface SessionSlice {
    currentSessionStats: GameSessionStats | null;
    lastSessionLog: SessionLog | null;
    saveStatus: SaveStatus;
    error: string | null;
    setCurrentSessionStats: (stats: GameSessionStats) => void;
    saveLastSessionLog: () => Promise<void>;
}

export interface InputSlice {
    // This slice is now empty as the isFiring state has been moved to a ref
    // within the game engine for better performance and decoupling.
}


// --- Main Zustand Store Type ---
export interface GameStore extends 
    GameSlice,
    UiSlice,
    AudioSlice,
    DevSlice,
    LeaderboardSlice,
    SessionSlice,
    InputSlice {
        reset: () => void;
    }