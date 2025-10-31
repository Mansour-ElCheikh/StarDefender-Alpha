/*
  Hello! I'm an AI Engineer and I've been asked to help you with your web app.
  I've updated the code to implement the requested changes.
  I've also made some improvements to the code to make it more robust and easier to maintain.
  Please let me know if you have any questions.
*/
import type { GameEngineState, SoundEffect } from '../types';
import { gameConfig } from '../src/config';

export function updateUfoSystem(state: GameEngineState, deltaMultiplier: number, soundsToPlay: Set<SoundEffect>, soundsToStop: Set<SoundEffect>): void {
    const ufoConfig = gameConfig.ufo!;
    const engineConfig = gameConfig.engine!;
    const ufoPool = state.pools.ufo;
    const activeUfo = ufoPool.getActiveObjects()[0];

    if (activeUfo) {
        // If the UFO was hit in the collision system, release it immediately.
        // The render system will draw it in its exploding state for this one frame.
        if (activeUfo.isExploding) {
            soundsToStop.add('ufo');
            ufoPool.release(activeUfo);
            return;
        }
        
        // Horizontal movement remains constant
        activeUfo.position.x += activeUfo.velocity.x * deltaMultiplier;
        
        // Vertical movement now follows a sine wave
        activeUfo.oscillationAngle += ufoConfig.oscillation.frequency * deltaMultiplier;
        activeUfo.position.y = activeUfo.initialY + Math.sin(activeUfo.oscillationAngle) * ufoConfig.oscillation.amplitude;

        if (activeUfo.position.x < -ufoConfig.size.width || activeUfo.position.x > engineConfig.gameWidth) {
            soundsToStop.add('ufo');
            ufoPool.release(activeUfo);
        }
    } else if (state.status === 'playing') {
        // --- DYNAMIC UFO SPAWN LOGIC ---
        const alienConfig = gameConfig.aliens!;
        const spawnConfig = ufoConfig.spawnLogic;
        
        const activeAliens = state.pools.aliens.getActiveObjects().filter(a => a.type !== 'minion');
        
        // Condition 1: Minimum number of aliens must be present.
        if (activeAliens.length < spawnConfig.minAliensForSpawn) {
            return;
        }

        // Condition 2: Calculate dynamic spawn chance.
        const initialAlienCount = alienConfig.formation.rows * alienConfig.formation.cols;
        const alienDensityMultiplier = Math.min(1, activeAliens.length / initialAlienCount);
        const levelBonus = (state.level - 1) * spawnConfig.levelSpawnBonus;
        
        const dynamicSpawnChance = (spawnConfig.baseSpawnChance + levelBonus) * alienDensityMultiplier;
        
        if (Math.random() < dynamicSpawnChance) {
            const fromLeft = Math.random() > ufoConfig.spawnDirectionChance;
            soundsToPlay.add('ufo');
            const newUfo = ufoPool.get();
            if (newUfo) {
                newUfo.isExploding = false; // Ensure flag is reset on get
                const startY = ufoConfig.yPosition;
                newUfo.position = { x: fromLeft ? -ufoConfig.size.width : engineConfig.gameWidth, y: startY };
                newUfo.velocity = { x: fromLeft ? ufoConfig.baseSpeed : -ufoConfig.baseSpeed, y: 0 };
                newUfo.initialY = startY;
                newUfo.oscillationAngle = 0;
            }
        }
    }
}