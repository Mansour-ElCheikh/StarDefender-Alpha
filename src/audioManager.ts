import type { SoundEffect } from '../types';
import { gameConfig } from '../src/config';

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
        if (!this.audioContext || !this.sfxGainNode) return;
        const source = createSoundNodes(this.audioContext, this.sfxGainNode);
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
        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.freq, ctx.currentTime);
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + p.duration);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + p.duration);
    });

    private createBossHitSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.bossHit;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + p.duration);

        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + p.duration);
        
        osc.connect(gain);
        gain.connect(dest);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + p.duration);
    });

    private createPowerupSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.powerup;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = p.type as OscillatorType;
        const now = ctx.currentTime;
        p.freqSteps.forEach((freq, i) => {
            osc.frequency.linearRampToValueAtTime(freq, now + i * p.stepDuration);
        });
        gain.gain.setValueAtTime(p.startGain, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + p.duration);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + p.duration);
    });

    private createShieldDownSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.shieldDown;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = p.type as OscillatorType;
        const now = ctx.currentTime;
        osc.frequency.setValueAtTime(p.startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(p.endFreq, now + p.duration);
        gain.gain.setValueAtTime(p.startGain, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + p.duration);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + p.duration);
    });

    private createStartSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.start;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = p.type as OscillatorType;
        const now = ctx.currentTime;
        p.freqSteps.forEach((freq, i) => {
            osc.frequency.linearRampToValueAtTime(freq, now + i * p.stepDuration);
        });
        gain.gain.setValueAtTime(p.startGain, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + p.duration);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + p.duration);
    });

    private createGameOverSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.gameOver;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = p.type as OscillatorType;
        const now = ctx.currentTime;
        osc.frequency.setValueAtTime(p.startFreq, now);
        osc.frequency.exponentialRampToValueAtTime(p.endFreq, now + p.duration);
        gain.gain.setValueAtTime(p.startGain, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + p.duration);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + p.duration);
    });

    private createSelectSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.select;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.freq, ctx.currentTime);
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + p.duration);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + p.duration);
    });

    private createControlsReversedSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.controlsReversed;
        const noise = ctx.createBufferSource();
        const bufferSize = ctx.sampleRate * p.duration;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        noise.buffer = buffer;

        const bandpass = ctx.createBiquadFilter();
        bandpass.type = p.filterType as BiquadFilterType;
        bandpass.frequency.value = p.filterFreq;
        bandpass.Q.value = p.filterQ;

        const lfo = ctx.createOscillator();
        lfo.type = p.lfoType as OscillatorType;
        lfo.frequency.value = p.lfoFreq;

        const lfoGain = ctx.createGain();
        lfoGain.gain.value = p.lfoGain;

        lfo.connect(lfoGain);
        lfoGain.connect(bandpass.frequency);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + p.duration);

        noise.connect(bandpass);
        bandpass.connect(gain);
        gain.connect(dest);

        lfo.start(ctx.currentTime);
        noise.start(ctx.currentTime);
        lfo.stop(ctx.currentTime + p.duration);
        noise.stop(ctx.currentTime + p.duration);
    });

    private createUfoSound = () => this.createContinuous('ufo', (ctx, dest) => {
        const p = gameConfig.audio!.synthesis.ufo;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);

        osc.connect(gain);
        gain.connect(dest);
        osc.start();

        const notes = p.notes;
        const noteDuration = p.noteDuration;
        const scheduleAheadTime = p.scheduleAheadTime;
        let nextNoteTime = ctx.currentTime;
        let currentNoteIndex = 0;
        let scheduler: number | null = null;

        function scheduleNotes() {
            while (nextNoteTime < ctx.currentTime + scheduleAheadTime) {
                const midiNote = notes[currentNoteIndex % notes.length];
                const freq = Math.pow(2, (midiNote - 69) / 12) * 440;
                osc.frequency.setValueAtTime(freq, nextNoteTime);
                
                nextNoteTime += noteDuration;
                currentNoteIndex++;
            }
        }

        const schedulerCallback = () => {
            scheduleNotes();
            scheduler = window.setTimeout(schedulerCallback, scheduleAheadTime * 1000 / 2);
        };
        
        schedulerCallback();

        return {
            stop: () => {
                if (scheduler) clearTimeout(scheduler);
                const stopTime = ctx.currentTime + 0.2;
                gain.gain.exponentialRampToValueAtTime(0.001, stopTime);
                osc.stop(stopTime);
            }
        };
    });
    
    private createLaserSound = () => this.createContinuous('laser', (ctx, dest) => {
        const p = gameConfig.audio!.synthesis.laser;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = p.type as OscillatorType;
        osc.frequency.setValueAtTime(p.freq, ctx.currentTime);
        
        const lfo = ctx.createOscillator();
        lfo.type = p.lfoType as OscillatorType;
        lfo.frequency.setValueAtTime(p.lfoFreq, ctx.currentTime);

        const lfoGain = ctx.createGain();
        lfoGain.gain.setValueAtTime(p.lfoGain, ctx.currentTime);

        lfo.connect(lfoGain);
        lfoGain.connect(osc.detune);

        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(p.gain, ctx.currentTime + p.fadeInDuration);

        osc.connect(gain);
        gain.connect(dest);
        osc.start();
        lfo.start();

        return {
            stop: () => {
                const stopTime = ctx.currentTime + p.fadeOutDuration;
                gain.gain.linearRampToValueAtTime(0, stopTime);
                osc.stop(stopTime);
                lfo.stop(stopTime);
            }
        };
    });

    private createShipEnterSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.shipEnter;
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
        filter.Q.value = p.filterQ;
        filter.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + (p.duration - 0.1));

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + p.duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(dest);

        noise.start(ctx.currentTime);
        noise.stop(ctx.currentTime + p.duration);
    });

    private createShipExitSound = () => this.createOneShot((ctx, dest) => {
        const p = gameConfig.audio!.synthesis.shipExit;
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
        filter.Q.value = p.filterQ;
        filter.frequency.setValueAtTime(p.startFreq, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(p.endFreq, ctx.currentTime + (p.duration - 0.1));
        
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(p.startGain, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + p.duration);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(dest);

        noise.start(ctx.currentTime);
        noise.stop(ctx.currentTime + p.duration);
    });

    private createBgm = () => {
        if (!this.audioContext || !this.bgmGainNode || this.continuousSources.has('bgm')) return;

        const ctx = this.audioContext;
        const dest = this.bgmGainNode;
        const p = gameConfig.audio!.synthesis.bgm;
        let scheduler: number | null = null;
        
        // Create a local master gain for this BGM instance to allow for clean fade-outs.
        const masterBgmGain = ctx.createGain();
        masterBgmGain.connect(dest);


        const C_MINOR_PENTATONIC = p.pentatonicScale;
        const BASE_NOTE = p.bassNote + 12; // C3
        const NOTE_DURATION = 60 / p.tempo / 2; // 16th notes
        const PATTERN_DURATION = p.patternLengthNotes * NOTE_DURATION;
        
        let nextNoteTime = ctx.currentTime;
        let currentNoteIndex = 0;
        let sequence: number[] = [];

        function generateSequence() {
            sequence = [];
            for(let i=0; i < p.patternLengthNotes; i++) {
                const scaleDegree = C_MINOR_PENTATONIC[Math.floor(Math.random() * C_MINOR_PENTATONIC.length)];
                const octave = Math.floor(Math.random() * 2) + 1; // Octaves 3 and 4
                sequence.push(BASE_NOTE + scaleDegree + (octave * 12));
            }
        }
        generateSequence();


        function scheduleNotes(startTime: number, midiNotes: number[]) {
            midiNotes.forEach((midiNote, i) => {
                const noteTime = startTime + i * NOTE_DURATION;
                
                // Arpeggiator synth
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.value = Math.pow(2, (midiNote - 69) / 12) * 440;
                gain.gain.setValueAtTime(p.arpGain, noteTime);
                gain.gain.exponentialRampToValueAtTime(0.01, noteTime + NOTE_DURATION * 0.9);
                osc.connect(gain);
                gain.connect(masterBgmGain); // Connect to the local master gain
                osc.start(noteTime);
                osc.stop(noteTime + NOTE_DURATION);
            });

             // Bassline
            const bassNote = p.bassNote; // C2
            const bassOsc = ctx.createOscillator();
            const bassGain = ctx.createGain();
            bassOsc.type = 'sawtooth';
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = p.bassFilterFreq;

            bassOsc.frequency.value = Math.pow(2, (bassNote - 69) / 12) * 440;
            bassGain.gain.setValueAtTime(p.bassGain, startTime);
            bassGain.gain.exponentialRampToValueAtTime(0.01, startTime + NOTE_DURATION * 4 * 0.9);

            bassOsc.connect(filter);
            filter.connect(bassGain);
            bassGain.connect(masterBgmGain); // Connect to the local master gain
            bassOsc.start(startTime);
            bassOsc.stop(startTime + NOTE_DURATION * 4);
        }

        const schedule = () => {
            while (nextNoteTime < ctx.currentTime + p.scheduleAheadTime) {
                 if (currentNoteIndex === 0) {
                     generateSequence();
                     scheduleNotes(nextNoteTime, sequence);
                 }
                nextNoteTime += PATTERN_DURATION;
                currentNoteIndex = (currentNoteIndex + p.patternLengthNotes) % p.patternLengthNotes;
                 if (currentNoteIndex === 0) {
                    nextNoteTime = Math.ceil(nextNoteTime / PATTERN_DURATION) * PATTERN_DURATION;
                }
            }
        };

        const schedulerCallback = () => {
            schedule();
            scheduler = window.setTimeout(schedulerCallback, p.lookaheadTime * 1000);
        };
        
        schedulerCallback();

        this.continuousSources.set('bgm', {
            stop: () => {
                if (scheduler) clearTimeout(scheduler);
                // This is the key change. Instead of a slow fade, we ramp down almost
                // instantly and disconnect. This prevents the rest of the scheduled
                // musical pattern from playing out, which was likely perceived as a bug.
                masterBgmGain.gain.cancelScheduledValues(ctx.currentTime);
                masterBgmGain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.1); // Quick 100ms fade to prevent clicks
                setTimeout(() => {
                    if (masterBgmGain.numberOfOutputs > 0) {
                        masterBgmGain.disconnect();
                    }
                }, 150);
            }
        });
    }

    public setSfxVolume(volume: number): void {
        this.sfxVolume = volume;
        this._updateSfxVolume();
    }
    
    private _updateSfxVolume() {
        if (this.sfxGainNode && this.audioContext) {
            this.sfxGainNode.gain.setTargetAtTime(this.sfxVolume, this.audioContext.currentTime, 0.01);
        }
    }

    public setBgmVolume(volume: number): void {
        this.bgmVolume = volume;
        this._updateBgmVolume();
    }
    
    private _updateBgmVolume() {
        if (this.bgmGainNode && this.audioContext) {
            this.bgmGainNode.gain.setTargetAtTime(this.bgmVolume, this.audioContext.currentTime, 0.01);
        }
    }

    public setMute(muted: boolean): void {
        this.isMuted = muted;
        this._updateMute();
    }

    public toggleMute(): boolean {
        this.isMuted = !this.isMuted;
        this._updateMute();
        return this.isMuted;
    }
    
    private _updateMute() {
        if (this.masterGainNode && this.audioContext) {
            this.masterGainNode.gain.setTargetAtTime(this.isMuted ? 0 : 1, this.audioContext.currentTime, 0.01);
        }
    }

    public suspend(): void {
        if (this.audioContext && this.audioContext.state === 'running') {
            this.audioContext.suspend().then(() => console.log('AudioContext suspended.'));
        }
    }

    public resume(): void {
        if (this.isUnlocked && this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume().then(() => console.log('AudioContext resumed.'));
        }
    }
}

export let audioManager = new AudioManager();

/**
 * This function is intended for testing purposes only to allow mocking of the audioManager.
 * @param mock - A mock implementation of AudioManager or null to restore the original.
 */
export function __setMockAudioManager(mock: any | null) {
  if (mock) {
    audioManager = mock;
  } else {
    audioManager = new AudioManager();
  }
}