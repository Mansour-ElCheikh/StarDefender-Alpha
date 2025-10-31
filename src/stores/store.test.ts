// This is a simple, self-contained test runner that executes in the browser.
// It avoids the need for a full test framework like Jest for this project.
import { useGameStore } from '../../contexts/GameContext';
import { audioManager, __setMockAudioManager } from '../audioManager';
import { devSettingsRef, sessionLogRef, currentSessionStatsRef } from '../../contexts/GameContext';
import { testCollisionSystem, testPlayerSystem, testBulletSystem, testAlienSystem, testBossSystem } from '../engine/engine.test';

// --- Simple Assertion Library ---
function assert(condition: boolean, message: string) {
    if (!condition) {
        throw new Error(`Assertion Failed: ${message}`);
    }
}

const originalFetch = window.fetch;
function __setMockFetcher(mock: any | null) {
    window.fetch = mock ? mock : originalFetch;
}

// --- Test Suite Runner ---
type TestCase = { name: string; fn: () => void | Promise<void>; };
type TestSuite = { name: string; tests: TestCase[]; };

// A ref to hold mock implementations for dependencies
const MOCKS = {
    audioManager: {
        play: () => {},
        stop: () => {},
        initialize: () => {},
        unlockAndStart: () => {},
    },
    // Add other mocks as needed
};

async function runTestSuite(suite: TestSuite) {
    console.log(`%c--- Running: ${suite.name} ---`, 'color: #f59e0b; font-weight: bold;');
    let passed = 0;
    let failed = 0;

    for (const testCase of suite.tests) {
        // Reset the store to a clean state before each test
        useGameStore.getState().reset();

        // Install mocks before each test
        __setMockAudioManager(MOCKS.audioManager);
        
        try {
            await testCase.fn();
            console.log(`%c    ✓ ${testCase.name}`, 'color: #22c55e;');
            passed++;
        } catch (e: any) {
            console.error(e);
            console.log(`%c    ✗ ${testCase.name}`, 'color: #ef4444;');
            console.error(e.message);
            failed++;
        } finally {
            // Restore original implementations after each test
            __setMockAudioManager(null);
            __setMockFetcher(null);
        }
    }

    if (failed > 0) {
        console.log(`%c${failed} test(s) failed. Check the logs above for details.`, 'color: #ef4444; font-weight: bold;');
    } else {
        console.log(`%cAll ${passed} tests passed!`, 'color: #22c55e; font-weight: bold;');
    }
    return failed === 0;
}


// --- Test Definitions ---

const testGameSlice: TestSuite = {
    name: "Game Slice",
    tests: [
        {
            name: 'startGame should set state correctly for a new game',
            fn: () => {
                const options = { difficulty: 'hard' as const, startLevel: 5 };
                useGameStore.getState().startGame(options);
                const state = useGameStore.getState();
                assert(state.gameState === 'getReady', 'gameState should be getReady');
                assert(state.difficulty === 'hard', 'difficulty should be set');
                assert(state.devStartLevel === 5, 'devStartLevel should be set');
                assert(state.isUserInteracted === true, 'isUserInteracted should be true for normal start');
            }
        },
        {
            name: 'startGame should set state correctly for demo mode',
            fn: () => {
                 const options = { difficulty: 'easy' as const, isDemo: true };
                 useGameStore.getState().startGame(options);
                 const state = useGameStore.getState();
                 assert(state.isUserInteracted === false, 'isUserInteracted should be false for demo');
            }
        },
        {
            name: 'handleGameOver should transition state and set scores',
            fn: () => {
                // Initialize session log as it would be during a real game
                // FIX: Add missing 'isDemo' property to satisfy the SessionLog type.
                sessionLogRef.current = { playerId: 'test-player', startTime: '', difficulty: 'medium', isDemo: false, initialSettings: {} as any, calibrationChanges: [], finalStats: {} as any };
                useGameStore.getState().handleGameOver(12345, { finalScore: 12345 } as any);
                const state = useGameStore.getState();
                assert(state.gameState === 'gameOver', 'gameState should be gameOver');
                assert(state.lastScore === 12345, 'lastScore should be set');
                assert(state.lastSessionLog !== null, 'Last session log should be set');
            }
        },
        {
            name: 'backToIntro should reset to the intro screen',
            fn: () => {
                useGameStore.getState().backToIntro();
                assert(useGameStore.getState().gameState === 'intro', 'gameState should be intro');
            }
        }
    ]
};

