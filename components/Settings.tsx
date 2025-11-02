import React from 'react';
import { useGameStore } from '../contexts/GameContext';
import { ArcadeButton } from './common/ArcadeButton';
import type { FontTheme } from '../types';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

const availableFonts: { id: FontTheme; name: string }[] = [
  { id: 'Orbitron', name: 'Orbitron' },
  { id: 'Press Start 2P', name: 'Press Start 2P' },
  { id: 'VT323', name: 'VT323' },
  { id: 'Share Tech Mono', name: 'Share Tech Mono' },
];

export const Settings: React.FC<SettingsProps> = ({ isOpen, onClose }) => {
  const {
    sfxVolume,
    setSfxVolume,
    bgmVolume,
    setBgmVolume,
    isMuted,
    toggleMute,
    font,
    setFont,
    isVibrationEnabled,
    toggleVibration,
  } = useGameStore((state) => ({
    sfxVolume: state.sfxVolume,
    setSfxVolume: state.setSfxVolume,
    bgmVolume: state.bgmVolume,
    setBgmVolume: state.setBgmVolume,
    isMuted: state.isMuted,
    toggleMute: state.toggleMute,
    font: state.font,
    setFont: state.setFont,
    isVibrationEnabled: state.isVibrationEnabled,
    toggleVibration: state.toggleVibration,
  }));

  if (!isOpen) {
    return null;
  }

  return (
    <div className="absolute inset-0 bg-black/70 backdrop-blur-sm flex flex-col justify-center items-center z-50">
      <div className="w-full max-w-sm text-white p-6 bg-black/80 border-4 border-purple-500 flex flex-col space-y-4">
        <h2 className="text-4xl font-bold text-yellow-300 text-glow-yellow text-center mb-2">
          SETTINGS
        </h2>
        <div className="flex items-center justify-between space-x-4">
          <label htmlFor="sfx-volume" className="font-bold text-cyan-400 text-xl">
            SFX
          </label>
          <input
            id="sfx-volume"
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={sfxVolume}
            onChange={(e) => setSfxVolume(parseFloat(e.target.value))}
            className="w-48"
          />
        </div>
        <div className="flex items-center justify-between space-x-4">
          <label htmlFor="bgm-volume" className="font-bold text-pink-400 text-xl">
            BGM
          </label>
          <input
            id="bgm-volume"
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={bgmVolume}
            onChange={(e) => setBgmVolume(parseFloat(e.target.value))}
            className="w-48"
          />
        </div>
        <div className="flex items-center justify-between space-x-4">
          <label htmlFor="font-select" className="font-bold text-green-400 text-xl">
            Font
          </label>
          <select
            id="font-select"
            value={font}
            onChange={(e) => setFont(e.target.value as FontTheme)}
            className="w-48 bg-gray-800 border-2 border-purple-500 text-white p-2 text-base focus:outline-none focus:border-pink-500"
          >
            {availableFonts.map((f) => (
              <option key={f.id} value={f.id} style={{ fontFamily: f.id }}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={toggleMute}
          className="font-bold text-yellow-300 border-2 border-yellow-400 py-2 hover:bg-yellow-400/20 transition-colors text-xl"
        >
          {isMuted ? 'UNMUTE' : 'MUTE'}
        </button>
        <button
          onClick={toggleVibration}
          className="font-bold text-yellow-300 border-2 border-yellow-400 py-2 hover:bg-yellow-400/20 transition-colors text-xl"
        >
          VIBRATION: {isVibrationEnabled ? 'ON' : 'OFF'}
        </button>
        <div className="mt-4">
          <ArcadeButton onClick={onClose} primary>
            Resume
          </ArcadeButton>
        </div>
      </div>
    </div>
  );
};
