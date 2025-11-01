import { checkCollision } from '../../engine/collisionSystem';
import { updatePlayerSystem } from '../../engine/playerSystem';
import type { GameEngineState, InputState, Player } from '../../types';
import { GAME_WIDTH, KEY_BINDINGS } from '../../constants';
import { gameConfig } from '../config';
import { updateBulletsSystem, handleShootingSystem } from '../../engine/bulletSystem';
import { initializeGameState } from '../../engine/gameStateSystem';
import { generateManifestChunk, updateAliensSystem } from '../../engine/alienSystem';
import { ParticleSpawner } from '../../engine/spawnerSystem';
import { setupBossSystem, updateBossSystem } from '../../engine/bossSystem';

// Duplicating test utilities from store.test.ts to establish a test for the engine.
// This can be refactored into a shared utility file later.
function assert(condition: boolean, message: string) {
    if (!condition) {
        throw new Error(`Assertion Failed: ${message}`);
    }
}
type TestCase = { name: string; fn: () => void | Promise<void>; };
export type TestSuite = { name: string; tests: TestCase[]; };

const objA = { position: { x: 10, y: 10 }, size: { width: 20, height: 20 } }; // Bounding box: x:[10, 30], y:[10, 30]

export const testCollisionSystem: TestSuite = {
    name: "Engine: Collision System",
    tests: [
        {
            name: 'should return true for overlapping objects',
            fn: () => {
                const objB = { position: { x: 20, y: 20 }, size: { width: 20, height: 20 } }; // Bounding box: x:[20, 40], y:[20, 40]
                assert(checkCollision(objA, objB) === true, 'Objects overlapping on a corner should return true');
            }
        },
        {
            name: 'should return false for non-overlapping objects',
            fn: () => {
                const objB = { position: { x: 40, y: 40 }, size: { width: 20, height: 20 } }; // Far away
                assert(checkCollision(objA, objB) === false, 'Distant objects should return false');
            }
        },
        {
            name: 'should return false for objects touching at the edge',
            fn: () => {
                const objB = { position: { x: 30, y: 10 }, size: { width: 20, height: 20 } }; // Touches right edge of A
                assert(checkCollision(objA, objB) === false, 'Objects touching at the edge should return false due to using < not <=');
            }
        },
        {
            name: 'should return true for an object fully contained within another',
            fn: () => {
                const objB = { position: { x: 12, y: 12 }, size: { width: 5, height: 5 } }; // Fully inside A
                assert(checkCollision(objA, objB) === true, 'A contained object should return true');
            }
        },
         {
            name: 'should return true when an object is a container for another',
            fn: () => {
                const container = { position: { x: 0, y: 0 }, size: { width: 100, height: 100 } };
                assert(checkCollision(objA, container) === true, 'An object inside a container should return true');
            }
        }
    ]
};


// Helper to create a default player state for testing
const createDefaultPlayer = (): Player => ({
    id: 'player1',
    position: { x: GAME_WIDTH / 2 - gameConfig.player!.size.width / 2, y: 500 },
    size: { ...gameConfig.player!.size },
    velocity: { x: 0, y: 0 },
    lives: 3,
    isInvincible: false,
    invincibilityTimer: 0,
    hitFlashTimer: 0,
    powerUps: {
        shield: 0, rapidFireTimer: 0, spreadShotTimer: 0, tripleShotTimer: 0, laserTimer: 0,
        rapidFireMax: 0, spreadShotMax: 0, tripleShotMax: 0, laserMax: 0,
    },
    isReturningToStart: false,
});


