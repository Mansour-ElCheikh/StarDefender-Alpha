// These values can be used for testing and as fallbacks.
// They are generally overridden by the values in public/gameConfig.json at runtime.

export const GAME_WIDTH = 1200;
export const GAME_HEIGHT = 900;

export const TARGET_FPS = 60;
export const TARGET_FRAME_TIME = 1000 / TARGET_FPS;

// Placeholder keybindings for tests. The running application uses gameConfig.json.
export const KEY_BINDINGS = {
    MOVE_LEFT_PRIMARY: 'ArrowLeft',
    MOVE_RIGHT_PRIMARY: 'ArrowRight',
    FIRE: ' ',
};
