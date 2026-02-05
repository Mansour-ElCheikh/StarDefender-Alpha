import React from 'react';
import type { DevSettings } from '../../types';
import { useGameStore } from '../../contexts/GameContext';
import { gameConfig } from '../../src/config';

const DEV_SLIDER_CONFIGS = {
  alienFormationSpeed: { min: 0.5, max: 10, step: 0.1 },
  alienDiveChance: { min: 0.001, max: 0.05, step: 0.001 },
  alienFireRate: { min: 100, max: 2000, step: 50 },
  maxSimultaneousDiversNormal: { min: 1, max: 5, step: 1 },
  maxSimultaneousDiversChallenge: { min: 1, max: 5, step: 1 },
  diveSpeedTargetedEasy: { min: 1, max: 15, step: 0.1 },
  diveSpeedTargetedMedium: { min: 1, max: 15, step: 0.1 },
  diveSpeedTargetedHard: { min: 1, max: 15, step: 0.1 },
  diveSpeedArcadeEasy: { min: 1, max: 15, step: 0.1 },
  diveSpeedArcadeMedium: { min: 1, max: 15, step: 0.1 },
  diveSpeedArcadeHard: { min: 1, max: 15, step: 0.1 },
  diveSpeedMaxBonus: { min: 0, max: 20, step: 0.5 },
  arcadeDiveAmplitude: { min: 1, max: 10, step: 0.5 },
  arcadeDiveFrequency: { min: 1, max: 10, step: 0.5 },
};

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  settingKey: keyof DevSettings;
  onValueChange: <K extends keyof DevSettings>(key: K, value: DevSettings[K]) => void;
  disabled: boolean;
}

const CalibrationSlider: React.FC<SliderProps> = ({
  label,
  value,
  min,
  max,
  step,
  settingKey,
  onValueChange,
  disabled,
}) => {
  const handleStep = (direction: 'up' | 'down') => {
    const multiplier = direction === 'up' ? 1 : -1;
    let newValue = parseFloat((value + step * multiplier).toFixed(4));
    newValue = Math.max(min, Math.min(max, newValue));
    onValueChange(settingKey, newValue);
  };

  return (
    <div className="flex items-center space-x-2 w-full text-sm">
      <label className="w-48 truncate text-gray-300">{label}:</label>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onValueChange(settingKey, parseFloat(e.target.value))}
        className="w-full"
      />
      <div className="flex items-center">
        <button
          onClick={() => handleStep('down')}
          disabled={disabled}
          className="bg-purple-700 w-5 h-5 font-black text-sm disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
        >
          -
        </button>
        <input
          type="number"
          value={value}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={(e) => onValueChange(settingKey, parseFloat(e.target.value))}
          className="w-20 bg-gray-800 border-y-purple-500 border-y p-1 text-right appearance-none [-moz-appearance:_textfield]"
        />
        <button
          onClick={() => handleStep('up')}
          disabled={disabled}
          className="bg-purple-700 w-5 h-5 font-black text-sm disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
        >
          +
        </button>
      </div>
    </div>
  );
};

interface CalibrationTabProps {
  isGameRunning: boolean;
}

