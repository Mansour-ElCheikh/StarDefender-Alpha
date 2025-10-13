// src/config.ts
import type { LevelDesign, GameConfig, DevSettings, Difficulty } from '../types';

// This variable will hold the loaded configuration.
// It's exported so other modules can access the config data.
export let gameConfig: GameConfig = {};
export let levelDesigns: LevelDesign[] = [];

/**
 * Fetches and loads the game configuration from the JSON file.
 * This function is called once when the application starts.
 */
export async function loadGameConfig(): Promise<GameConfig> {
  try {
    const response = await fetch('/gameConfig.json');
    if (!response.ok) {
      throw new Error(`Failed to fetch gameConfig.json: ${response.statusText}`);
    }
    const configData = await response.json();
    gameConfig = configData;
    console.log('Game configuration loaded successfully.');
    return configData;
  } catch (error) {
    console.error('Could not load game configuration:', error);
    throw error;
  }
}

/**
 * Fetches and loads the level designs from the JSON file.
 */
export async function loadLevels(): Promise<LevelDesign[]> {
  try {
    const response = await fetch('/levels.json');
    if (!response.ok) {
      throw new Error(`Failed to fetch levels.json: ${response.statusText}`);
    }
    const levelData = await response.json();
    levelDesigns = levelData;
    console.log('Level designs loaded successfully.');
    return levelData;
  } catch (error) {
    console.error('Could not load level designs:', error);
    throw error;
  }
}

/**
 * Gets the default development/calibration settings for a given difficulty.
 * These are the baseline values before any level-specific overrides are applied.
 * @param config The global game configuration.
 * @param difficulty The selected game difficulty.
 * @returns A DevSettings object with default values.
 */
export const getInitialDevSettings = (config: GameConfig, difficulty: Difficulty): DevSettings => {
    const alienConfig = config.aliens!;
    return {
        isInvincible: false,
        forceNextLevel: 'none',
        isSwarmPaused: false,
        isAlienShootingPaused: false,
        alienFormationSpeed: alienConfig.difficultySettings[difficulty].formationSpeed,
        alienDiveChance: alienConfig.difficultySettings[difficulty].diveChance,
        alienFireRate: alienConfig.difficultySettings[difficulty].fireRate,
        maxSimultaneousDiversNormal: alienConfig.diving.maxSimultaneousNormal,
        maxSimultaneousDiversChallenge: alienConfig.diving.maxSimultaneousChallenge,
        diveSpeedTargetedEasy: alienConfig.diving.speeds.targeted.easy,
        diveSpeedTargetedMedium: alienConfig.diving.speeds.targeted.medium,
        diveSpeedTargetedHard: alienConfig.diving.speeds.targeted.hard,
        diveSpeedArcadeEasy: alienConfig.diving.speeds.arcade.easy,
        diveSpeedArcadeMedium: alienConfig.diving.speeds.arcade.medium,
        diveSpeedArcadeHard: alienConfig.diving.speeds.arcade.hard,
        diveSpeedMaxBonus: alienConfig.diving.speedMaxBonus,
        arcadeDiveAmplitude: alienConfig.diving.arcadeParams.easy.amplitude,
        arcadeDiveFrequency: alienConfig.diving.arcadeParams.easy.frequency,
    };
};

/**
 * Retrieves the level design for a given level number.
 * If the level number exceeds the number of defined designs, it wraps around
 * using modulo arithmetic to allow for continuous play.
 * @param level The level number (1-based).
 * @returns The LevelDesign object for that level.
 */
export function getLevelDesign(level: number): LevelDesign {
    if (levelDesigns.length === 0) {
        // Fallback to a default design if levels.json fails to load
        return { level, type: 'swarm', pattern: 'standardGrid' };
    }
    // Using (level - 1) for 0-based array index, and +1 to get the original level number for the object
    const design = levelDesigns[(level - 1) % levelDesigns.length];
    // Return a copy with the correct current level number
    return { ...design, level };
}

/**
 * Calculates the final, merged settings for a specific level by combining
 * the difficulty defaults with any level-specific overrides.
 * @param level The level number (1-based).
 * @param difficulty The current game difficulty.
 * @returns The final DevSettings object to be used for the level.
 */
export function getMergedLevelSettings(level: number, difficulty: Difficulty): DevSettings {
    const defaultSettings = getInitialDevSettings(gameConfig, difficulty);
    const design = getLevelDesign(level);
    return { ...defaultSettings, ...(design.overrides || {}) };
}