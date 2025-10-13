import type { Difficulty } from './types';

export const GAME_WIDTH = 800;
export const GAME_HEIGHT = 600;

// Frame rate constants for delta time calculations
export const TARGET_FPS = 60;
export const TARGET_FRAME_TIME = 1000 / TARGET_FPS;

// --- UI & Styling ---
export const DEMO_MODE_IDLE_TIME = 10000;
export const DEMO_GAME_OVER_DURATION = 5000;


// --- Leaderboard ---
export const LEADERBOARD_SIZE = 10;
export const LEADERBOARD_REFRESH_DELAY = 1500;
export const LEADERBOARD_SUBMIT_URL = 'https://script.google.com/macros/s/AKfycbwOsKse07lCLgbZXfcdTTYeTM7R43L9MgXL3zzVfi2iWB9E5X0k6wAdxOswquqgG1fX/exec';
export const LEADERBOARD_FETCH_URL = 'https://docs.google.com/spreadsheets/d/11sRaM-7vtw62-c2245EUDKnffiXtbXTUNI8F3ZTNL7Y/export?format=csv&gid=0';
export const LEADERBOARD_URL_PLACEHOLDER = 'PASTE_YOUR_PUBLISHED_CSV_URL_HERE';

// --- Audio ---
export const DEFAULT_SFX_VOLUME = 0.5;
export const DEFAULT_BGM_VOLUME = 0.3;

// --- Keyboard Controls ---
export const KEY_BINDINGS = {
    MOVE_LEFT_PRIMARY: 'ArrowLeft',
    MOVE_LEFT_SECONDARY: 'a',
    MOVE_LEFT_SECONDARY_UPPER: 'A',
    MOVE_RIGHT_PRIMARY: 'ArrowRight',
    MOVE_RIGHT_SECONDARY: 'd',
    MOVE_RIGHT_SECONDARY_UPPER: 'D',
    FIRE: ' ',
    PAUSE: 'Escape',
    DEV_PANEL: 'KeyD',
};