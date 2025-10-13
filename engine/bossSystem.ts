import type { GameEngineState, Boss, Alien, Particle, Bullet } from '../types';
import type { ParticleSpawner } from './spawnerSystem';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';
import { gameConfig } from '../src/config';

export function setupBossSystem(level: number): Boss {
    const bossConfig = gameConfig.boss!;
    const gameplayConfig = gameConfig.gameplay!;
    const encounterCount = Math.floor(level / gameplayConfig.bossLevelInterval);
    const health = bossConfig.baseHealth + (encounterCount - 1) * bossConfig.healthScalingPerEncounter;

    return {
        id: `boss_${level}`,
        position: { x: GAME_WIDTH / 2 - bossConfig.size.width / 2, y: -bossConfig.size.height },
        size: { ...bossConfig.size },
        velocity: { x: 0, y: bossConfig.enterSpeed },
        health: health,
        maxHealth: health,
        phase: 'entering',
        actionTimer: bossConfig.initialActionTimer,
        isHit: false,
        hitTimer: 0,
        
        defeatedPhase: 'waiting',
        defeatedTimer: 0,
        
        isChargingDash: false,
        isDashing: false,
        dashChargeTimer: 0,
        dashDurationTimer: 0,
        dashCooldownTimer: bossConfig.dash.cooldown,

        sweepAngle: 0,
        sweepDirection: 1,
        sweepProjectileCount: 0,
    };
}

// --- ATTACK PATTERN HELPERS ---

function fireSweepingBarrage(state: GameEngineState, delta: number) {
    const { boss } = state;
    if (!boss) return;

    const bossConfig = gameConfig.boss!;
    const attackConfig = bossConfig.attacks.sweep;

    boss.actionTimer -= delta;
    if (boss.actionTimer <= 0) {
        boss.actionTimer = attackConfig.interval;
        
        const angle = boss.sweepAngle * (Math.PI / 180);
        const speed = gameConfig.bullets!.player.speed * attackConfig.bulletSpeedMod;
        state.alienBullets.push(createBossBullet(boss, { x: Math.sin(angle) * speed, y: Math.cos(angle) * speed }));
        
        boss.sweepAngle += attackConfig.angleStep * boss.sweepDirection;
        if (boss.sweepAngle > attackConfig.maxAngle || boss.sweepAngle < -attackConfig.maxAngle) {
            boss.sweepDirection *= -1;
        }
    }
}

function firePredictiveVolley(state: GameEngineState, delta: number) {
    const { boss, player } = state;
    if (!boss) return;
    
    const bossConfig = gameConfig.boss!;
    const attackConfig = bossConfig.attacks.predictive;

    boss.actionTimer -= delta;
    if (boss.actionTimer <= 0) {
        boss.actionTimer = attackConfig.interval;

        // Predict player's future position
        const timeToImpact = (player.position.y - (boss.position.y + boss.size.height)) / (gameConfig.bullets!.player.speed * attackConfig.bulletSpeedMod);
        const predictedPlayerX = player.position.x + player.velocity.x * timeToImpact;
        
        const targetPos = { x: predictedPlayerX + player.size.width / 2, y: player.position.y };
        
        boss.predictiveVolley = {
            shotsFired: 0,
            targetPos: targetPos,
            cooldown: 0,
        };
    }
    
    if (boss.predictiveVolley) {
        boss.predictiveVolley.cooldown -= delta;
        if (boss.predictiveVolley.cooldown <= 0) {
            const startPos = { x: boss.position.x + boss.size.width / 2, y: boss.position.y + boss.size.height };
            const dx = boss.predictiveVolley.targetPos.x - startPos.x;
            const dy = boss.predictiveVolley.targetPos.y - startPos.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const speed = gameConfig.bullets!.player.speed * attackConfig.bulletSpeedMod;
            const velocity = dist > 0 ? { x: (dx / dist) * speed, y: (dy / dist) * speed } : { x: 0, y: speed };
            
            state.alienBullets.push(createBossBullet(boss, velocity));
            
            boss.predictiveVolley.shotsFired++;
            boss.predictiveVolley.cooldown = attackConfig.shotDelay;
            
            if (boss.predictiveVolley.shotsFired >= attackConfig.volleySize) {
                boss.predictiveVolley = undefined;
            }
        }
    }
}