// New test suite for Player System
export const testPlayerSystem: TestSuite = {
    name: "Engine: Player System",
    tests: [
        {
            name: 'should move player left with keyboard input',
            fn: () => {
                const player = createDefaultPlayer();
                const mockState = { player } as GameEngineState;
                const mockInput: InputState = {
                    keysPressed: { [KEY_BINDINGS.MOVE_LEFT_PRIMARY]: true },
                    mousePosition: { x: 0, y: 0 },
                    isFiring: false,
                    activeInputMethod: 'keyboard',
                };
                const initialX = player.position.x;

                updatePlayerSystem(mockState, mockInput, 16.67, 1);

                assert(player.position.x < initialX, `Player should have moved left. Start: ${initialX}, End: ${player.position.x}`);
                assert(player.velocity.x < 0, `Player velocity should be negative. Got: ${player.velocity.x}`);
            }
        },
        {
            name: 'should move player right with keyboard input',
            fn: () => {
                const player = createDefaultPlayer();
                const mockState = { player } as GameEngineState;
                const mockInput: InputState = {
                    keysPressed: { [KEY_BINDINGS.MOVE_RIGHT_PRIMARY]: true },
                    mousePosition: { x: 0, y: 0 },
                    isFiring: false,
                    activeInputMethod: 'keyboard',
                };
                const initialX = player.position.x;
                
                updatePlayerSystem(mockState, mockInput, 16.67, 1);

                assert(player.position.x > initialX, `Player should have moved right. Start: ${initialX}, End: ${player.position.x}`);
                assert(player.velocity.x > 0, `Player velocity should be positive. Got: ${player.velocity.x}`);
            }
        },
        {
            name: 'should not move player if no keys are pressed',
            fn: () => {
                const player = createDefaultPlayer();
                const mockState = { player } as GameEngineState;
                const mockInput: InputState = {
                    keysPressed: {},
                    mousePosition: { x: 0, y: 0 },
                    isFiring: false,
                    activeInputMethod: 'keyboard',
                };
                const initialX = player.position.x;

                updatePlayerSystem(mockState, mockInput, 16.67, 1);
                
                assert(player.position.x === initialX, `Player should not have moved. Start: ${initialX}, End: ${player.position.x}`);
                assert(player.velocity.x === 0, `Player velocity should be zero. Got: ${player.velocity.x}`);
            }
        },
        {
            name: 'should stop player at the left boundary',
            fn: () => {
                const player = createDefaultPlayer();
                player.position.x = 0; // Place player at the boundary
                const mockState = { player } as GameEngineState;
                const mockInput: InputState = {
                    keysPressed: { [KEY_BINDINGS.MOVE_LEFT_PRIMARY]: true },
                    mousePosition: { x: 0, y: 0 },
                    isFiring: false,
                    activeInputMethod: 'keyboard',
                };

                updatePlayerSystem(mockState, mockInput, 16.67, 1);

                assert(player.position.x === 0, `Player should be clamped at left boundary. Position: ${player.position.x}`);
            }
        },
        {
            name: 'should stop player at the right boundary',
            fn: () => {
                const player = createDefaultPlayer();
                const rightBoundary = GAME_WIDTH - player.size.width;
                player.position.x = rightBoundary; // Place player at the boundary
                const mockState = { player } as GameEngineState;
                const mockInput: InputState = {
                    keysPressed: { [KEY_BINDINGS.MOVE_RIGHT_PRIMARY]: true },
                    mousePosition: { x: 0, y: 0 },
                    isFiring: false,
                    activeInputMethod: 'keyboard',
                };

                updatePlayerSystem(mockState, mockInput, 16.67, 1);
                
                assert(player.position.x === rightBoundary, `Player should be clamped at right boundary. Position: ${player.position.x}`);
            }
        },
        {
            name: 'should decrease invincibility timer when active',
            fn: () => {
                const player = createDefaultPlayer();
                player.isInvincible = true;
                player.invincibilityTimer = 1000;
                const mockState = { player } as GameEngineState;
                const mockInput: InputState = { keysPressed: {}, mousePosition: { x: 0, y: 0 }, isFiring: false, activeInputMethod: 'keyboard' };

                updatePlayerSystem(mockState, mockInput, 500, 1); // 500ms delta

                assert(player.invincibilityTimer === 500, `Timer should have decreased. Expected 500, got ${player.invincibilityTimer}`);
                assert(player.isInvincible === true, 'Player should still be invincible');
            }
        },
        {
            name: 'should deactivate invincibility when timer runs out',
            fn: () => {
                const player = createDefaultPlayer();
                player.isInvincible = true;
                player.invincibilityTimer = 100;
                const mockState = { player } as GameEngineState;
                const mockInput: InputState = { keysPressed: {}, mousePosition: { x: 0, y: 0 }, isFiring: false, activeInputMethod: 'keyboard' };

                updatePlayerSystem(mockState, mockInput, 200, 1); // 200ms delta, timer should go <= 0

                assert(player.isInvincible === false, 'Player should no longer be invincible');
                assert(player.invincibilityTimer <= 0, `Timer should be zero or less. Got: ${player.invincibilityTimer}`);
            }
        },
    ]
};

