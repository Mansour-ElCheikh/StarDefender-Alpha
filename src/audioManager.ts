import type { SoundEffect } from '../types';
import { DEFAULT_SFX_VOLUME, DEFAULT_BGM_VOLUME } from '../constants';

class AudioManager {
    private audioContext: AudioContext | null = null;
    private sfxGainNode: GainNode | null = null;
    private bgmGainNode: GainNode | null = null;
    private masterGainNode: GainNode | null = null;

    private isInitialized = false;
    private isMuted = false;
    private sfxVolume = DEFAULT_SFX_VOLUME;
    private bgmVolume = DEFAULT_BGM_VOLUME;

    private continuousSources: Map<SoundEffect, { stop: () => void }> = new Map();

    public initialize(): void {
        if (this.isInitialized || typeof window === 'undefined') return;

        try {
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

    public play(sound: SoundEffect): void {
        // Ensure context exists. It might not if the initial new AudioContext() call failed.
        if (!this.isInitialized || !this.audioContext) {
            this.initialize();
            // If it still fails, we can't proceed.
            if (!this.isInitialized || !this.audioContext) return;
        };

        // If context is suspended, it requires a user gesture to resume.
        // This 'play' call is that gesture.
        if (this.audioContext.state === 'suspended') {
            this.audioContext.resume().then(() => {
                console.log("AudioContext resumed successfully.");
                this._playSoundInternal(sound);
                this._ensureBgmIsPlaying();
            }).catch(e => console.error("Failed to resume AudioContext:", e));
            return; // Sound will be played in the .then() callback.
        }
        
        // If context is already running, play the sound and ensure BGM is on.
        this._playSoundInternal(sound);
        this._ensureBgmIsPlaying();
    }
    
    private _ensureBgmIsPlaying(): void {
        if (this.audioContext?.state === 'running' && !this.continuousSources.has('bgm')) {
            this._playSoundInternal('bgm');
        }
    }

    private _playSoundInternal(sound: SoundEffect): void {
        if (!this.audioContext || this.audioContext.state !== 'running') return;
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
            case 'bgm': this.createBgm(); break;
        }
    }

    public stop(sound: SoundEffect): void {
        if (!this.isInitialized || !this.audioContext) return;
        if (this.continuousSources.has(sound)) {
            this.continuousSources.get(sound)?.stop();
            this.continuousSources.delete(sound);
        }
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
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(dest);
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(880, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(220, ctx.currentTime + 0.1);
        
        gain.gain.setValueAtTime(0.5, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
        
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.1);
    });

    private createPlayerHitSound = () => this.createOneShot((ctx, dest) => {
        const noise = ctx.createBufferSource();
        const bufferSize = ctx.sampleRate * 0.5;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        noise.buffer = buffer;

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(4000, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.3);

        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.8, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(dest);

        noise.start(ctx.currentTime);
        noise.stop(ctx.currentTime + 0.3);
    });
    
    private createAlienHitSound = () => this.createOneShot((ctx, dest) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.1);
    });

    private createBossHitSound = () => this.createOneShot((ctx, dest) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(220, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.2);

        gain.gain.setValueAtTime(0.6, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
        
        osc.connect(gain);
        gain.connect(dest);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.2);
    });

    private createPowerupSound = () => this.createOneShot((ctx, dest) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        const now = ctx.currentTime;
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.linearRampToValueAtTime(660, now + 0.05);
        osc.frequency.linearRampToValueAtTime(880, now + 0.1);
        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.2);
    });

    private createShieldDownSound = () => this.createOneShot((ctx, dest) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const now = ctx.currentTime;
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.3);
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.3);
    });

    private createStartSound = () => this.createOneShot((ctx, dest) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        const now = ctx.currentTime;
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.linearRampToValueAtTime(440, now + 0.1);
        osc.frequency.linearRampToValueAtTime(880, now + 0.2);
        gain.gain.setValueAtTime(0.6, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 0.3);
    });

    private createGameOverSound = () => this.createOneShot((ctx, dest) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        const now = ctx.currentTime;
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(55, now + 1.5);
        gain.gain.setValueAtTime(0.7, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(now);
        osc.stop(now + 1.5);
    });

    private createSelectSound = () => this.createOneShot((ctx, dest) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, ctx.currentTime);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(dest);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.1);
    });

    private createUfoSound = () => this.createContinuous('ufo', (ctx, dest) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        gain.gain.setValueAtTime(0.3, ctx.currentTime);

        osc.connect(gain);
        gain.connect(dest);
        osc.start();

        const notes = [60, 63, 67, 70, 67, 63]; // C4, Eb4, G4, Bb4, G4, Eb4 (C Minor 7th Arpeggio)
        const noteDuration = 0.1;
        const scheduleAheadTime = 0.1;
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
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(110, ctx.currentTime);
        
        const lfo = ctx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(30, ctx.currentTime);

        const lfoGain = ctx.createGain();
        lfoGain.gain.setValueAtTime(5, ctx.currentTime);

        lfo.connect(lfoGain);
        lfoGain.connect(osc.detune);

        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 0.1);

        osc.connect(gain);
        gain.connect(dest);
        osc.start();
        lfo.start();

        return {
            stop: () => {
                const stopTime = ctx.currentTime + 0.2;
                gain.gain.linearRampToValueAtTime(0, stopTime);
                osc.stop(stopTime);
                lfo.stop(stopTime);
            }
        };
    });

    private createBgm = () => {
        if (!this.audioContext || !this.bgmGainNode || this.continuousSources.has('bgm')) return;

        const ctx = this.audioContext;
        const dest = this.bgmGainNode;
        let scheduler: number | null = null;

        const C_MINOR_PENTATONIC = [0, 3, 5, 7, 10];
        const BASE_NOTE = 48; // C3
        const TEMPO = 140;
        const NOTE_DURATION = 60 / TEMPO / 2; // 16th notes
        const PATTERN_LENGTH_NOTES = 16;
        const PATTERN_DURATION = PATTERN_LENGTH_NOTES * NOTE_DURATION;
        const LOOKAHEAD_TIME = 0.1; // seconds
        const SCHEDULE_AHEAD_TIME = 0.2; // seconds
        
        let nextNoteTime = ctx.currentTime;
        let currentNoteIndex = 0;
        let sequence: number[] = [];

        function generateSequence() {
            sequence = [];
            for(let i=0; i<PATTERN_LENGTH_NOTES; i++) {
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
                gain.gain.setValueAtTime(0.2, noteTime);
                gain.gain.exponentialRampToValueAtTime(0.01, noteTime + NOTE_DURATION * 0.9);
                osc.connect(gain);
                gain.connect(dest);
                osc.start(noteTime);
                osc.stop(noteTime + NOTE_DURATION);
            });

             // Bassline
            const bassNote = BASE_NOTE - 12; // C2
            const bassOsc = ctx.createOscillator();
            const bassGain = ctx.createGain();
            bassOsc.type = 'sawtooth';
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 400;

            bassOsc.frequency.value = Math.pow(2, (bassNote - 69) / 12) * 440;
            bassGain.gain.setValueAtTime(0.3, startTime);
            bassGain.gain.exponentialRampToValueAtTime(0.01, startTime + NOTE_DURATION * 4 * 0.9);

            bassOsc.connect(filter);
            filter.connect(bassGain);
            bassGain.connect(dest);
            bassOsc.start(startTime);
            bassOsc.stop(startTime + NOTE_DURATION * 4);
        }

        const schedule = () => {
            while (nextNoteTime < ctx.currentTime + SCHEDULE_AHEAD_TIME) {
                 if (currentNoteIndex === 0) {
                     generateSequence();
                     scheduleNotes(nextNoteTime, sequence);
                 }
                nextNoteTime += PATTERN_DURATION;
                currentNoteIndex = (currentNoteIndex + PATTERN_LENGTH_NOTES) % PATTERN_LENGTH_NOTES;
                 if (currentNoteIndex === 0) {
                    nextNoteTime = Math.ceil(nextNoteTime / PATTERN_DURATION) * PATTERN_DURATION;
                }
            }
        };

        const schedulerCallback = () => {
            schedule();
            scheduler = window.setTimeout(schedulerCallback, LOOKAHEAD_TIME * 1000);
        };
        
        schedulerCallback();

        this.continuousSources.set('bgm', {
            stop: () => {
                if(scheduler) clearTimeout(scheduler);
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
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume().then(() => console.log('AudioContext resumed.'));
        }
    }
}

export const audioManager = new AudioManager();