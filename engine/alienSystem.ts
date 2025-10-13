import type { Alien, GameEngineState, Particle, DevSettings } from '../types';
import type { ParticleSpawner } from './spawnerSystem';
import { GAME_WIDTH, GAME_HEIGHT } from '../constants';
import { gameConfig } from '../src/config';

// --- MAIN SYSTEMS ---

export function setupLevelSystem(pattern: string, difficulty: GameEngineState['difficulty']): Alien[] {
    const aliens: Alien[] = [];
    const config = gameConfig.aliens!;
    const aliensPerRow = config.formation.cols;
    const numRows = config.formation.rows;
    const horizontalPadding = (GAME_WIDTH - (aliensPerRow * config.size.width) - ((aliensPerRow - 1) * config.formation.spacing.x)) / 2;
    const verticalPadding = config.formation.paddingTop;

    for (let row = 0; row < numRows; row++) {
        for (let col = 0; col < aliensPerRow; col++) {
            const id = `alien_${row}_${col}_${Date.now()}`;
            const initialPos = { x: horizontalPadding + col * (config.size.width + config.formation.spacing.x), y: verticalPadding + row * (config.size.height + config.formation.spacing.y) };
            
            let type: Alien['type'] = 'standard';
            
            // Determine alien type based on the selected pattern
            switch(pattern) {
                case "standardGrid":
                     type = row < config.formation.swooperRows ? 'swooper' : 'standard';
                     break;
                case "vShape":
                    if (col === Math.floor(aliensPerRow / 2) - row || col === Math.ceil(aliensPerRow / 2) + row -1) {
                         type = 'swooper';
                    }
                    break;
                case "checkerboard":
                     type = (row + col) % 2 === 0 ? 'swooper' : 'standard';
                     break;
                case "swooperFront":
                     type = row === 0 ? 'swooper' : 'standard';
                     break;
                case "alternatingRows":
                     type = row % 2 === 0 ? 'swooper' : 'standard';
                     break;
                default:
                    // Default to standard grid if pattern is unknown
                    type = row < config.formation.swooperRows ? 'swooper' : 'standard';
                    break;
            }

            aliens.push({
                id,
                position: { ...initialPos },
                size: { width: config.size.width, height: config.size.height },
                velocity: { x: 0, y: 0 },
                type,
                health: 1,
                status: 'alive',
                initialFormationPosition: { ...initialPos },
                isReturning: false,
            });
        }
    }
    return aliens;
}