function fireTargetedVolley(state: GameEngineState, delta: number) {
    const { boss, player } = state;
    if (!boss) return;
    
    const bossConfig = gameConfig.boss!;
    const attackConfig = bossConfig.attacks.targeted;

    boss.actionTimer -= delta;
    if (boss.actionTimer <= 0) {
        boss.actionTimer = attackConfig.interval;

        // Target player's current position directly
        const targetPos = { x: player.position.x + player.size.width / 2, y: player.position.y };
        
        boss.targetedVolley = {
            shotsFired: 0,
            targetPos: targetPos,
            cooldown: 0,
        };
    }
    
    if (boss.targetedVolley) {
        boss.targetedVolley.cooldown -= delta;
        if (boss.targetedVolley.cooldown <= 0) {
            const startPos = { x: boss.position.x + boss.size.width / 2, y: boss.position.y + boss.size.height };
            const dx = boss.targetedVolley.targetPos.x - startPos.x;
            const dy = boss.targetedVolley.targetPos.y - startPos.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const speed = gameConfig.bullets!.player.speed * attackConfig.bulletSpeedMod;
            const velocity = dist > 0 ? { x: (dx / dist) * speed, y: (dy / dist) * speed } : { x: 0, y: speed };
            
            state.alienBullets.push(createBossBullet(boss, velocity));
            
            boss.targetedVolley.shotsFired++;
            boss.targetedVolley.cooldown = attackConfig.shotDelay;
            
            if (boss.targetedVolley.shotsFired >= attackConfig.volleySize) {
                boss.targetedVolley = undefined;
            }
        }
    }
}

function spawnMinions(state: GameEngineState, delta: number) {
    const { boss } = state;
    if (!boss) return;

    const minionConfig = gameConfig.boss!.minions;

    boss.actionTimer -= delta;
    if (boss.actionTimer <= 0) {
        for (let i = 0; i < minionConfig.spawnCount; i++) {
            state.aliens.push(createBossMinion(boss));
        }
        boss.actionTimer = minionConfig.spawnInterval;
    }
}


// --- MAIN UPDATE SYSTEM ---

