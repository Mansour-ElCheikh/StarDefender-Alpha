import type { Alien, GameEngineState, Particle, DevSettings, AlienManifestItem } from '../types';
import type { ParticleSpawner } from './spawnerSystem';
import { gameConfig, getLevelDesign } from '../src/config';

function getAlienTypeForPattern(pattern: string, row: number, col: number, aliensPerRow: number): Alien['type'] {
    switch(pattern) {
        case "standardGrid":
             return row < gameConfig.aliens!.formation.swooperRows ? 'swooper' : 'standard';
        case "vShape":
            return (col === Math.floor(aliensPerRow / 2) - row || col === Math.ceil(aliensPerRow / 2) + row -1) ? 'swooper' : 'standard';
        case "checkerboard":
             return (row + col) % 2 === 0 ? 'swooper' : 'standard';
        case "swooperFront":
             return row === 0 ? 'swooper' : 'standard';
        case "alternatingRows":
             return row % 2 === 0 ? 'swooper' : 'standard';
        case "beamerIntro":
            if (row === 0 && (col === 0 || col === aliensPerRow - 1)) return 'beamer';
            return row === 0 ? 'swooper' : 'standard';
        case "beamerWall":
            return row === 0 ? 'beamer' : 'swooper';
        case "beamerAndSwoopers":
            if (row === 0 || row === 1) return 'swooper';
            if (row === 2) return 'beamer';
            return 'standard';
        case "tankIntro":
            return row === 2 ? 'tank' : 'standard';
        case "disruptorIntro":
            if (row === 0 && (col === 2 || col === aliensPerRow - 3)) return 'disruptor';
            return row < 2 ? 'swooper' : 'standard';
        case "tanksAndSwoopers":
            if (row === 1) return 'tank';
            return 'swooper';
        case "disruptorsAndStandards":
            if (row === 0) return 'disruptor';
            return 'standard';
        case "tankWall":
            if (row === 2 || row === 3) return 'tank';
            return 'swooper';
        case "allStars":
            if (row === 3) return 'tank';
            if (row === 1) return 'beamer';
            if (row === 2) return 'disruptor';
            return (col % 2 === 0) ? 'swooper' : 'standard';
        case "challengeMix":
        case "challengeWithBeamers":
            if (row === 0 && (col % 3 === 0)) return 'beamer';
            if (row === 1 && (col % 4 === 1)) return 'disruptor';
            if (row === 2 && (col % 4 === 2)) return 'tank';
            return row % 2 === 0 ? 'swooper' : 'standard';
        default:
            return row < gameConfig.aliens!.formation.swooperRows ? 'swooper' : 'standard';
    }
}


export function generateManifestChunk(state: GameEngineState): void {
    const generator = state.manifestGenerator;
    if (!generator || generator.isComplete) return;

    const config = gameConfig.aliens!;
    const engineConfig = gameConfig.engine!;
    const aliensPerRow = config.formation.cols;
    const numRows = config.formation.rows;
    const horizontalPadding = (engineConfig.gameWidth - (aliensPerRow * config.size.width) - ((aliensPerRow - 1) * config.formation.spacing.x)) / 2;
    const verticalPadding = config.formation.paddingTop;
    const manifestItemPool = state.pools.alienManifestItems;

    const row = generator.currentRow;
    for (let col = 0; col < aliensPerRow; col++) {
        const initialPos = { x: horizontalPadding + col * (config.size.width + config.formation.spacing.x), y: verticalPadding + row * (config.size.height + config.formation.spacing.y) };
        const type = getAlienTypeForPattern(generator.pattern, row, col, aliensPerRow);

        const manifestItem = manifestItemPool.get();
        if (manifestItem) {
            manifestItem.initialFormationPosition = initialPos;
            manifestItem.type = type;
            state.alienManifest.push(manifestItem);
        }
    }

    generator.currentRow++;
    if (generator.currentRow >= numRows) {
        generator.isComplete = true;
    }
}