export function updateAliensSystem(
    state: GameEngineState,
    delta: number,
    deltaMultiplier: number,
    particleSpawner: ParticleSpawner,
    devSettings: DevSettings
): void {
    const { aliens, formation, difficulty, level, isChallengeLevel, player, status } = state;
    const config = gameConfig.aliens!;
    
    // Handle minion logic (mostly for boss battle) - this runs even if swarm is paused for boss spawns
    for (let i = aliens.length - 1; i >= 0; i--) {
        const alien = aliens[i];
        if (alien.type === 'minion') {
            if (alien.status === 'dying') {
                 alien.hitTimer! -= delta;
                if (alien.hitTimer! <= 0) {
                    particleSpawner.requestAlienExplosion(alien);
                    aliens.splice(i, 1);
                }
                continue;
            }

            if (alien.diveParams?.type === 'targeted') {
                if (alien.diveParams.delay && alien.diveParams.delay > 0) {
                    alien.diveParams.delay -= delta;
                    alien.position.y += alien.velocity.y * deltaMultiplier; // Drift downwards slowly
                } else {
                    // One-time calculation after delay
                    if (!alien.diveParams.targetReached) {
                        const startPos = alien.position;
                        const targetPos = { x: player.position.x + player.size.width / 2, y: GAME_HEIGHT + alien.size.height };
                        const dx = targetPos.x - startPos.x;
                        const dy = targetPos.y - startPos.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        const speed = config.diving.speeds.minion;
                        alien.velocity = dist > 0 ? { x: (dx / dist) * speed, y: (dy / dist) * speed } : { x: 0, y: speed };
                        alien.diveParams.targetReached = true;
                    }
                    alien.position.x += alien.velocity.x * deltaMultiplier;
                    alien.position.y += alien.velocity.y * deltaMultiplier;
                }
                 if (alien.position.y > GAME_HEIGHT || alien.position.x < -alien.size.width || alien.position.x > GAME_WIDTH) {
                    aliens.splice(i, 1);
                }
            }
        }
    }
    
    // DEV: Pause alien logic if flag is set
    if (devSettings.isSwarmPaused) {
        // Still need to process dying aliens so they disappear correctly
        for (let i = aliens.length - 1; i >= 0; i--) {
            const alien = aliens[i];
            if (alien.status === 'dying') {
                alien.hitTimer! -= delta;
                if (alien.hitTimer! <= 0) {
                    particleSpawner.requestAlienExplosion(alien);
                    aliens.splice(i, 1);
                }
            }
        }
        return;
    }
    
    const progressToMaxSpeed = 1 - (1 / (level * config.diving.speedCurveFactor + 1));
    const bonusSpeed = devSettings.diveSpeedMaxBonus * progressToMaxSpeed;

    
    if (status === 'bossBattle') {
        return; // Only process minions during boss battle
    }

    // Read from dev settings
    const { alienFormationSpeed, alienDiveChance } = devSettings;
    formation.dx = Math.sign(formation.dx) * alienFormationSpeed;

    const formationAliens = aliens.filter(a => a.status === 'alive' && !a.isReturning && a.type !== 'minion');
    if (formationAliens.length > 0) {
        let minX = Infinity, maxX = -Infinity;
        formationAliens.forEach(alien => {
            const alienX = formation.x + alien.initialFormationPosition.x;
            minX = Math.min(minX, alienX);
            maxX = Math.max(maxX, alienX + alien.size.width);
        });

        if ((formation.dx > 0 && maxX + formation.dx * deltaMultiplier >= GAME_WIDTH) || (formation.dx < 0 && minX + formation.dx * deltaMultiplier <= 0)) {
            formation.dx *= -1;
            formation.y += config.formation.spacing.y;
        }
        formation.x += formation.dx * deltaMultiplier;
    }

    for (let i = aliens.length - 1; i >= 0; i--) {
        const alien = aliens[i];

        if (alien.type === 'minion') continue;

        if (alien.status === 'dying') {
            alien.hitTimer! -= delta;
            if (alien.hitTimer! <= 0) {
                particleSpawner.requestAlienExplosion(alien);
                aliens.splice(i, 1);
            }
            continue;
        }

        if (alien.isReturning) {
            const targetX = formation.x + alien.initialFormationPosition.x;
            const targetY = formation.y + alien.initialFormationPosition.y;
            const dx = targetX - alien.position.x;
            const dy = targetY - alien.position.y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            const returnSpeed = (config.diving.returnSpeedMultiplier + bonusSpeed) * deltaMultiplier;

            if (dist < returnSpeed) {
                alien.isReturning = false;
                alien.status = 'alive';
            } else {
                alien.position.x += (dx / dist) * returnSpeed;
                alien.position.y += (dy / dist) * returnSpeed;
            }
        } else if (alien.status === 'diving') {
            if (alien.diveParams?.type === 'targeted') {
                alien.position.x += alien.velocity.x * deltaMultiplier;
                alien.position.y += alien.velocity.y * deltaMultiplier;
            } else if (alien.diveParams?.type === 'arcade') {
                const dp = alien.diveParams;
                const progress = (alien.position.y - dp.startY!) / (GAME_HEIGHT - dp.startY!);
                const baseDiveSpeed = difficulty === 'easy' ? devSettings.diveSpeedArcadeEasy : difficulty === 'medium' ? devSettings.diveSpeedArcadeMedium : devSettings.diveSpeedArcadeHard;
                alien.position.x += (Math.sin(progress * Math.PI * dp.frequency!) * dp.amplitude!) * deltaMultiplier;
                alien.position.y += (baseDiveSpeed + bonusSpeed) * deltaMultiplier;
            }
            
            if (Math.random() < config.diving.diveTrailParticleChance) {
                particleSpawner.requestDiveTrail(alien);
            }

            if (alien.position.y > GAME_HEIGHT) {
                alien.isReturning = true;
                alien.position.y = -alien.size.height;
            }
        } else { 
            alien.position.x = formation.x + alien.initialFormationPosition.x;
            alien.position.y = formation.y + alien.initialFormationPosition.y;
        }
    }

    const maxDivers = isChallengeLevel ? devSettings.maxSimultaneousDiversChallenge : devSettings.maxSimultaneousDiversNormal;
    const currentDiversCount = aliens.filter(a => a.status === 'diving').length;

    if (currentDiversCount < maxDivers) {
        const canDiveAliens = aliens.filter(a => a.status === 'alive' && !a.isReturning);
        if (canDiveAliens.length > 0) {
            const initialAlienCount = config.formation.rows * config.formation.cols;
            const remainingAliensRatio = Math.max(config.diving.minDivePressureRatio, aliens.filter(a => a.type !== 'minion').length / initialAlienCount);
            
            const diveChanceMultiplier = 1 + config.diving.pressureMultiplier * (1 - remainingAliensRatio);
            const dynamicDiveChance = alienDiveChance * diveChanceMultiplier;

            if (Math.random() < dynamicDiveChance) {
                const canOnlySwoopersDive = !isChallengeLevel;
                const potentialDivers = canOnlySwoopersDive ? canDiveAliens.filter(a => a.type === 'swooper') : canDiveAliens;

                if (potentialDivers.length > 0) {
                    const diver = potentialDivers[Math.floor(Math.random() * potentialDivers.length)];
                    diver.status = 'diving';
                    if (isChallengeLevel) {
                        diver.diveParams = { type: 'targeted' };
                        const startPos = diver.position;
                        const targetPos = { x: player.position.x + player.size.width / 2, y: GAME_HEIGHT + config.size.height };
                        const dx = targetPos.x - startPos.x;
                        const dy = targetPos.y - startPos.y;
                        const dist = Math.sqrt(dx * dx + dy * dy);
                        const baseTargetedDiveSpeed = difficulty === 'easy' ? devSettings.diveSpeedTargetedEasy : difficulty === 'medium' ? devSettings.diveSpeedTargetedMedium : devSettings.diveSpeedTargetedHard;
                        const targetedDiveSpeed = baseTargetedDiveSpeed + bonusSpeed;
                        diver.velocity = (dist > 0) 
                            ? { x: (dx / dist) * targetedDiveSpeed, y: (dy / dist) * targetedDiveSpeed }
                            : { x: 0, y: targetedDiveSpeed };
                    } else {
                        const { arcadeDiveAmplitude, arcadeDiveFrequency } = devSettings;
                        diver.diveParams = { type: 'arcade', amplitude: arcadeDiveAmplitude, frequency: arcadeDiveFrequency, startY: diver.position.y };
                    }
                }
            }
        }
    }
}