import type { Particle, Alien, Boss, Vector, Size } from '../types';
import { gameConfig } from '../src/config';
import type { ObjectPool } from '../src/engine/objectPool';

type ParticleRequest = 
    | { type: 'alien_explosion', entity: Alien }
    | { type: 'dive_trail', entity: Alien }
    | { type: 'boss_hit', entity: Boss }
    | { type: 'boss_defeat', entity: Boss }
    | { type: 'tank_hit_spark', entity: Alien };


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
    
    public requestTankHitSpark(entity: Alien): void {
        this.queue.push({ type: 'tank_hit_spark', entity: { ...entity, position: { ...entity.position }} });
    }

    public update(delta: number, particlePool: ObjectPool<Particle>): void {
        const particleConfig = gameConfig.particles!;
        const timeBudget = particleConfig.timeBudgetPerFrameMs;
        const startTime = performance.now();

        while (this.queue.length > 0) {
            // Process the next request in the queue.
            const request = this.queue.shift();
            if (!request) break;

            switch (request.type) {
                case 'alien_explosion': {
                    const count = request.entity.type === 'minion' ? particleConfig.alienExplosion.minionCount : particleConfig.alienExplosion.count;
                    this.createPixelExplosion(request.entity, count, particlePool);
                    break;
                }
                case 'dive_trail': {
                    this.createDiveTrailParticle(request.entity, particlePool);
                    break;
                }
                case 'boss_hit': {
                    this.createBossHitExplosion(request.entity, particlePool);
                    break;
                }
                case 'boss_defeat': {
                    this.createBossDefeatExplosion(request.entity, particlePool);
                    break;
                }
                 case 'tank_hit_spark': {
                    this.createTankHitSpark(request.entity, particlePool);
                    break;
                }
            }

            // After processing, check if the time budget for this frame has been exceeded.
            if (performance.now() - startTime > timeBudget) {
                // If so, break the loop. Remaining items will be processed next frame.
                break;
            }
        }
    }

    public clear(): void {
        this.queue = [];
    }

    // --- Particle Creation Logic ---

    private createPixelExplosion(entity: Alien, count: number, particlePool: ObjectPool<Particle>): void {
        const particleConfig = gameConfig.particles!;
        const colors = particleConfig.colors;
        const color = (colors as Record<string, string>)[entity.type] || colors.standard;
        const props = particleConfig.alienExplosion;

        for (let i = 0; i < count; i++) {
            const particle = particlePool.get();
            if (!particle) continue;

            const size = Math.random() * (props.size.max - props.size.min) + props.size.min;
            const life = Math.random() * (props.life.max - props.life.min) + props.life.min;
            
            particle.position = { 
                x: entity.position.x + Math.random() * entity.size.width,
                y: entity.position.y + Math.random() * entity.size.height
            };
            particle.size = { width: size, height: size };
            particle.velocity = { 
                x: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min, 
                y: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min
            };
            particle.life = life;
            particle.maxLife = life;
            particle.color = color;
        }
    }

    private createDiveTrailParticle(entity: Alien, particlePool: ObjectPool<Particle>): void {
        const particle = particlePool.get();
        if (!particle) return;

        const particleConfig = gameConfig.particles!;
        const colors = particleConfig.colors;
        const props = particleConfig.diveTrail;
        const size = Math.random() * (props.size.max - props.size.min) + props.size.min;
        const life = Math.random() * (props.life.max - props.life.min) + props.life.min;
        
        particle.position = { x: entity.position.x + entity.size.width / 2, y: entity.position.y + entity.size.height / 2 };
        particle.size = { width: size, height: size };
        particle.velocity = { 
            x: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min, 
            y: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min 
        };
        particle.life = life;
        particle.maxLife = life;
        particle.color = (colors as Record<string, string>)[entity.type] || colors.standard;
    }

    private createBossHitExplosion(boss: Boss, particlePool: ObjectPool<Particle>): void {
        const particleConfig = gameConfig.particles!;
        const props = particleConfig.bossHit;
        for (let i = 0; i < props.count; i++) {
             const particle = particlePool.get();
             if (!particle) continue;

             const size = Math.random() * (props.size.max - props.size.min) + props.size.min;
             const life = Math.random() * (props.life.max - props.life.min) + props.life.min;
             
             particle.position = { 
                x: boss.position.x + Math.random() * boss.size.width,
                y: boss.position.y + Math.random() * boss.size.height,
             };
             particle.size = { width: size, height: size };
             particle.velocity = {
                x: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min,
                y: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min,
             };
             particle.life = life;
             particle.maxLife = life;
             particle.color = particleConfig.colors.bossHit;
        }
    }
    
    private createTankHitSpark(entity: Alien, particlePool: ObjectPool<Particle>): void {
        const particleConfig = gameConfig.particles!;
        const props = particleConfig.tankHit;
        const color = particleConfig.colors.tankHit;

        for (let i = 0; i < props.count; i++) {
            const particle = particlePool.get();
            if (!particle) continue;

            const size = Math.random() * (props.size.max - props.size.min) + props.size.min;
            const life = Math.random() * (props.life.max - props.life.min) + props.life.min;
            
            particle.position = { 
                x: entity.position.x + Math.random() * entity.size.width,
                y: entity.position.y + Math.random() * entity.size.height
            };
            particle.size = { width: size, height: size };
            particle.velocity = { 
                x: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min, 
                y: Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min
            };
            particle.life = life;
            particle.maxLife = life;
            particle.color = color;
        }
    }

    private createBossDefeatExplosion(boss: Boss, particlePool: ObjectPool<Particle>): void {
        const particleConfig = gameConfig.particles!;
        const props = particleConfig.bossDefeat;
        const colors = particleConfig.colors.bossDefeat;
        for (let i = 0; i < props.count; i++) {
            const particle = particlePool.get();
            if (!particle) continue;
            
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * (props.velocity.max - props.velocity.min) + props.velocity.min;
            const size = Math.random() * (props.size.max - props.size.min) + props.size.min;
            const life = Math.random() * (props.life.max - props.life.min) + props.life.min;

            particle.position = {
                x: boss.position.x + boss.size.width / 2,
                y: boss.position.y + boss.size.height / 2
            };
            particle.size = { width: size, height: size };
            particle.velocity = { x: Math.cos(angle) * speed, y: Math.sin(angle) * speed };
            particle.life = life;
            particle.maxLife = life;
            particle.color = colors[Math.floor(Math.random() * colors.length)];
        }
    }
}