export const CalibrationTab: React.FC<CalibrationTabProps> = ({ isGameRunning }) => {
  const { difficulty, devSettings, setDevSetting, resetDevSettings } = useGameStore((state) => ({
    difficulty: state.difficulty,
    devSettings: state.devSettings,
    setDevSetting: state.setDevSetting,
    resetDevSettings: state.resetDevSettings,
  }));

  const handleConstantsExport = () => {
    console.warn(
      "Copy the object below and paste it into public/gameConfig.json to save your changes to the 'aliens' section:"
    );

    const newAlienConfig = JSON.parse(JSON.stringify(gameConfig.aliens));

    newAlienConfig.difficultySettings[difficulty] = {
      formationSpeed: devSettings.alienFormationSpeed,
      fireRate: devSettings.alienFireRate,
      diveChance: devSettings.alienDiveChance,
    };
    newAlienConfig.diving.maxSimultaneousNormal = devSettings.maxSimultaneousDiversNormal;
    newAlienConfig.diving.maxSimultaneousChallenge = devSettings.maxSimultaneousDiversChallenge;
    newAlienConfig.diving.speeds.targeted.easy = devSettings.diveSpeedTargetedEasy;
    newAlienConfig.diving.speeds.targeted.medium = devSettings.diveSpeedTargetedMedium;
    newAlienConfig.diving.speeds.targeted.hard = devSettings.diveSpeedTargetedHard;
    newAlienConfig.diving.speeds.arcade.easy = devSettings.diveSpeedArcadeEasy;
    newAlienConfig.diving.speeds.arcade.medium = devSettings.diveSpeedArcadeMedium;
    newAlienConfig.diving.speeds.arcade.hard = devSettings.diveSpeedArcadeHard;
    newAlienConfig.diving.speedMaxBonus = devSettings.diveSpeedMaxBonus;
    newAlienConfig.diving.arcadeParams.easy.amplitude = devSettings.arcadeDiveAmplitude;
    newAlienConfig.diving.arcadeParams.easy.frequency = devSettings.arcadeDiveFrequency;

    console.warn(JSON.stringify(newAlienConfig, null, 2));
  };

  return (
    <div
      className={`w-full p-2 border border-yellow-400/50 space-y-1 transition-opacity ${!isGameRunning && 'opacity-50'}`}
    >
      <div className="flex justify-between items-center mb-1">
        <h3 className="text-base text-yellow-300">
          Difficulty Calibration{' '}
          <span className="text-xs">{!isGameRunning && '(In-Game Only)'}</span>
        </h3>
        <div className="flex items-center space-x-2">
          <label className="flex items-center space-x-1 cursor-pointer">
            <input
              type="checkbox"
              checked={devSettings.isSwarmPaused}
              onChange={() => setDevSetting('isSwarmPaused', !devSettings.isSwarmPaused)}
              disabled={!isGameRunning}
            />
            <span>Freeze Swarm</span>
          </label>
          <label className="flex items-center space-x-1 cursor-pointer">
            <input
              type="checkbox"
              checked={devSettings.isAlienShootingPaused}
              onChange={() =>
                setDevSetting('isAlienShootingPaused', !devSettings.isAlienShootingPaused)
              }
              disabled={!isGameRunning}
            />
            <span>No Shooting</span>
          </label>
        </div>
      </div>

      <CalibrationSlider
        label="Formation Speed"
        settingKey="alienFormationSpeed"
        value={devSettings.alienFormationSpeed}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.alienFormationSpeed}
      />
      <CalibrationSlider
        label="Dive Chance"
        settingKey="alienDiveChance"
        value={devSettings.alienDiveChance}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.alienDiveChance}
      />
      <CalibrationSlider
        label="Fire Rate (ms)"
        settingKey="alienFireRate"
        value={devSettings.alienFireRate}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.alienFireRate}
      />
      <hr className="border-yellow-400/20 my-2" />
      <CalibrationSlider
        label="Max Divers (Normal)"
        settingKey="maxSimultaneousDiversNormal"
        value={devSettings.maxSimultaneousDiversNormal}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.maxSimultaneousDiversNormal}
      />
      <CalibrationSlider
        label="Max Divers (Challenge)"
        settingKey="maxSimultaneousDiversChallenge"
        value={devSettings.maxSimultaneousDiversChallenge}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.maxSimultaneousDiversChallenge}
      />
      <hr className="border-yellow-400/20 my-2" />
      <CalibrationSlider
        label="Dive Speed (Targeted Easy)"
        settingKey="diveSpeedTargetedEasy"
        value={devSettings.diveSpeedTargetedEasy}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.diveSpeedTargetedEasy}
      />
      <CalibrationSlider
        label="Dive Speed (Targeted Med)"
        settingKey="diveSpeedTargetedMedium"
        value={devSettings.diveSpeedTargetedMedium}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.diveSpeedTargetedMedium}
      />
      <CalibrationSlider
        label="Dive Speed (Targeted Hard)"
        settingKey="diveSpeedTargetedHard"
        value={devSettings.diveSpeedTargetedHard}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.diveSpeedTargetedHard}
      />
      <hr className="border-yellow-400/20 my-2" />
      <CalibrationSlider
        label="Dive Speed (Arcade Easy)"
        settingKey="diveSpeedArcadeEasy"
        value={devSettings.diveSpeedArcadeEasy}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.diveSpeedArcadeEasy}
      />
      <CalibrationSlider
        label="Dive Speed (Arcade Med)"
        settingKey="diveSpeedArcadeMedium"
        value={devSettings.diveSpeedArcadeMedium}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.diveSpeedArcadeMedium}
      />
      <CalibrationSlider
        label="Dive Speed (Arcade Hard)"
        settingKey="diveSpeedArcadeHard"
        value={devSettings.diveSpeedArcadeHard}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.diveSpeedArcadeHard}
      />
      <hr className="border-yellow-400/20 my-2" />
      <CalibrationSlider
        label="Dive Speed Max Bonus"
        settingKey="diveSpeedMaxBonus"
        value={devSettings.diveSpeedMaxBonus}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.diveSpeedMaxBonus}
      />
      <CalibrationSlider
        label="Arcade Dive Amplitude"
        settingKey="arcadeDiveAmplitude"
        value={devSettings.arcadeDiveAmplitude}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.arcadeDiveAmplitude}
      />
      <CalibrationSlider
        label="Arcade Dive Frequency"
        settingKey="arcadeDiveFrequency"
        value={devSettings.arcadeDiveFrequency}
        onValueChange={setDevSetting}
        disabled={!isGameRunning}
        {...DEV_SLIDER_CONFIGS.arcadeDiveFrequency}
      />

      <div className="flex items-center space-x-2 pt-2">
        <button
          onClick={() => resetDevSettings(difficulty)}
          disabled={!isGameRunning}
          className="bg-red-500/80 hover:bg-red-600 font-bold py-1 px-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed w-full"
        >
          Reset Calibrations
        </button>
        <button
          onClick={handleConstantsExport}
          disabled={!isGameRunning}
          className="bg-yellow-500/80 hover:bg-yellow-600 font-bold py-1 px-2 text-sm disabled:opacity-50 disabled:cursor-not-allowed w-full"
        >
          Export to Console
        </button>
      </div>
    </div>
  );
};