export const testBulletSystem: TestSuite = {
    name: "Engine: Bullet System",
    tests: [
        {
            name: 'updateBulletsSystem: should move player bullet up',
            fn: () => {
                const state = initializeGameState('medium', 1);
                const bullet = state.pools.bullets.get()!;
                bullet.position = { x: 100, y: 300 };
                bullet.velocity = { x: 0, y: -10 };
                
                updateBulletsSystem(state, 1);
                
                assert(bullet.position.y === 290, `Bullet should have moved up. Expected 290, got ${bullet.position.y}`);
            }
        },
        {
            name: 'updateBulletsSystem: should release player bullet off-screen and count as miss',
            fn: () => {
                const state = initializeGameState('medium', 1);
                const bullet = state.pools.bullets.get()!;
                bullet.owner = 'player';
                bullet.position = { x: 100, y: -20 };
                bullet.velocity = { x: 0, y: -10 };
                bullet.size = { width: 5, height: 10 };

                const initialActive = state.pools.bullets.getActiveObjects().length;
                
                updateBulletsSystem(state, 1);

                assert(state.pools.bullets.getActiveObjects().length === initialActive - 1, 'Bullet should have been released from the pool');
                assert(state.sessionStats.misses === 1, `A miss should have been recorded. Expected 1, got ${state.sessionStats.misses}`);
            }
        },
        {
            name: 'handleShootingSystem: should create a player bullet on fire',
            fn: () => {
                const state = initializeGameState('medium', 1);
                state.playerShotCooldown = 0;
                const soundsToPlay = new Set<string>();
                
                handleShootingSystem(state, 16.67, soundsToPlay, true, state.devSettings);

                assert(state.pools.bullets.getActiveObjects().length === 1, 'A bullet should have been created');
                assert(state.sessionStats.shotsFired === 1, 'shotsFired should be 1');
                assert(soundsToPlay.has('shoot'), 'Shoot sound should be queued');
            }
        },
        {
            name: 'handleShootingSystem: should respect player shot cooldown',
            fn: () => {
                const state = initializeGameState('medium', 1);
                state.playerShotCooldown = 100; // on cooldown
                const soundsToPlay = new Set<string>();

                handleShootingSystem(state, 16.67, soundsToPlay, true, state.devSettings);

                assert(state.pools.bullets.getActiveObjects().length === 0, 'No bullet should be created while on cooldown');
            }
        },
        {
            name: 'handleShootingSystem: should fire faster with rapidFire power-up',
            fn: () => {
                const state = initializeGameState('medium', 1);
                state.playerShotCooldown = 0;
                state.player.powerUps.rapidFireTimer = 1000;
                const soundsToPlay = new Set<string>();

                const fireRateNormal = gameConfig.bullets!.player.fireRate;
                const fireRateRapid = gameConfig.bullets!.player.rapidFireRate;

                handleShootingSystem(state, 16.67, soundsToPlay, true, state.devSettings);

                assert(state.playerShotCooldown === fireRateRapid, `Cooldown should be rapid fire rate. Expected ${fireRateRapid}, got ${state.playerShotCooldown}`);
                assert(fireRateRapid < fireRateNormal, 'Rapid fire rate should be faster (smaller number)');
            }
        },
        {
            name: 'handleShootingSystem: should create 3 bullets for tripleShot',
            fn: () => {
                const state = initializeGameState('medium', 1);
                state.playerShotCooldown = 0;
                state.player.powerUps.tripleShotTimer = 1000;
                const soundsToPlay = new Set<string>();

                handleShootingSystem(state, 16.67, soundsToPlay, true, state.devSettings);

                assert(state.pools.bullets.getActiveObjects().length === 3, 'Triple shot should create 3 bullets');
                assert(state.sessionStats.shotsFired === 3, 'shotsFired should be 3 for triple shot');
            }
        },
        {
            name: 'handleShootingSystem: should allow an alien to shoot',
            fn: () => {
                const state = initializeGameState('medium', 1);
                state.alienShotCooldown = 0;
                // Add an active alien
                const alien = state.pools.aliens.get()!;
                alien.status = 'alive';
                const soundsToPlay = new Set<string>();

                handleShootingSystem(state, 16.67, soundsToPlay, false, state.devSettings);

                assert(state.pools.alienBullets.getActiveObjects().length === 1, 'An alien bullet should have been created');
            }
        },
    ]
};

