import React from 'react';
import type { SessionLog } from '../../types';
import { useGameStore, sessionLogRef } from '../../contexts/GameContext';

const SessionStatsDisplay: React.FC<{ log: SessionLog | null, title: string, titleColor: string }> = ({ log, title, titleColor }) => {
    if (!log) {
        return (
            <div className="flex-1 p-2 border border-gray-700 bg-gray-800/50">
                <h4 className={`font-bold text-center ${titleColor}`}>{title}</h4>
                <p className="text-center text-gray-500 mt-4">No Data</p>
            </div>
        );
    }
    
    const stats = log.finalStats;
    const totalAliens = stats.aliensKilled.standard + stats.aliensKilled.swooper + stats.aliensKilled.minion;
    const accuracy = stats.shotsFired > 0 ? ((stats.hits / stats.shotsFired) * 100).toFixed(1) + '%' : '0.0%';

    return (
        <div className="flex-1 p-2 border border-gray-700 bg-gray-800/50 space-y-1 text-sm">
            <h4 className={`font-bold text-center ${titleColor}`}>{title} {log.isDemo && <span className="text-xs text-yellow-300">(DEMO)</span>}</h4>
            {log?.playerId && <div className="text-xs text-gray-500 text-center truncate" title={log.playerId}>Player ID: {log.playerId.substring(0, 8)}...</div>}
             <div className="grid grid-cols-2 gap-x-4">
                <div><span className="text-gray-400">Score:</span> <span className="font-mono text-white">{stats.finalScore}</span></div>
                <div><span className="text-gray-400">Level:</span> <span className="font-mono text-white">{stats.finalLevel}</span></div>
                <div><span className="text-gray-400">Time:</span> <span className="font-mono text-white">{(stats.survivalTime / 1000).toFixed(1)}s</span></div>
                <div><span className="text-gray-400">Accuracy:</span> <span className="font-mono text-white">{accuracy}</span></div>
            </div>
            
            <details className="pt-1">
                <summary className="cursor-pointer text-yellow-400 text-xs">Combat Details</summary>
                <div className="pl-2 mt-1 text-xs">
                    <p>Shots Fired: {stats.shotsFired}</p>
                    <p>Hits: {stats.hits}</p>
                    <p>Misses: {stats.misses}</p>
                    <p>Hits Taken: {stats.hitsTaken}</p>
                </div>
            </details>
            
            <details>
                <summary className="cursor-pointer text-yellow-400 text-xs">Kill Details ({totalAliens} aliens, {stats.ufosKilled} UFOs)</summary>
                <div className="pl-2 mt-1 text-xs">
                    <p>- Standard: {stats.aliensKilled.standard}</p>
                    <p>- Swooper: {stats.aliensKilled.swooper}</p>
                    <p>- Minion: {stats.aliensKilled.minion}</p>
                </div>
            </details>

             <details>
                <summary className="cursor-pointer text-yellow-400 text-xs">Calibration Changes ({log.calibrationChanges.length})</summary>
                <div className="pl-2 mt-1 text-xs max-h-24 overflow-y-auto">
                    {log.calibrationChanges.length > 0 ? (
                        log.calibrationChanges.map((change, index) => (
                            <div key={index} className="font-mono text-gray-400">
                                @{(change.timestamp/1000).toFixed(1)}s: {change.settingKey} {change.oldValue} -> {change.newValue}
                            </div>
                        ))
                    ) : <p className="text-gray-500">None</p>}
                </div>
            </details>
        </div>
    );
}

const SessionSaveStatus: React.FC = () => {
    const { saveStatus, error } = useGameStore(state => ({
        saveStatus: state.saveStatus,
        error: state.error,
    }));

    if (saveStatus === 'idle') {
        return <p className="text-center text-sm text-gray-400">Session logs will be saved automatically on game over.</p>;
    }
    if (saveStatus === 'saving') {
        return <p className="text-center text-sm text-yellow-400 animate-pulse">Saving last session...</p>;
    }
    if (saveStatus === 'success') {
        return <p className="text-center text-sm text-green-400">Last session saved successfully!</p>;
    }
    if (saveStatus === 'error') {
        return <p className="text-center text-sm text-red-400">Save failed: {error}</p>;
    }
    return null;
};

export const SessionTab: React.FC<{ isGameRunning: boolean }> = ({ isGameRunning }) => {
    const { currentSessionStats, lastSessionLog } = useGameStore(state => ({
        currentSessionStats: state.currentSessionStats,
        lastSessionLog: state.lastSessionLog
    }));
    
    const currentSessionLog: SessionLog | null = useGameStore(state => {
        if (!isGameRunning || !state.currentSessionStats || !sessionLogRef.current) return null;
        return {
            ...sessionLogRef.current,
            finalStats: state.currentSessionStats,
        };
    });

    return (
        <div className="space-y-3 p-1">
            <h3 className="text-base text-purple-300">Session Analysis</h3>
            <div className="flex space-x-2">
                 <SessionStatsDisplay log={currentSessionLog} title="Current Session" titleColor="text-cyan-400" />
                 <SessionStatsDisplay log={lastSessionLog} title="Last Session" titleColor="text-purple-400" />
            </div>
            <div className="mt-2 p-2 border-t-2 border-yellow-400/50">
                <SessionSaveStatus />
            </div>
        </div>
    );
};