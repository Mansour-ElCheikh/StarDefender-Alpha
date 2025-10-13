import type { GameEngineState, SoundEffect } from '../types';
import { GAME_WIDTH } from '../constants';
import { gameConfig } from '../src/config';

export function updateUfoSystem(state: GameEngineState, deltaMultiplier: number, soundsToPlay: Set<SoundEffect>): void {
    const ufoConfig = gameConfig.ufo!;

    if (state.ufo) {
        state.ufo.position.x += state.ufo.velocity.x * deltaMultiplier;
        if (state.ufo.position.x < -ufoConfig.size.width || state.ufo.position.x > GAME_WIDTH) {
            state.ufo = null;
        }
    } else if (Math.random() < ufoConfig.spawnChance && state.status === 'playing') {
        const fromLeft = Math.random() > ufoConfig.spawnDirectionChance;
        soundsToPlay.add('ufo');
        state.ufo = {
            id: `ufo_${Date.now()}`,
            position: { x: fromLeft ? -ufoConfig.size.width : GAME_WIDTH, y: ufoConfig.yPosition },
            size: { ...ufoConfig.size },
            velocity: { x: fromLeft ? ufoConfig.baseSpeed : -ufoConfig.baseSpeed, y: 0 },
        };
    }
}