const testLeaderboardSlice: TestSuite = {
    name: "Leaderboard Slice",
    tests: [
        {
            name: 'fetchHighScores should fetch and parse scores',
            async fn() {
                const mockCsv = `date,name,score,difficulty\n2024-01-01,"Player1",1000,medium\n2024-01-02,"Player2",2000,hard`;
                __setMockFetcher(async () => new Response(mockCsv, { status: 200 }));
                
                await useGameStore.getState().fetchHighScores();
                
                const state = useGameStore.getState().leaderboardState;
                assert(state.isLoading === false, 'isLoading should be false after fetch');
                assert(state.error === null, `error should be null on success, but was: ${state.error}`);
                assert(state.scores.length === 2, `Expected 2 scores, but got ${state.scores.length}`);
                assert(state.scores[0].name === 'Player2', 'Scores should be sorted descending');
                assert(state.scores[0].score === 2000, 'Score parsing failed');
            }
        },
        {
            name: 'fetchHighScores should handle fetch errors',
            async fn() {
                // Suppress console.error for this test, as we expect it to be called.
                const originalConsoleError = console.error;
                console.error = () => {};

                try {
                    __setMockFetcher(async () => { throw new Error('Mock fetch error'); });
                    
                    await useGameStore.getState().fetchHighScores();
                    
                    const state = useGameStore.getState().leaderboardState;
                    assert(state.isLoading === false, 'isLoading should be false after error');
                    assert(state.error !== null, 'error should be set on failure');
                    assert(state.error === 'Mock fetch error', `Expected error message not found, got: ${state.error}`);
                    assert(state.scores.length === 0, 'scores should be empty on error');
                } finally {
                    // Restore console.error
                    console.error = originalConsoleError;
                }
            }
        }
    ]
};

const testDevSlice: TestSuite = {
    name: 'Dev Slice',
    tests: [
        {
            name: 'setDevSetting should update devSettings and log change during game',
            fn: () => {
                // Simulate being in an active game
                useGameStore.getState().setGameState('playing');
                // FIX: Add missing 'isDemo' property to satisfy the SessionLog type.
                sessionLogRef.current = { playerId: 'test-player', startTime: '', difficulty: 'medium', isDemo: false, initialSettings: {} as any, calibrationChanges: [], finalStats: {} as any };
                currentSessionStatsRef.current = { survivalTime: 1000 } as any;

                useGameStore.getState().setDevSetting('alienFormationSpeed', 5);
                
                const state = useGameStore.getState();
                assert(state.devSettings.alienFormationSpeed === 5, 'devSetting should be updated');
                assert(devSettingsRef.current.alienFormationSpeed === 5, 'devSettingsRef should be updated');
                assert(sessionLogRef.current.calibrationChanges.length === 1, 'Calibration change should be logged | Expected: 1, but got: 0');
            }
        },
        {
            name: 'resetDevSettings should restore defaults for a difficulty',
            fn: () => {
                useGameStore.getState().setDevSetting('alienFormationSpeed', 999);
                useGameStore.getState().resetDevSettings('easy');
                const state = useGameStore.getState();
                assert(state.devSettings.alienFormationSpeed !== 999, 'devSetting should be reset');
                assert(state.devSettings.alienFireRate > 0, 'devSetting should not be zero-initialized');
            }
        }
    ]
};


// --- Main Test Runner Export ---

export async function runAllTests() {
    console.log("%c🚀 Running All Tests...", 'font-size: 1.2em; font-weight: bold;');
    const allSuites = [
        testGameSlice,
        testLeaderboardSlice,
        testDevSlice,
        testCollisionSystem,
        testPlayerSystem,
        testBulletSystem,
        testAlienSystem,
        testBossSystem,
    ];
    let allPassed = true;
    for (const suite of allSuites) {
        const passed = await runTestSuite(suite);
        if (!passed) allPassed = false;
    }

    if(allPassed) {
         console.log("%c✅ All suites passed!", 'font-size: 1.2em; font-weight: bold; color: #22c55e;');
    } else {
         console.log("%c🔥 Some suites failed.", 'font-size: 1.2em; font-weight: bold; color: #ef4444;');
    }
}

// Check if we're in a test environment (e.g., via a URL parameter)
// and automatically run tests.
if (window.location.search.includes('run_tests=true')) {
    setTimeout(runAllTests, 1000); // Delay to ensure app is initialized
}