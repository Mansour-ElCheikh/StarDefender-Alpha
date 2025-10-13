import type { GameEngineState } from '../types';
import { gameConfig } from '../src/config';

export function updateLaserSystem(
    state: GameEngineState
): void {
    const { player } = state;
    const laserConfig = gameConfig.laser!;

    if (player.powerUps.laserTimer > 0) {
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