import type { SoundEffect } from './types';
import { gameConfig } from './config';

class AudioManager {
    private audioContext: AudioContext | null = null;
    private sfxGainNode: GainNode | null = null;
    private bgmGainNode: GainNode | null = null;
    private masterGainNode: GainNode | null = null;

    private isInitialized = false;
    private isUnlocked = false;
    private isMuted = false;
    private sfxVolume = 0.5;
    private bgmVolume = 0.3;

    private continuousSources: Map<SoundEffect, { stop: () => void }> = new Map();

    private initialize(): void {
        if (this.isInitialized || typeof window === 'undefined' || !gameConfig.audio) return;

        try {
            this.sfxVolume = gameConfig.audio.defaultSfxVolume;
            this.bgmVolume = gameConfig.audio.defaultBgmVolume;

            this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
            
            this.masterGainNode = this.audioContext.createGain();
            this.sfxGainNode = this.audioContext.createGain();
            this.bgmGainNode = this.audioContext.createGain();
    
            this.sfxGainNode.connect(this.masterGainNode);
            this.bgmGainNode.connect(this.masterGainNode);
            this.masterGainNode.connect(this.audioContext.destination);
    
            this._updateSfxVolume();
            this._updateBgmVolume();
            this._updateMute();
            
            this.isInitialized = true;
            console.log('Audio Manager Initialized.');
        } catch (e) {
            console.error('Web Audio API is not supported or failed to initialize.', e);
        }
    }
    
