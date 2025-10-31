import type { GameEngineState } from '../types';

export function updateParticlesSystem(state: GameEngineState, delta: number, deltaMultiplier: number): void {
    const { pools } = state;
    const particlePool = pools.particles;
    
    for (const p of particlePool.getActiveObjects()) {
        p.life -= delta;
        p.position.x += p.velocity.x * deltaMultiplier;
        p.position.y += p.velocity.y * deltaMultiplier;

        if (p.life <= 0) {
            particlePool.release(p);
        }
    }
}