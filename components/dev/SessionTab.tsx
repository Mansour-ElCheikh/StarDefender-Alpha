import React from 'react';
import type { SessionLog } from '../../types';
import { useGameStore, sessionLogRef } from '../../contexts/GameContext';
import { ArcadeButton } from '../common/ArcadeButton';
import { googleApiManager } from '../../src/googleApiManager';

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
            <h4 className={`font-bold text-center ${titleColor}`}>{title}</h4>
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

const GoogleAuthSection: React.FC = () => {
    const { googleApiState, lastSessionLog, saveLastSessionToSheet } = useGameStore(state => ({
        googleApiState: state.googleApiState,
        lastSessionLog: state.lastSessionLog,
        saveLastSessionToSheet: state.saveLastSessionToSheet,
    }));

    if (!googleApiState.isApiReady) {
        return <p className="text-center text-gray-400 animate-pulse">Initializing Google API...</p>;
    }
    
    const { saveStatus, error } = googleApiState;

    let statusMessage = null;
    if (saveStatus === 'saving') {
        statusMessage = <p className="text-yellow-400 animate-pulse">Saving to Google Sheet...</p>;
    } else if (saveStatus === 'success') {
        statusMessage = <p className="text-green-400">Session saved successfully!</p>;
    } else if (saveStatus === 'error') {
        statusMessage = <p className="text-red-400">Error: {error}</p>;
    }

    if (!googleApiState.isSignedIn) {
        return (
            <div className="flex justify-center">
                <ArcadeButton onClick={googleApiManager.handleSignIn} className="text-sm py-1 px-4">
                    Sign in with Google to Save
                </ArcadeButton>
            </div>
        );
    }

    return (
        <div className="space-y-2 text-center">
            <div className="flex items-center justify-center space-x-2 text-sm">
                <img src={googleApiState.profile?.picture} alt="profile" className="w-6 h-6 rounded-full" />
                <span className="text-gray-300">{googleApiState.profile?.name}</span>
                <button onClick={googleApiManager.handleSignOut} className="text-xs text-purple-400 hover:underline">(Sign Out)</button>
            </div>

            <ArcadeButton onClick={saveLastSessionToSheet} disabled={!lastSessionLog || saveStatus === 'saving'} className="text-sm py-1 px-4">
                Save Last Session to Sheet
            </ArcadeButton>

            {statusMessage && <div className="text-sm mt-1">{statusMessage}</div>}
        </div>
    );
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
                <GoogleAuthSection />
            </div>
        </div>
    );
};