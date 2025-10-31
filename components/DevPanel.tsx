import React, { useState } from 'react';
import { useGameStore } from '../contexts/GameContext';
import { GeneralTab } from './dev/GeneralTab';
import { CalibrationTab } from './dev/CalibrationTab';
import { PerformanceTab } from './dev/PerformanceTab';
import { SessionTab } from './dev/SessionTab';
import { gameConfig } from '../src/config';

type DevTab = 'general' | 'calibration' | 'performance' | 'session';

const TabButton: React.FC<{
  label: string;
  isActive: boolean;
  onClick: () => void;
}> = ({ label, isActive, onClick }) => (
  <button
    onClick={onClick}
    className={`px-4 py-2 text-sm font-bold transition-colors ${
      isActive
        ? 'bg-yellow-400 text-black'
        : 'bg-gray-700 text-gray-300 hover:bg-gray-600'
    }`}
  >
    {label}
  </button>
);

export const DevPanel: React.FC = () => {
    const [activeTab, setActiveTab] = useState<DevTab>('general');
    
    const { gameState } = useGameStore(state => ({ gameState: state.gameState }));
    const isGameRunning = ['getReady', 'playing', 'bossBattle', 'levelComplete'].includes(gameState);

    const renderContent = () => {
        switch (activeTab) {
            case 'general':
                return <GeneralTab isGameRunning={isGameRunning} />;
            case 'calibration':
                return <CalibrationTab isGameRunning={isGameRunning} />;
            case 'performance':
                return <PerformanceTab isGameRunning={isGameRunning} />;
            case 'session':
                return <SessionTab isGameRunning={isGameRunning} />;
            default:
                return null;
        }
    };

    return (
        <div 
            className="relative p-4 border-4 border-yellow-400 bg-gray-900 flex flex-col items-center text-white"
            style={{ 
                width: `${gameConfig.ui!.devPanelWidthRem}rem`, 
                height: `${gameConfig.engine!.gameHeight}px`
            }}
        >
            <div className="w-full flex justify-between items-center mb-2">
                <h2 className="text-3xl text-yellow-400 font-black">DEV MODE</h2>
                <p className="text-gray-400 text-xs">Ctrl+Alt+D</p>
            </div>
            
            <div className="w-full flex border-b-2 border-yellow-400 mb-2">
                <TabButton label="General" isActive={activeTab === 'general'} onClick={() => setActiveTab('general')} />
                <TabButton label="Calibration" isActive={activeTab === 'calibration'} onClick={() => setActiveTab('calibration')} />
                <TabButton label="Performance" isActive={activeTab === 'performance'} onClick={() => setActiveTab('performance')} />
                <TabButton label="Session" isActive={activeTab === 'session'} onClick={() => setActiveTab('session')} />
            </div>

            <div className="w-full flex-grow overflow-y-auto">
                {renderContent()}
            </div>
        </div>
    );
};