    public unlockAndStart(): void {
        if (this.isUnlocked) return;
        if (!this.isInitialized) {
            this.initialize();
        }
        if (!this.audioContext) return;

        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume().then(() => {
                console.log("AudioContext unlocked successfully.");
                this.isUnlocked = true;
                this._ensureBgmIsPlaying();
            }).catch(e => console.error("AudioContext unlock failed:", e));
        } else if (this.audioContext.state === 'running') {
            this.isUnlocked = true;
            this._ensureBgmIsPlaying();
        }
    }

    public play(sound: SoundEffect): void {
        if (!this.isInitialized || !this.isUnlocked || !this.audioContext || this.audioContext.state !== 'running') {
            return;
        }

        // Do not restart a continuous sound that is already playing.
        if (this.continuousSources.has(sound)) return;

        switch(sound) {
            case 'shoot': this.createShotSound(); break;
            case 'playerHit': this.createPlayerHitSound(); break;
            case 'alienHit': this.createAlienHitSound(); break;
            case 'bossHit': this.createBossHitSound(); break;
            case 'powerup': this.createPowerupSound(); break;
            case 'shieldDown': this.createShieldDownSound(); break;
            case 'start': this.createStartSound(); break;
            case 'gameOver': this.createGameOverSound(); break;
            case 'select': this.createSelectSound(); break;
            case 'ufo': this.createUfoSound(); break;
            case 'laser': this.createLaserSound(); break;
            case 'shipEnter': this.createShipEnterSound(); break;
            case 'shipExit': this.createShipExitSound(); break;
            case 'controlsReversed': this.createControlsReversedSound(); break;
            case 'bgm': this.createBgm(); break;
        }
    }
    
    private _ensureBgmIsPlaying(): void {
        if (this.audioContext?.state === 'running' && !this.continuousSources.has('bgm')) {
            this.play('bgm');
        }
    }

    public stop(sound: SoundEffect): void {
        if (!this.isInitialized || !this.audioContext) return;
        if (this.continuousSources.has(sound)) {
            this.continuousSources.get(sound)?.stop();
            this.continuousSources.delete(sound);
        }
    }

    public stopAll(): void {
        if (!this.isInitialized || !this.audioContext) return;
        this.continuousSources.forEach((source, key) => {
            source.stop();
        });
        this.continuousSources.clear();
    }

    public stopLoopingSfx(): void {
        if (!this.isInitialized || !this.audioContext) return;
        this.continuousSources.forEach((source, key) => {
            if (key !== 'bgm') {
                source.stop();
                this.continuousSources.delete(key);
            }
        });
    }

    private createOneShot(createSoundNodes: (ctx: AudioContext, destination: AudioNode) => void): void {
        if (!this.audioContext || !this.sfxGainNode) return;
        createSoundNodes(this.audioContext, this.sfxGainNode);
    }
    
    private createContinuous(sound: SoundEffect, createSoundNodes: (ctx: AudioContext, destination: AudioNode) => { stop: () => void }): void {
        if (!this.audioContext || !this.sfxGainNode || !this.bgmGainNode) return;
        const dest = sound === 'bgm' ? this.bgmGainNode : this.sfxGainNode;
        const source = createSoundNodes(this.audioContext, dest);
        this.continuousSources.set(sound, source);
    }

    private createShotSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.shoot;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);
        
        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);
        
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + p.duration);
        
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + p.duration);
    });

    private createPlayerHitSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.playerHit;
        const noise = ctx.createBufferSource();
        const bufferSize = ctx.sampleRate * p.duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = p.filterType as BiquadFilterType;
        filter.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + p.duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(dest);

        noise.start(ctx.currentTime);
        noise.stop(ctx.currentTime + p.duration);
    });

    private createAlienHitSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.alienHit;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);

        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);
        
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + p.duration);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + p.duration);
    });

    private createBossHitSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.bossHit;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);
        
        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);
        
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + p.duration);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + p.duration);
    });
    
    private createPowerupSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.powerup;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);

        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);

        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + p.duration);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + p.duration);
    });

    private createShieldDownSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.shieldDown;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);

        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);

        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + p.duration);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + p.duration);
    });

    private createStartSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.start;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);

        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);

        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + p.duration);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + p.duration);
    });

    private createGameOverSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.gameOver;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);

        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);

        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + p.duration);

        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + p.duration);
    });

    private createSelectSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.select;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);

        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + p.duration);
        
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + p.duration);
    });

    private createUfoSound = () => this.createContinuous('ufo', (ctx, dest) => {
        const p = gameConfig.audio!.synthesis.ufo;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);
        osc.type = p.type as OscillatorType;
        osc.frequency.value = p.freq;
        gain.gain.value = p.gain;
        osc.start();
        return { stop: () => osc.stop() };
    });

    private createLaserSound = () => this.createContinuous('laser', (ctx, dest) => {
        const p = gameConfig.audio!.synthesis.laser;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);
        osc.type = p.type as OscillatorType;
        osc.frequency.value = p.freq;
        gain.gain.value = p.gain;
        osc.start();
        return { stop: () => osc.stop() };
    });

    private createShipEnterSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.shipEnter;
        const noise = ctx.createBufferSource();
        const bufferSize = ctx.sampleRate * p.duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) { data[i] = Math.random() * 2 - 1; }
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = p.filterType as BiquadFilterType;
        filter.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + p.duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        noise.start();
        noise.stop(ctx.currentTime + p.duration);
    });

     private createShipExitSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.shipExit;
        const noise = ctx.createBufferSource();
        const bufferSize = ctx.sampleRate * p.duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) { data[i] = Math.random() * 2 - 1; }
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = p.filterType as BiquadFilterType;
        filter.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + p.duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(dest);
        noise.start();
        noise.stop(ctx.currentTime + p.duration);
    });

    private createControlsReversedSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.controlsReversed;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);
        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + p.duration);
        osc.start();
        osc.stop(ctx.currentTime + p.duration);
    });

    private createBgm = () => this.createContinuous('bgm', (ctx, dest) => {
        const p = gameConfig.audio!.synthesis.bgm;
        const notes = p.sequence;
        let noteIndex = 0;
        let intervalId: number;

        const playNote = () => {
            const note = notes[noteIndex % notes.length];
            if (note.freq > 0) {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain);
                gain.connect(dest);
                osc.type = p.type as OscillatorType;
                osc.frequency.setValueAtTime(note.freq, ctx.currentTime);
                gain.gain.setValueAtTime(p.gain, ctx.currentTime);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + note.duration);
                osc.start(ctx.currentTime);
                osc.stop(ctx.currentTime + note.duration);
            }
            noteIndex++;
        };

        intervalId = window.setInterval(playNote, p.noteInterval);
        playNote(); // Play the first note immediately

        return {
            stop: () => {
                clearInterval(intervalId);
            }
        };
    });

    public suspend() {
        if (this.audioContext && this.audioContext.state === 'running') {
            this.audioContext.suspend();
        }
    }

    public resume() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }
    }
    
    public setSfxVolume(volume: number): void {
        this.sfxVolume = volume;
        this._updateSfxVolume();
    }

    public setBgmVolume(volume: number): void {
        this.bgmVolume = volume;
        this._updateBgmVolume();
    }
    
    public setMute(isMuted: boolean): void {
        this.isMuted = isMuted;
        this._updateMute();
    }

    private _updateSfxVolume(): void {
        if (this.sfxGainNode) {
            this.sfxGainNode.gain.setTargetAtTime(this.sfxVolume, this.audioContext!.currentTime, 0.01);
        }
    }
    
    private _updateBgmVolume(): void {
        if (this.bgmGainNode) {
            this.bgmGainNode.gain.setTargetAtTime(this.bgmVolume, this.audioContext!.currentTime, 0.01);
        }
    }

    private _updateMute(): void {
        if (this.masterGainNode) {
            this.masterGainNode.gain.setTargetAtTime(this.isMuted ? 0 : 1, this.audioContext!.currentTime, 0.01);
        }
    }
}

// FIX: Export a singleton instance and a mock setter for tests.
export let audioManager = new AudioManager();

export function __setMockAudioManager(mock: any | null) {
    if (mock) {
        audioManager = mock;
    } else {
        audioManager = new AudioManager();
    }
}