export const testAlienSystem: TestSuite = {
    name: "Engine: Alien System",
    tests: [
        {
            name: 'generateManifestChunk: should generate a row of aliens',
            fn: () => {
                const state = initializeGameState('medium', 1);
                generateManifestChunk(state);
                const cols = gameConfig.aliens!.formation.cols;
                assert(state.alienManifest.length === cols, `Should generate one row (${cols}) of aliens. Got: ${state.alienManifest.length}`);
                assert(state.manifestGenerator!.currentRow === 1, 'Current row should be incremented');
            }
        },
        {
            name: 'generateManifestChunk: should complete after all rows',
            fn: () => {
                const state = initializeGameState('medium', 1);
                const rows = gameConfig.aliens!.formation.rows;
                for (let i=0; i < rows; i++) {
                    generateManifestChunk(state);
                }
                assert(state.manifestGenerator!.isComplete === true, 'Manifest generator should be complete');
            }
        },
        {
            name: 'updateAliensSystem: should move formation horizontally',
            fn: () => {
                const state = initializeGameState('medium', 1);
                state.status = 'playing';
                const alien = state.pools.aliens.get()!;
                alien.status = 'alive';
                const initialX = state.formation.x;

                updateAliensSystem(state, 16.67, 1, new ParticleSpawner(), state.devSettings);

                assert(state.formation.x > initialX, 'Formation should move horizontally');
            }
        },
        {
            name: 'updateAliensSystem: should reverse direction at right boundary and move down',
            fn: () => {
                const state = initializeGameState('medium', 1);
                state.status = 'playing';
                const alien = state.pools.aliens.get()!;
                alien.status = 'alive';
                // Position formation at the edge
                alien.initialFormationPosition.x = GAME_WIDTH - alien.size.width;
                const initialY = state.formation.y;
                
                updateAliensSystem(state, 16.67, 1, new ParticleSpawner(), state.devSettings);

                assert(state.formation.dx < 0, 'Formation should reverse direction');
                assert(state.formation.y > initialY, 'Formation should move down');
            }
        },
        {
            name: 'updateAliensSystem: should make a swooper alien dive',
            fn: () => {
                 const state = initializeGameState('medium', 1);
                 state.status = 'playing';
                 // Force a high dive chance
                 state.devSettings.alienDiveChance = 1.0;
                 const alien = state.pools.aliens.get()!;
                 alien.status = 'alive';
                 alien.type = 'swooper'; // only swoopers can dive on normal levels
                 
                 updateAliensSystem(state, 16.67, 1, new ParticleSpawner(), state.devSettings);

                 assert(alien.status === 'diving', 'Swooper alien should start diving');
            }
        },
        {
            name: 'updateAliensSystem: should process and release a dying alien',
            fn: () => {
                 const state = initializeGameState('medium', 1);
                 state.status = 'playing';
                 const alien = state.pools.aliens.get()!;
                 alien.status = 'dying';
                 alien.hitTimer = 50; // short timer
                 const initialActive = state.pools.aliens.getActiveObjects().length;

                 updateAliensSystem(state, 100, 1, new ParticleSpawner(), state.devSettings); // delta > hitTimer

                 assert(state.pools.aliens.getActiveObjects().length === initialActive - 1, 'Dying alien should be released from the pool');
            }
        }
    ]
};

