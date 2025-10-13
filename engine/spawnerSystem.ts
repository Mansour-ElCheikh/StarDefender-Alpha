import type { Particle, Alien, Boss, Vector, Size } from '../types';
import { gameConfig } from '../src/config';

type ParticleRequest = 
    | { type: 'alien_explosion', entity: Alien }
    | { type: 'dive_trail', entity: Alien }
    | { type: 'boss_hit', entity: Boss }
    | { type: 'boss_defeat', entity: Boss };


export class ParticleSpawner {
    private queue: ParticleRequest[] = [];

    public requestAlienExplosion(entity: Alien): void {
        this.queue.push({ type: 'alien_explosion', entity: { ...entity, position: { ...entity.position }} });
    }

    public requestDiveTrail(entity: Alien): void {
        this.queue.push({ type: 'dive_trail', entity: { ...entity, position: { ...entity.position }} });
    }

    public requestBossHit(entity: Boss): void {
        this.queue.push({ type: 'boss_hit', entity: { ...entity, position: { ...entity.position }} });
    }

    public requestBossDefeat(entity: Boss): void {
        this.queue.push({ type: 'boss_defeat', entity: { ...entity, position: { ...entity.position }} });
    }

    public update(delta: number, particles: Particle[]): void {
        const particleConfig = gameConfig.particles!;
        let budget = particleConfig.budgetPerFrame;
        while (budget > 0 && this.queue.length > 0) {
            const request = this.queue.shift();
            if (!request) break;

            switch (request.type) {
                case 'alien_explosion':
                    const count = request.entity.type === 'minion' ? particleConfig.alienExplosion.minionCount : particleConfig.alienExplosion.count;
                    particles.push(...this.createPixelExplosion(request.entity, count));
                    budget -= count;
                    break;
                case 'dive_trail':
                    particles.push(this.createDiveTrailParticle(request.entity));
                    budget -= 1;
                    break;
                case 'boss_hit':
                    particles.push(...this.createBossHitExplosion(request.entity));
                    budget -= particleConfig.bossHit.count;
                    break;
                case 'boss_defeat':
                    particles.push(...this.createBossDefeatExplosion(request.entity));
                    budget -= particleConfig.bossDefeat.count;
                    break;
            }
        }
    }

    public clear(): void {
        this.queue = [];
    }

    // --- Particle Creation Logic ---

    private createPixelExplosion(entity: Alien, count: number): Particle[] {
        const newParticles: Particle[] = [];
        const particleConfig = gameConfig.particles!;
        const colors = particleConfig.colors;
        const color = entity.type === 'swooper' ? colors.swooper : (entity.type === 'minion' ? colors.minion : colors.standard);
        const props = particleConfig.alienExplosion;

        for (let i = 0; i < count; i++) {
            const size = Math.random() * (props.size.max - props.size.min) + props.size.min;
            const life = Math.random() * (props.life.max - props.life.min) + props.life.min;
            newParticles.push({
                id: `particle_${entity.id}_${i}_${Date.now()}`,
                position: { 
                    x: entity.position.x + Math.random() * entity.size.width,
                    y: entity.position.y + Math.random() * entity.size.height
                },
                size: { width: size, height: size },
                velocity: { 
                    x: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min, 
                    y: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min
                },
                life: life,
                maxLife: life,
                color,
            });
        }
        return newParticles;
    }

    private createDiveTrailParticle(entity: Alien): Particle {
        const particleConfig = gameConfig.particles!;
        const colors = particleConfig.colors;
        const props = particleConfig.diveTrail;
        const size = Math.random() * (props.size.max - props.size.min) + props.size.min;
        const life = Math.random() * (props.life.max - props.life.min) + props.life.min;
        return {
            id: `particle_${entity.id}_${Date.now()}`,
            position: { x: entity.position.x + entity.size.width / 2, y: entity.position.y + entity.size.height / 2 },
            size: { width: size, height: size },
            velocity: { 
                x: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min, 
                y: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min 
            },
            life: life, maxLife: life, color: entity.type === 'swooper' ? colors.swooper : colors.standard,
        };
    }

    private createBossHitExplosion(boss: Boss): Particle[] {
        const newParticles: Particle[] = [];
        const particleConfig = gameConfig.particles!;
        const props = particleConfig.bossHit;
        for (let i = 0; i < props.count; i++) {
             const size = Math.random() * (props.size.max - props.size.min) + props.size.min;
             const life = Math.random() * (props.life.max - props.life.min) + props.life.min;
             newParticles.push({
                id: `particle_boss_hit_${i}_${Date.now()}`,
                position: { 
                    x: boss.position.x + Math.random() * boss.size.width,
                    y: boss.position.y + Math.random() * boss.size.height,
                },
                size: { width: size, height: size },
                velocity: {
                    x: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min,
                    y: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min,
                },
                life, maxLife: life, color: particleConfig.colors.bossHit
             });
        }
        return newParticles;
    }

    private createBossDefeatExplosion(boss: Boss): Particle[] {
        const newParticles: Particle[] = [];
        const particleConfig = gameConfig.particles!;
        const props = particleConfig.bossDefeat;
        const colors = particleConfig.colors.bossDefeat;
        for (let i = 0; i < props.count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min;
            const size = Math.random() * (props.size.max - props.size.min) + props.size.min;
            const life = Math.random() * (props.life.max - props.life.min) + props.life.min;

            newParticles.push({
                id: `boss_explode_${i}_${Date.now()}`,
                position: {
                    x: boss.position.x + boss.size.width / 2,
                    y: boss.position.y + boss.size.height / 2
                },
                size: { width: size, height: size },
                velocity: { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed },
                life: life,
                maxLife: life,
                color: colors[Math.floor(Math.random() * colors.length)],
            });
        }
        return newParticles;
    }
}