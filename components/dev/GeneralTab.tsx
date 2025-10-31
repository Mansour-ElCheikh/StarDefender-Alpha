import React, { useState } from 'react';
import type { PowerUpType } from '../../types';
import { useGameStore } from '../../contexts/GameContext';
import { ArcadeButton } from '../common/ArcadeButton';

interface GeneralTabProps {
    isGameRunning: boolean;
}

export const GeneralTab: React.FC<GeneralTabProps> = ({ isGameRunning }) => {
    const [levelInput, setLevelInput] = useState("1");
    const { 
        startGame, 
        difficulty, 
        devSettings, 
        setDevSetting,
        addDevCommand,
    } = useGameStore(state => ({
        startGame: state.startGame,
        difficulty: state.difficulty,
        devSettings: state.devSettings,
        setDevSetting: state.setDevSetting,
        addDevCommand: state.addDevCommand,
    }));

    const handleDevStart = () => {
        const level = parseInt(levelInput, 10);
        if (!isNaN(level) && level > 0) {
            startGame({ difficulty, startLevel: level });
        }
    }
    
    const powerupTypes: PowerUpType[] = ['shield', 'rapidFire', 'spreadShot', 'tripleShot', 'laser', 'specialCrate'];

    return (
        <div className="space-y-2">
             <div className={`w-full p-2 border border-purple-500/50 space-y-2 transition-opacity ${!isGameRunning && 'opacity-50'}`}>
                <h3 className="text-base text-purple-300">Player Cheats <span className="text-xs">{!isGameRunning && '(In-Game Only)'}</span></h3>
                 <div className="flex items-center justify-between">
                    <label className={`flex items-center space-x-2 ${!isGameRunning ? 'cursor-not-allowed' : 'cursor-pointer'}`}>
                        <input type="checkbox" checked={devSettings.isInvincible} onChange={() => setDevSetting('isInvincible', !devSettings.isInvincible)} disabled={!isGameRunning} className="form-checkbox h-4 w-4 bg-gray-800 border-purple-500 text-pink-500 focus:ring-0 disabled:opacity-50"/>
                        <span className="text-base">Invincible</span>
                    </label>
                    <div className="flex items-center space-x-2">
                        <span className="text-base">Lives:</span>
                        <button onClick={() => addDevCommand({type: 'removeLife'})} disabled={!isGameRunning} className="bg-red-500 w-7 h-7 font-black text-xl disabled:opacity-50 disabled:cursor-not-allowed" aria-label="Decrease player lives">-</button>
                        <button onClick={() => addDevCommand({type: 'addLife'})} disabled={!isGameRunning} className="bg-green-500 w-7 h-7 font-black text-xl disabled:opacity-50 disabled:cursor-not-allowed" aria-label="Increase player lives">+</button>
                    </div>
                 </div>
             </div>

            <div className="w-full p-2 border border-purple-500/50">
                <h3 className="text-base text-purple-300 mb-2">Game & Level Control</h3>
                 <div className="flex items-center space-x-2">
                    <label htmlFor="nextLevelSelect" className="text-base">Force Next:</label>
                     <select 
                        id="nextLevelSelect"
                        value={devSettings.forceNextLevel}
                        onChange={e => setDevSetting('forceNextLevel', e.target.value as 'none' | 'challenge' | 'boss')}
                        disabled={!isGameRunning}
                        className="bg-gray-800 border border-purple-500 text-white p-1 flex-grow focus:outline-none focus:border-pink-500 text-sm disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                        <option value="none">None</option>
                        <option value="challenge">Challenge</option>
                        <option value="boss">Boss</option>
                     </select>
                 </div>
                <div className="flex items-center space-x-2 mt-2">
                    <label htmlFor="levelInput" className="text-base">Start Lvl:</label>
                    <input
                        id="levelInput"
                        type="number"
                        value={levelInput}
                        onChange={(e) => setLevelInput(e.target.value)}
                        className="w-20 bg-gray-800 border border-purple-500 text-center text-base p-1 text-white focus:outline-none focus:border-pink-500"
                    />
                     <ArcadeButton onClick={handleDevStart} primary className="flex-grow text-sm py-1">
                        LAUNCH
                    </ArcadeButton>
                </div>
            </div>

            <div className={`w-full p-2 border border-purple-500/50 transition-opacity ${!isGameRunning && 'opacity-50'}`}>
                <h3 className="text-base text-purple-300 mb-2">Spawning <span className="text-xs">{!isGameRunning && '(In-Game Only)'}</span></h3>
                 <div className="grid grid-cols-4 gap-1">
                    <button onClick={() => addDevCommand({type: 'spawnUfo'})} disabled={!isGameRunning} className="bg-pink-500/80 hover:bg-pink-600 font-bold py-1 px-2 text-xs disabled:opacity-50 disabled:cursor-not-allowed">UFO</button>
                    {powerupTypes.map(type => (
                         <button 
                            key={type}
                            onClick={() => addDevCommand({type: 'spawnPowerUp', payload: type})} 
                            disabled={!isGameRunning}
                            className="bg-cyan-500/80 hover:bg-cyan-600 font-bold py-1 px-2 text-xs capitalize disabled:opacity-50 disabled:cursor-not-allowed"
                         >
                           {type.replace(/([A-Z])/g, ' $1').trim().replace('special Crate', 'Crate')}
                         </button>
                    ))}
                 </div>
             </div>
        </div>
    );
};