import type { GameEngineState } from '../types';

export function updateParticlesSystem(state: GameEngineState, delta: number, deltaMultiplier: number): void {
    const { particles } = state;
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life -= delta;
        p.position.x += p.velocity.x * deltaMultiplier;
        p.position.y += p.velocity.y * deltaMultiplier;

        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}