export function updateAliensSystem(
    state: GameEngineState,
    delta: number,
    deltaMultiplier: number,
    particleSpawner: ParticleSpawner,
    devSettings: DevSettings
): void {
    const { formation, difficulty, level, isChallengeLevel, player, status, pools } = state;
    const { aliens: alienPool, disruptorOrbs: disruptorOrbPool, powerUps: powerUpPool } = pools;
    const { gameWidth, gameHeight } = gameConfig.engine!;
    const activeAliens = alienPool.getActiveObjects();
    const config = gameConfig.aliens!;
    
    // Handle minion logic (mostly for boss battle) - this runs even if swarm is paused for boss spawns
    for (const alien of activeAliens) {
        if (alien.type === 'minion') {
            if (alien.status === 'dying') {
                 alien.hitTimer! -= delta;
                if (alien.hitTimer! <= 0) {
                    particleSpawner.requestAlienExplosion(alien);
                    alienPool.release(alien);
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
                        const targetPos = { x: player.position.x + player.size.width / 2, y: gameHeight + alien.size.height };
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
                 if (alien.position.y > gameHeight || alien.position.x < -alien.size.width || alien.position.x > gameWidth) {
                    alienPool.release(alien);
                }
            }
        }
    }
    
    // DEV: Pause alien logic if flag is set, or if game is in getReady state
    if (devSettings.isSwarmPaused || status === 'getReady') {
        // Still need to process dying aliens so they disappear correctly
        for (const alien of activeAliens) {
            if (alien.status === 'dying') {
                alien.hitTimer! -= delta;
                if (alien.hitTimer! <= 0) {
                    particleSpawner.requestAlienExplosion(alien);
                    alienPool.release(alien);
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
    const finalRushActive = state.finalRushTriggeredInLevel;
    const formationSpeedMultiplier = finalRushActive ? config.diving.finalRushSpeedMultiplier : 1;
    formation.dx = Math.sign(formation.dx) * alienFormationSpeed * formationSpeedMultiplier;

    const formationAliens = activeAliens.filter(a => a.status === 'alive' && !a.isReturning && a.type !== 'minion');
    let lowestY = 0;
    if (formationAliens.length > 0) {
        let minX = Infinity, maxX = -Infinity;
        formationAliens.forEach(alien => {
            const alienX = formation.x + alien.initialFormationPosition.x;
            const alienY = formation.y + alien.initialFormationPosition.y + alien.size.height;
            if (alienY > lowestY) lowestY = alienY;
            minX = Math.min(minX, alienX);
            maxX = Math.max(maxX, alienX + alien.size.width);
        });

        if ((formation.dx > 0 && maxX + formation.dx * deltaMultiplier >= gameWidth) || (formation.dx < 0 && minX + formation.dx * deltaMultiplier <= 0)) {
            formation.dx *= -1;
            formation.y += config.formation.spacing.y;
        }
        formation.x += formation.dx * deltaMultiplier;
    }

    const attackingBeamersCount = activeAliens.filter(a => a.status === 'attacking').length;

    for (const alien of activeAliens) {
        if (alien.type === 'minion') continue;

        if (alien.status === 'dying') {
            alien.hitTimer! -= delta;
            if (alien.hitTimer! <= 0) {
                particleSpawner.requestAlienExplosion(alien);
                alienPool.release(alien);
            }
            continue;
        }
        
        if (alien.status === 'attacking') {
             const beamerConfig = config.beamer;
             const moveSpeed = beamerConfig.attackMoveSpeed * deltaMultiplier;

             switch(alien.attackState) {
                case 'movingDown': {
                    const target = alien.attackTargetPosition!;
                    const dy = target.y - alien.position.y;
                    if (dy <= moveSpeed) {
                        alien.position.y = target.y;
                        alien.attackState = 'charging';
                        alien.chargeTimer = beamerConfig.chargeDuration;
                        alien.isCharging = true;
                    } else {
                        alien.position.y += moveSpeed;
                    }
                    break;
                }
                case 'charging': {
                    alien.chargeTimer! -= delta;
                    if (alien.chargeTimer! <= 0) {
                        alien.isCharging = false;
                        alien.attackState = 'firing';
                        alien.fireTimer = beamerConfig.beamDuration;
                        const beam = state.pools.enemyBeams.get();
                        if (beam) {
                            beam.position = { x: alien.position.x + alien.size.width / 2 - beamerConfig.beamWidth / 2, y: alien.position.y + alien.size.height };
                            beam.size = { width: beamerConfig.beamWidth, height: gameHeight };
                            beam.life = beamerConfig.beamDuration;
                            beam.maxLife = beamerConfig.beamDuration;
                        }
                    }
                    break;
                }
                case 'firing': {
                    alien.fireTimer! -= delta;
                    if (alien.fireTimer! <= 0) {
                        alien.attackState = 'movingUp';
                    }
                    break;
                }
                case 'movingUp': {
                    const targetX = formation.x + alien.initialFormationPosition.x;
                    const targetY = formation.y + alien.initialFormationPosition.y;
                    const dx = targetX - alien.position.x;
                    const dy = targetY - alien.position.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist < moveSpeed) {
                        alien.status = 'alive';
                        alien.attackState = undefined;
                        alien.attackTargetPosition = undefined;
                    } else {
                        alien.position.x += (dx / dist) * moveSpeed;
                        alien.position.y += (dy / dist) * moveSpeed;
                    }
                    break;
                }
             }

        } else if (alien.isReturning) {
            const returnSpeed = (config.diving.returnSpeedMultiplier + bonusSpeed) * deltaMultiplier;
            const targetX = formation.x + alien.initialFormationPosition.x;
            const targetY = formation.y + alien.initialFormationPosition.y;
            const dx = targetX - alien.position.x;
            const dy = targetY - alien.position.y;
            const dist = Math.sqrt(dx * dx + dy * dy);

            if (dist < returnSpeed) {
                alien.isReturning = false;
                alien.status = 'alive';
            } else {
                alien.position.x += (dx / dist) * returnSpeed;
                alien.position.y += (dy / dist) * returnSpeed;
            }
        } else if (alien.status === 'diving') {
            const diveSpeedMultiplier = finalRushActive ? config.diving.finalRushSpeedMultiplier : 1;
            if (alien.diveParams?.type === 'targeted') {
                alien.position.x += alien.velocity.x * deltaMultiplier * diveSpeedMultiplier;
                alien.position.y += alien.velocity.y * deltaMultiplier * diveSpeedMultiplier;
            } else if (alien.diveParams?.type === 'arcade') {
                const dp = alien.diveParams;
                const progress = (alien.position.y - dp.startY!) / (gameHeight - dp.startY!);
                const baseDiveSpeed = difficulty === 'easy' ? devSettings.diveSpeedArcadeEasy : difficulty === 'medium' ? devSettings.diveSpeedArcadeMedium : devSettings.diveSpeedArcadeHard;
                alien.position.x += (Math.sin(progress * Math.PI * dp.frequency!) * dp.amplitude!) * deltaMultiplier;
                alien.position.y += (baseDiveSpeed + bonusSpeed) * deltaMultiplier * diveSpeedMultiplier;
            }
            
            if (Math.random() < config.diving.diveTrailParticleChance) {
                particleSpawner.requestDiveTrail(alien);
            }

            if (alien.position.y > gameHeight) {
                alien.isReturning = true;
                alien.position.y = -alien.size.height;
            }
        } else { // In formation
            alien.position.x = formation.x + alien.initialFormationPosition.x;
            alien.position.y = formation.y + alien.initialFormationPosition.y;

            if (alien.type === 'beamer') {
                const beamerConfig = config.beamer;
                if (attackingBeamersCount < beamerConfig.maxConcurrent && Math.random() < beamerConfig.fireChance) {
                    const targetY = lowestY + beamerConfig.firingPositionVerticalOffset;
                    const safeFiringLine = gameHeight * beamerConfig.safeFiringLineFactor; // A safe, visible line on the screen

                    if (targetY > safeFiringLine) {
                        // Swarm is too low. The beamer will fire from its current position in the formation.
                        alien.status = 'attacking';
                        alien.attackState = 'charging'; // Skip the 'movingDown' state
                        alien.chargeTimer = beamerConfig.chargeDuration;
                        alien.isCharging = true;
                    } else {
                        // Swarm is high enough for the normal attack pattern.
                        alien.status = 'attacking';
                        alien.attackState = 'movingDown';
                        alien.attackTargetPosition = {
                            x: alien.position.x,
                            y: targetY
                        };
                    }
                }
            } else if (alien.type === 'disruptor' && !alien.hasFired) {
                const disruptorConfig = config.disruptor;
                if (disruptorOrbPool.getActiveObjects().length < disruptorConfig.maxOnScreen && Math.random() < disruptorConfig.fireChance) {
                    const orb = disruptorOrbPool.get();
                    if (orb) {
                        orb.position = { x: alien.position.x + alien.size.width / 2, y: alien.position.y + alien.size.height / 2 };
                        const targetX = player.position.x + player.size.width / 2;
                        const targetY = player.position.y + player.size.height / 2;
                        const dx = targetX - orb.position.x;
                        const dy = targetY - orb.position.y;
                        const dist = Math.sqrt(dx*dx + dy*dy);
                        orb.velocity = { x: (dx/dist) * disruptorConfig.projectileSpeed, y: (dy/dist) * disruptorConfig.projectileSpeed };
                    }
                    alien.hasFired = true;
                }
            }
        }
    }

    // --- Final Rush & Crate Drop Logic ---
    const currentLevelDesign = getLevelDesign(state.level);
    const canDropCrate = currentLevelDesign.hasSpecialCrate;
    
    if (canDropCrate && !state.finalRushTriggeredInLevel) {
        const initialAlienCount = config.formation.rows * config.formation.cols;
        const currentAlienCount = activeAliens.filter(a => a.type !== 'minion').length;
        const defeatedRatio = (initialAlienCount - currentAlienCount) / initialAlienCount;
        
        if (defeatedRatio >= config.diving.finalRushThreshold) {
            state.finalRushTriggeredInLevel = true;
            
            // Spawn the special crate in the middle top of the screen
            const powerUp = powerUpPool.get();
            if (powerUp) {
                powerUp.position = { x: gameWidth / 2 - gameConfig.powerUps!.size / 2, y: config.formation.paddingTop };
                powerUp.type = 'specialCrate';
            }
        }
    }


    const maxDivers = isChallengeLevel ? devSettings.maxSimultaneousDiversChallenge : devSettings.maxSimultaneousDiversNormal;
    const currentDiversCount = activeAliens.filter(a => a.status === 'diving').length;

    if (currentDiversCount < maxDivers) {
        const canDiveAliens = activeAliens.filter(a => a.status === 'alive' && !a.isReturning);
        if (canDiveAliens.length > 0) {
            const initialAlienCount = config.formation.rows * config.formation.cols;
            const remainingAliensRatio = Math.max(config.diving.minDivePressureRatio, activeAliens.filter(a => a.type !== 'minion').length / initialAlienCount);
            
            const diveChanceMultiplier = 1 + config.diving.pressureMultiplier * (1 - remainingAliensRatio);
            const dynamicDiveChance = alienDiveChance * diveChanceMultiplier;

            if (Math.random() < dynamicDiveChance) {
                const canOnlySwoopersDive = !isChallengeLevel;
                const potentialDivers = (canOnlySwoopersDive ? canDiveAliens.filter(a => a.type === 'swooper') : canDiveAliens)
                    .filter(a => a.type !== 'beamer'); // Beamers never dive

                if (potentialDivers.length > 0) {
                    const diver = potentialDivers[Math.floor(Math.random() * potentialDivers.length)];
                    diver.status = 'diving';
                    if (isChallengeLevel) {
                        diver.diveParams = { type: 'targeted' };
                        const startPos = diver.position;
                        const targetPos = { x: player.position.x + player.size.width / 2, y: gameHeight + config.size.height };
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