export const testBossSystem: TestSuite = {
    name: "Engine: Boss System",
    tests: [
        {
            name: 'setupBossSystem: should create a boss with correct initial state',
            fn: () => {
                const boss = setupBossSystem(10);
                assert(boss.phase === 'entering', 'Boss should start in "entering" phase');
                assert(boss.health === gameConfig.boss!.baseHealth, 'Boss should have base health');
                assert(boss.position.y < 0, 'Boss should start off-screen');
            }
        },
        {
            name: 'updateBossSystem: should move boss onto the screen during "entering" phase',
            fn: () => {
                const state = initializeGameState('medium', 10); // Level 10 is a boss level
                const boss = state.boss!;
                const initialY = boss.position.y;

                updateBossSystem(state, 16.67, 1, new ParticleSpawner());
                
                assert(boss.position.y > initialY, `Boss should move down. Start: ${initialY}, End: ${boss.position.y}`);
            }
        },
        {
            name: 'updateBossSystem: should transition to phase1 after entering',
            fn: () => {
                const state = initializeGameState('medium', 10);
                const boss = state.boss!;
                // Manually place boss at the entry point
                boss.position.y = gameConfig.boss!.enterY;
                
                updateBossSystem(state, 16.67, 1, new ParticleSpawner());

                assert(boss.phase === 'phase1', `Boss should be in phase1. Is: ${boss.phase}`);
                assert(boss.velocity.x !== 0, 'Boss should start moving horizontally');
            }
        },
        {
            name: 'updateBossSystem: should patrol horizontally in phase1',
            fn: () => {
                const state = initializeGameState('medium', 10);
                const boss = state.boss!;
                boss.phase = 'phase1';
                boss.velocity.x = gameConfig.boss!.speed;
                const initialX = boss.position.x;

                updateBossSystem(state, 16.67, 1, new ParticleSpawner());

                assert(boss.position.x !== initialX, 'Boss should have moved horizontally');
            }
        },
        {
            name: 'updateBossSystem: should reverse direction at right boundary',
            fn: () => {
                 const state = initializeGameState('medium', 10);
                 const boss = state.boss!;
                 boss.phase = 'phase1';
                 boss.velocity.x = gameConfig.boss!.speed;
                 boss.position.x = GAME_WIDTH - boss.size.width; // Place at edge

                 updateBossSystem(state, 16.67, 1, new ParticleSpawner());

                 assert(boss.velocity.x < 0, 'Boss should reverse direction and move left');
            }
        },
        {
            name: 'updateBossSystem: should transition to phase2 when health drops',
            fn: () => {
                const state = initializeGameState('medium', 10);
                const boss = state.boss!;
                boss.phase = 'phase1';
                boss.health = boss.maxHealth * (gameConfig.boss!.phase2HealthThreshold - 0.01);

                updateBossSystem(state, 16.67, 1, new ParticleSpawner());

                assert(boss.phase === 'phase2', 'Boss should transition to phase2');
            }
        },
        {
            name: 'updateBossSystem: should enter "dying" phase when health is zero',
            fn: () => {
                const state = initializeGameState('medium', 10);
                const boss = state.boss!;
                boss.phase = 'phase1';
                boss.health = 0;

                updateBossSystem(state, 16.67, 1, new ParticleSpawner());

                assert(boss.defeatedPhase === 'dying', 'Boss should be in "dying" state');
            }
        },
        {
            name: 'updateBossSystem: should enter "finished" phase after dying timer expires',
            fn: () => {
                const state = initializeGameState('medium', 10);
                const boss = state.boss!;
                boss.defeatedPhase = 'dying';
                boss.defeatedTimer = 100;

                // Simulate time passing
                updateBossSystem(state, 200, 1, new ParticleSpawner());

                assert(boss.defeatedPhase === 'finished', 'Boss should be in "finished" state');
                assert(boss.finalExplosionTriggered === true, 'Final explosion should be triggered');
            }
        }
    ]
};