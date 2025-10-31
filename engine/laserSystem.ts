import type { GameEngineState } from '../types';
import { gameConfig } from '../src/config';

export function updateLaserSystem(
    state: GameEngineState
): void {
    const { player, status } = state;
    const laserConfig = gameConfig.laser!;

    // Only activate the laser beam during active gameplay states.
    const isGameActive = status === 'playing' || status === 'bossBattle';

    if (player.powerUps.laserTimer > 0 && isGameActive) {
        state.laserBeam = {
            id: 'player_laser',
            position: { 
                x: player.position.x + (player.size.width - laserConfig.width) / 2, 
                y: 0 
            },
            size: { width: laserConfig.width, height: player.position.y },
            velocity: { x: 0, y: 0 },
        };
    } else {
        state.laserBeam = null;
    }
}