export function updateBossSystem(
    state: GameEngineState,
    delta: number,
    deltaMultiplier: number,
    particleSpawner: ParticleSpawner
): void {
    const { boss, player } = state;
    if (!boss) return;
    
    const bossConfig = gameConfig.boss!;
    const gameplayConfig = gameConfig.gameplay!;

    // Handle defeat sequence first
    if (boss.defeatedPhase !== 'waiting') {
        if (boss.defeatedPhase === 'dying') {
            boss.defeatedTimer -= delta;
            if (boss.defeatedTimer > 0) {
                 if(Math.random() < bossConfig.dyingParticleChance) {
                    particleSpawner.requestBossHit(boss);
                 }
            } else {
                particleSpawner.requestBossDefeat(boss);
                boss.finalExplosionTriggered = true;
                boss.defeatedPhase = 'finished';
            }
        }
        return;
    }

    // Hit animation timer
    if (boss.isHit) {
        boss.hitTimer -= delta;
        if (boss.hitTimer <= 0) boss.isHit = false;
    }

    // Check for defeat
    if (boss.health <= 0) {
        boss.defeatedPhase = 'dying';
        boss.defeatedTimer = bossConfig.defeatedDurationDying;
        state.aliens = state.aliens.filter(a => a.type !== 'minion'); // Clear minions
        state.alienBullets = state.alienBullets.filter(b => b.owner !== 'boss'); // Clear boss bullets
        return;
    }

    // Update health-based phase
    const healthRatio = boss.health / boss.maxHealth;
    let currentPhase: 'phase1' | 'phase2' | 'phase3';
    if (healthRatio > bossConfig.phase2HealthThreshold) currentPhase = 'phase1';
    else if (healthRatio > bossConfig.phase3HealthThreshold) currentPhase = 'phase2';
    else currentPhase = 'phase3';


    // Boss State Machine
    switch (boss.phase) {
        case 'entering':
            boss.position.y += bossConfig.enterSpeed * deltaMultiplier;
            if (boss.position.y >= bossConfig.enterY) {
                boss.position.y = bossConfig.enterY;
                boss.phase = currentPhase;
                boss.velocity.x = bossConfig.speed;
            }
            break;

        case 'phase1':
        case 'phase2':
        case 'phase3':
            // Standard patrol movement
            boss.position.x += boss.velocity.x * deltaMultiplier;
            if (boss.position.x <= 0 || boss.position.x + boss.size.width >= GAME_WIDTH) {
                boss.velocity.x *= -1;
            }

            // Dash attack logic
            boss.dashCooldownTimer -= delta;
            if (boss.dashCooldownTimer <= 0 && Math.random() < bossConfig.dash.chance) {
                boss.phase = 'dashing';
                boss.isChargingDash = true;
                boss.dashChargeTimer = bossConfig.dash.chargeDuration;
                break;
            }

            // Phase-based attack logic
            if(boss.phase !== currentPhase) { // Transition to new phase if health changed
                boss.phase = currentPhase;
                boss.actionTimer = bossConfig.phaseTransitionPause; // brief pause before new pattern
            }
            
            switch (boss.phase) {
                case 'phase1': fireSweepingBarrage(state, delta); break;
                case 'phase2': firePredictiveVolley(state, delta); break;
                case 'phase3':
                    // Overlapping threats
                    fireTargetedVolley(state, delta);
                    spawnMinions(state, delta);
                    break;
            }
            break;
            
        case 'dashing':
            if (boss.isChargingDash) {
                // Continue horizontal movement while charging
                boss.position.x += boss.velocity.x * deltaMultiplier;
                if (boss.position.x <= 0 || boss.position.x + boss.size.width >= GAME_WIDTH) {
                    boss.velocity.x *= -1;
                }

                boss.dashChargeTimer -= delta;
                if (boss.dashChargeTimer <= 0) {
                    boss.isChargingDash = false;
                    boss.isDashing = true;
                    
                    const targetX = player.position.x + player.size.width / 2;
                    const targetY = GAME_HEIGHT;
                    const dx = targetX - (boss.position.x + boss.size.width / 2);
                    const dy = targetY - (boss.position.y + boss.size.height / 2);
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    const dashSpeed = bossConfig.speed * bossConfig.dash.speedMultiplier;
                    boss.velocity = (dist > 0) 
                        ? { x: (dx / dist) * dashSpeed, y: (dy / dist) * dashSpeed }
                        : { x: 0, y: dashSpeed };
                    boss.dashDurationTimer = bossConfig.dash.duration;
                }
            } else if (boss.isDashing) {
                boss.dashDurationTimer -= delta;
                boss.position.x += boss.velocity.x * deltaMultiplier;
                boss.position.y += boss.velocity.y * deltaMultiplier;

                // Boundary checks during dash
                if (boss.position.x < 0 || boss.position.x + boss.size.width > GAME_WIDTH || 
                    boss.position.y < 0 || boss.position.y + boss.size.height > GAME_HEIGHT) {
                    boss.dashDurationTimer = 0; // End dash if it hits a boundary
                }

                if (boss.dashDurationTimer <= 0) {
                    boss.isDashing = false;
                    boss.phase = 'returning';
                    boss.velocity.x = bossConfig.speed * (boss.position.x < GAME_WIDTH / 2 ? 1 : -1);
                }
            }
            break;
        
        case 'returning':
            const targetY = bossConfig.enterY;
            boss.position.x += boss.velocity.x * deltaMultiplier;
            if (boss.position.x <= 0 || boss.position.x + boss.size.width >= GAME_WIDTH) {
                boss.velocity.x *= -1;
            }
            
            const dy = targetY - boss.position.y;
            const returnSpeed = ((bossConfig.speed * bossConfig.dash.speedMultiplier) / bossConfig.returning.speedDivisor) * deltaMultiplier;
            
            if (Math.abs(dy) < returnSpeed) {
                boss.position.y = targetY;
                boss.velocity.y = 0;
                boss.phase = currentPhase; // Return to the correct phase for its health
                boss.actionTimer = bossConfig.returning.cooldown;
                boss.dashCooldownTimer = bossConfig.dash.cooldown; // Reset dash cooldown
            } else {
                boss.position.y += Math.sign(dy) * returnSpeed;
            }
            break;
    }
}

// --- UTILITY FUNCTIONS ---

function createBossMinion(boss: Boss): Alien {
    const alienConfig = gameConfig.aliens!;
    const minionConfig = gameConfig.boss!.minions;
    return {
        id: `minion_${Date.now()}_${Math.random()}`,
        position: { x: boss.position.x + Math.random() * boss.size.width, y: boss.position.y + boss.size.height },
        size: { width: alienConfig.size.width * minionConfig.scale, height: alienConfig.size.height * minionConfig.scale },
        velocity: { x: 0, y: minionConfig.driftSpeed },
        type: 'minion',
        health: 1,
        status: 'alive',
        initialFormationPosition: { x: 0, y: 0 },
        isReturning: false,
        diveParams: { type: 'targeted', delay: minionConfig.diveDelay }
    };
}

function createBossBullet(boss: Boss, velocity: { x: number, y: number }): Bullet {
    const bossBulletConfig = gameConfig.bullets!.boss;
     return {
        id: `bbullet_${Date.now()}_${Math.random()}`,
        owner: 'boss',
        position: { x: boss.position.x + boss.size.width / 2 - bossBulletConfig.size.width / 2, y: boss.position.y + boss.size.height },
        size: { ...bossBulletConfig.size },
        velocity: velocity,
    };
}