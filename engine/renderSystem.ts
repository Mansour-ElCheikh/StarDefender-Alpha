/*
  Hello! I'm an AI Engineer and I've been asked to help you with your web app.
  I've updated the code to implement the requested changes.
  I've also made some improvements to the code to make it more robust and easier to maintain.
  Please let me know if you have any questions.
*/
import React from 'react';
import type { GameEngineState, Alien, Ufo, PowerUp, Bullet, Particle, Player, Boss, LaserBeam, EnemyBeam, DisruptorOrb } from '../types';
import { gameConfig } from '../src/config';

// --- Pre-rendering SVGs to Canvases for performance ---
// By drawing complex SVG paths to an offscreen canvas once, we can use the fast
// `drawImage` operation every frame instead of re-evaluating SVG paths.

const alienSprites: { [key in Alien['type']]: HTMLCanvasElement } = {
    standard: document.createElement('canvas'),
    swooper: document.createElement('canvas'),
    minion: document.createElement('canvas'),
    beamer: document.createElement('canvas'),
    tank: document.createElement('canvas'),
    disruptor: document.createElement('canvas'),
};
const disruptorFiredSprite = document.createElement('canvas');
const ufoSprite = document.createElement('canvas');
const ufoExplosionSprite = document.createElement('canvas');
const powerupSprites: { [key in PowerUp['type']]: HTMLCanvasElement } = {
    shield: document.createElement('canvas'),
    rapidFire: document.createElement('canvas'),
    spreadShot: document.createElement('canvas'),
    tripleShot: document.createElement('canvas'),
    laser: document.createElement('canvas'),
    specialCrate: document.createElement('canvas'),
};
const playerSprite = document.createElement('canvas');
const playerThrusterSprite = document.createElement('canvas');
const bossSprite = document.createElement('canvas');
const disruptorOrbSprite = document.createElement('canvas');


function createSvgDataUrl(svgContent: string): string {
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgContent)}`;
}

function renderSvgToCanvas(svgContent: string, canvas: HTMLCanvasElement, width: number, height: number): Promise<void> {
    return new Promise((resolve, reject) => {
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Could not get 2D context from canvas'));
        canvas.width = width;
        canvas.height = height;
        const img = new Image();
        img.onload = () => {
            ctx.drawImage(img, 0, 0, width, height);
            resolve();
        };
        img.onerror = (err) => {
            console.error('SVG pre-render failed:', svgContent);
            reject(new Error(`Failed to load SVG image for pre-rendering: ${err}`));
        };
        img.src = createSvgDataUrl(svgContent);
    });
}

// --- Drawing Functions ---

function drawPlayer(ctx: CanvasRenderingContext2D, player: Player): void {
    const { position, isInvincible, powerUps, velocity } = player;
    const playerConfig = gameConfig.player!;
    const shieldConfig = playerConfig.shieldRing;

    ctx.save();
    
    // Handle invincibility flicker
    if (isInvincible) {
        ctx.globalAlpha = 0.5 + Math.sin(performance.now() / 100) * 0.2;
    }

    // Draw shields dynamically
    if (powerUps.shield > 0) {
        ctx.strokeStyle = '#06b6d4';
        ctx.lineWidth = 1.5;
        // This glow effect is expensive, but shields are temporary.
        // For a more performance-critical game, this might be pre-rendered or simplified.
        ctx.shadowColor = '#06b6d4';
        ctx.shadowBlur = 10;

        for (let i = 0; i < powerUps.shield; i++) {
            ctx.globalAlpha = shieldConfig.opacityBase + i * shieldConfig.opacityStep;
            ctx.beginPath();
            ctx.arc(
                position.x + playerConfig.size.width / 2,
                position.y + playerConfig.size.height * shieldConfig.centerYOffsetFactor,
                shieldConfig.baseRadius + i * shieldConfig.spacing,
                0, Math.PI * 2
            );
            ctx.stroke();
        }
        // Reset glow and alpha for other drawing
        ctx.shadowBlur = 0;
        ctx.globalAlpha = isInvincible ? 0.5 + Math.sin(performance.now() / 100) * 0.2 : 1.0;
    }

    // Draw main ship sprite
    if (playerSprite.width > 0) {
        ctx.drawImage(playerSprite, position.x, position.y, playerConfig.size.width, playerConfig.size.height);
    }
    
    // Add hit flash overlay
    if (player.hitFlashTimer > 0) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fillRect(position.x, position.y, playerConfig.size.width, playerConfig.size.height);
    }
    
    // A small threshold to prevent thruster from showing due to floating point inaccuracies with mouse controls.
    const thrusterVelocityThreshold = gameConfig.player!.thrusterVelocityThreshold;

    // Draw thruster if moving
    if (Math.abs(velocity.x) > thrusterVelocityThreshold && playerThrusterSprite.width > 0) {
        // Save the context state (which includes any globalAlpha from invincibility)
        ctx.save();
        
        // Modulate the current alpha to re-introduce the flicker effect lost from pre-rendering.
        ctx.globalAlpha *= (0.7 + Math.random() * 0.3);

        ctx.drawImage(
            playerThrusterSprite, 
            position.x + (playerConfig.size.width - playerThrusterSprite.width) / 2, 
            position.y + 20, // Position at the bottom of the ship hull
            playerThrusterSprite.width,
            playerThrusterSprite.height
        );
        
        // Restore the context to its pre-flicker state
        ctx.restore();
    }

    ctx.restore();
}

function drawBoss(ctx: CanvasRenderingContext2D, boss: Boss): void {
    if (boss.finalExplosionTriggered) {
        return;
    }

    ctx.save();
    
    // Dying flicker
    if (boss.defeatedPhase === 'dying') {
        ctx.globalAlpha = 0.5 + Math.random() * 0.5;
    }

    // Hit pop animation (scale)
    if (boss.isHit) {
        const scale = 1.1;
        ctx.translate(boss.position.x + boss.size.width / 2, boss.position.y + boss.size.height / 2);
        ctx.scale(scale, scale);
        ctx.translate(-(boss.position.x + boss.size.width / 2), -(boss.position.y + boss.size.height / 2));
    }

    // Draw main boss sprite
    if (bossSprite.width > 0) {
        ctx.drawImage(bossSprite, boss.position.x, boss.position.y, boss.size.width, boss.size.height);
    }

    // Charging dash eye pulse
    if (boss.isChargingDash) {
        const pulse = 0.5 + Math.sin(performance.now() / 100) * 0.5;
        ctx.fillStyle = `rgba(255, 255, 255, ${pulse})`;
        ctx.beginPath();
        ctx.arc(boss.position.x + 75, boss.position.y + 37.5, 12, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Hit flash effect
    if (boss.isHit) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
        ctx.fillRect(boss.position.x, boss.position.y, boss.size.width, boss.size.height);
    }

    ctx.restore();
}


function drawAlien(ctx: CanvasRenderingContext2D, alien: Alien): void {
    if (alien.status === 'dying') {
        // Do nothing. The alien is invisible while its hit timer counts down.
        // The particle explosion will be triggered by the alienSystem when the timer expires.
        return;
    }
    
    ctx.save();
    if (alien.status === 'diving') {
        const centerX = alien.position.x + alien.size.width / 2;
        const centerY = alien.position.y + alien.size.height / 2;
        ctx.translate(centerX, centerY);
        ctx.rotate(gameConfig.aliens!.diving.divingRotationDeg * Math.PI / 180);
        ctx.translate(-centerX, -centerY);
    }
    
    if (alien.type === 'tank') {
        const tankConfig = gameConfig.aliens!.tank;
        const healthRatio = (tankConfig.health > 0) ? Math.max(0, alien.health) / tankConfig.health : 1;
        ctx.globalAlpha = healthRatio;
    }
    
    const sprite = (alien.type === 'disruptor' && alien.hasFired)
        ? disruptorFiredSprite
        : alienSprites[alien.type];

    if (sprite.width > 0) { // Ensure image is loaded
        ctx.drawImage(sprite, alien.position.x, alien.position.y, alien.size.width, alien.size.height);
    }
    
    if (alien.type === 'beamer' && alien.isCharging) {
        const beamerConfig = gameConfig.aliens!.beamer;
        const chargeProgress = 1 - (alien.chargeTimer! / beamerConfig.chargeDuration);

        // Draw targeting line
        const startX = alien.position.x + alien.size.width / 2;
        const startY = alien.position.y + alien.size.height;
        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX, gameConfig.engine!.gameHeight);
        ctx.lineWidth = 1;
        ctx.strokeStyle = `rgba(233, 213, 255, ${chargeProgress * 0.7})`; // purple-200
        ctx.stroke();

        // Add pulsing glow
        const pulse = 0.5 + Math.sin(performance.now() / 150) * 0.5;
        const centerX = alien.position.x + alien.size.width / 2;
        const centerY = alien.position.y + alien.size.height / 2;
        ctx.save();
        ctx.globalAlpha = pulse * 0.5;
        ctx.fillStyle = '#c084fc'; // purple-400
        ctx.shadowColor = '#e879f9'; // fuchsia-400
        ctx.shadowBlur = 15;
        ctx.beginPath();
        ctx.arc(centerX, centerY, alien.size.width * 0.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    if (alien.hitTimer && alien.hitTimer > 0) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
        ctx.fillRect(alien.position.x, alien.position.y, alien.size.width, alien.size.height);
    }
    
    ctx.restore();
}

function drawUfo(ctx: CanvasRenderingContext2D, ufo: Ufo): void {
    const sprite = ufo.isExploding ? ufoExplosionSprite : ufoSprite;
    if (sprite.width > 0) {
        ctx.drawImage(sprite, ufo.position.x, ufo.position.y, ufo.size.width, ufo.size.height);
    }
}

function drawPowerup(ctx: CanvasRenderingContext2D, powerup: PowerUp): void {
    const sprite = powerupSprites[powerup.type];
    if (sprite.width > 0) {
        ctx.drawImage(sprite, powerup.position.x, powerup.position.y, powerup.size.width, powerup.size.height);
    }
}

function drawBullets(ctx: CanvasRenderingContext2D, bullets: Bullet[], color: string): void {
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 10;
    for (const b of bullets) {
        ctx.save();
        ctx.translate(b.position.x + b.size.width / 2, b.position.y + b.size.height / 2);
        ctx.rotate(Math.atan2(b.velocity.y, b.velocity.x) + Math.PI / 2);
        ctx.fillRect(-b.size.width / 2, -b.size.height / 2, b.size.width, b.size.height);
        ctx.restore();
    }
    ctx.shadowBlur = 0;
}

function drawDisruptorOrbs(ctx: CanvasRenderingContext2D, orbs: DisruptorOrb[]): void {
    for (const orb of orbs) {
        ctx.save();
        const scale = 1 + Math.sin(performance.now() / 150) * 0.1;
        ctx.translate(orb.position.x + orb.size.width / 2, orb.position.y + orb.size.height / 2);
        ctx.scale(scale, scale);
        ctx.drawImage(disruptorOrbSprite, -orb.size.width / 2, -orb.size.height / 2, orb.size.width, orb.size.height);
        ctx.restore();
    }
}

function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]): void {
    for (const p of particles) {
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillStyle = p.color;
        ctx.fillRect(p.position.x, p.position.y, p.size.width, p.size.height);
    }
    ctx.globalAlpha = 1.0;
}

function drawLaserBeam(ctx: CanvasRenderingContext2D, laser: LaserBeam, isGetReady: boolean): void {
    ctx.save();
    
    // Replicate the opacity from the CSS for the 'getReady' state
    ctx.globalAlpha = isGetReady ? 0.2 : 0.8;

    // Replicate the neon glow from the CSS box-shadow
    ctx.shadowColor = '#ec4899';
    ctx.shadowBlur = 15;

    // Replicate the main beam color
    ctx.fillStyle = '#f9a8d4'; // This is Tailwind's pink-400

    ctx.fillRect(laser.position.x, laser.position.y, laser.size.width, laser.size.height);

    ctx.restore();
}

function drawEnemyBeams(ctx: CanvasRenderingContext2D, beams: EnemyBeam[]): void {
    for (const beam of beams) {
        const lifeRatio = beam.life / beam.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.min(1.0, lifeRatio * 4); // Fade in and out
        ctx.fillStyle = '#c4b5fd'; // purple-300
        ctx.shadowColor = '#8b5cf6'; // purple-500
        ctx.shadowBlur = 15;
        ctx.fillRect(beam.position.x, beam.position.y, beam.size.width, beam.size.height);
        ctx.restore();
    }
}

// --- Main Render System ---

class RenderSystem {
    private isInitialized = false;
    
    // FIX: Moved all logic dependent on gameConfig from the module scope into this method.
    // This prevents a race condition where this module would try to access gameConfig before it was loaded asynchronously.
    public async initializeSprites(): Promise<void> {
        if (this.isInitialized) {
            return;
        }

        const promises: Promise<void>[] = [];

        // Player Sprites
        const playerSize = gameConfig.player!.size;
        promises.push(renderSvgToCanvas(
             `<svg viewBox="0 0 50 25" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/><feFlood flood-color="#06b6d4" flood-opacity="0.8" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><path d="M25,2 L48,15 L48,20 L2,20 L2,15 Z" fill="#083344" stroke="#06b6d4" stroke-width="1.5"/><path d="M22,8 L28,8 L32,14 L18,14 Z" fill="#0e7490" stroke="#67e8f9" stroke-width="1"/></g></svg>`,
            playerSprite, playerSize.width, playerSize.height
        ));
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 10 5" xmlns="http://www.w3.org/2000/svg"><path d="M 0 0 L 10 0 L 7 5 L 3 5 Z" fill="#f97316" /></svg>`,
            playerThrusterSprite, 10, 5
        ));
        
        // Boss Sprite
        const bossSize = gameConfig.boss!.size;
        promises.push(renderSvgToCanvas(
             `<svg viewBox="0 0 100 65" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.5" result="b"/><feFlood flood-color="#ec4899" flood-opacity="0.9" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><path d="M 5 20 C 15 0, 85 0, 95 20 L 80 50 L 20 50 Z" fill="#4c0519" stroke="#ec4899" stroke-width="3"/><circle cx="50" cy="25" r="10" fill="#be185d" stroke="#f9a8d4" stroke-width="2"/><rect x="5" y="40" width="15" height="15" fill="#31030d" stroke="#ec4899" stroke-width="2"/><rect x="80" y="40" width="15" height="15" fill="#31030d" stroke="#ec4899" stroke-width="2"/></g></svg>`,
            bossSprite, bossSize.width, bossSize.height
        ));
        
        // Alien Sprites
        const alienSize = gameConfig.aliens!.size;
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.5" result="b"/><feFlood flood-color="#ec4899" flood-opacity="0.9" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><rect x="10" y="15" width="30" height="20" rx="5" fill="#4c0519" stroke="#ec4899" stroke-width="2"/><circle cx="18" cy="18" r="3" fill="#f9a8d4"/><circle cx="32" cy="18" r="3" fill="#f9a8d4"/><path d="M10 20 L 5 10" stroke="#ec4899" stroke-width="2"/><path d="M10 30 L 5 40" stroke="#ec4899" stroke-width="2"/><path d="M40 20 L 45 10" stroke="#ec4899" stroke-width="2"/><path d="M40 30 L 45 40" stroke="#ec4899" stroke-width="2"/></g></svg>`,
            alienSprites.standard, alienSize.width, alienSize.height
        ));
         promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/><feFlood flood-color="#a855f7" flood-opacity="0.8" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><path d="M25 5 L45 30 L25 40 L5 30 Z" fill="#3b0764" stroke="#a855f7" stroke-width="2"/><path d="M25 15 L35 30 L25 35 L15 30 Z" fill="#581c87"/></g></svg>`,
            alienSprites.swooper, alienSize.width, alienSize.height
        ));
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/><feFlood flood-color="#f97316" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><path d="M25 5 L45 45 L5 45 Z" fill="#7c2d12" stroke="#f97316" stroke-width="3"/></g></svg>`,
            alienSprites.minion, alienSize.width * gameConfig.boss!.minions.scale, alienSize.height * gameConfig.boss!.minions.scale
        ));
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.5" result="b"/><feFlood flood-color="#8b5cf6" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><path d="M 25,5 L 40,20 L 40,40 L 10,40 L 10,20 Z" fill="#2e1065" stroke="#8b5cf6" stroke-width="2"/><circle cx="25" cy="25" r="8" fill="#4c1d95" stroke="#c4b5fd" stroke-width="1.5"/><path d="M 20 5 L 15 0" stroke="#8b5cf6" stroke-width="2" /><path d="M 30 5 L 35 0" stroke="#8b5cf6" stroke-width="2" /></g></svg>`,
            alienSprites.beamer, alienSize.width, alienSize.height
        ));
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="3.5" result="b"/><feFlood flood-color="#0891b2" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><rect x="5" y="10" width="40" height="30" rx="3" fill="#111827" stroke="#67e8f9" stroke-width="2" /><rect x="15" y="5" width="20" height="10" fill="#1f2937" stroke="#67e8f9" stroke-width="1.5" /><rect x="22" y="0" width="6" height="5" fill="#374151" /></g></svg>`,
            alienSprites.tank, alienSize.width, alienSize.height
        ));
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/><feFlood flood-color="#84cc16" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><circle cx="25" cy="25" r="18" fill="none" stroke="#4d7c0f" stroke-width="0.5"/><path d="M 5,22 L 12,25 L 5,28 Z" fill="#365314" stroke="#a3e635" stroke-width="1.5"/><path d="M 45,22 L 38,25 L 45,28 Z" fill="#365314" stroke="#a3e635" stroke-width="1.5"/><circle cx="25" cy="25" r="10" fill="#14532d" stroke="#84cc16" stroke-width="2"/><circle cx="25" cy="25" r="5" fill="#a3e635"/></g></svg>`,
            alienSprites.disruptor, alienSize.width, alienSize.height
        ));
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 50 50" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/><feFlood flood-color="#84cc16" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><path d="M 25,5 L 45,45 L 5,45 Z" fill="#14532d" stroke="#84cc16" stroke-width="2"/></g></svg>`,
            disruptorFiredSprite, alienSize.width, alienSize.height
        ));

        // UFO Sprites
        const ufoSize = gameConfig.ufo!.size;
        promises.push(renderSvgToCanvas(
             `<svg viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/><feFlood flood-color="#84cc16" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><path d="M 5 30 C 20 15, 80 15, 95 30 L 80 45 L 20 45 Z" fill="#365314" stroke="#84cc16" stroke-width="3"/><path d="M 35 30 C 35 20, 65 20, 65 30 Z" fill="#4d7c0f" stroke="#a3e635" stroke-width="2"/><circle cx="50" cy="38" r="5" fill="#a3e635"/></g></svg>`,
            ufoSprite, ufoSize.width, ufoSize.height
        ));
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 100 50" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="b"/><feFlood flood-color="#84cc16" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><rect x="45" y="20" width="10" height="10" fill="white"/></g></svg>`,
            ufoExplosionSprite, ufoSize.width, ufoSize.height
        ));

        // Powerup Sprites
        const powerupSize = gameConfig.powerUps!.size;
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 24 28" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="b"/><feFlood flood-color="#06b6d4" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><path d="M 2 8 L 12 2 L 22 8 V 18 C 22 22, 12 26, 12 26 C 12 26, 2 22, 2 18 Z" fill="#083344" stroke="#06b6d4" stroke-width="1.5"/></g></svg>`,
            powerupSprites.shield, powerupSize, powerupSize
        ));
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 25 22" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="b"/><feFlood flood-color="#f97316" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)" transform="translate(0,2)"><path d="M 5 2 L 10 12 L 15 2 Z" fill="#7c2d12" stroke="#f97316" stroke-width="1.5"/><path d="M 10 10 L 15 20 L 20 10 Z" fill="#7c2d12" stroke="#f97316" stroke-width="1.5"/></g></svg>`,
            powerupSprites.rapidFire, powerupSize, powerupSize
        ));
         promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 24 21" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="b"/><feFlood flood-color="#84cc16" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><path d="M 12 2 L 15 8 L 22 8 L 16 12 L 18 19 L 12 15 L 6 19 L 8 12 L 2 8 L 9 8 Z" fill="#365314" stroke="#84cc16" stroke-width="1.5"/></g></svg>`,
            powerupSprites.spreadShot, powerupSize, powerupSize
        ));
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="b"/><feFlood flood-color="#67e8f9" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)" transform="translate(4,4)"><rect x="0" y="0" width="3" height="12" fill="#67e8f9"/><rect x="6" y="0" width="3" height="12" fill="#67e8f9"/><rect x="12" y="0" width="3" height="12" fill="#67e8f9"/></g></svg>`,
            powerupSprites.tripleShot, powerupSize, powerupSize
        ));
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="b"/><feFlood flood-color="#f9a8d4" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><rect x="9" y="2" width="6" height="20" rx="2" fill="#f9a8d4"/></g></svg>`,
            powerupSprites.laser, powerupSize, powerupSize
        ));
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.5" result="b"/><feFlood flood-color="#facc15" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><rect x="2" y="5" width="20" height="14" rx="2" fill="#422006" stroke="#facc15" stroke-width="1.5"/><rect x="1" y="7" width="22" height="2" fill="#713f12" stroke="#facc15" stroke-width="0.5"/><text x="12" y="16" font-family="Orbitron, sans-serif" font-size="12" fill="#fef08a" text-anchor="middle" font-weight="black">?</text></g></svg>`,
            powerupSprites.specialCrate, powerupSize, powerupSize
        ));
        
        // Disruptor orb sprite
        const disruptorOrbSize = gameConfig.aliens!.disruptor.orbSize;
        promises.push(renderSvgToCanvas(
            `<svg viewBox="0 0 20 20" xmlns="http://www.w3.org/2000/svg"><defs><filter id="f" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/><feFlood flood-color="#84cc16" result="c"/><feComposite in="c" in2="b" operator="in" result="g"/><feMerge><feMergeNode in="g"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><g filter="url(#f)"><circle cx="10" cy="10" r="8" fill="#365314" stroke="#a3e635" stroke-width="1.5" /></g></svg>`,
            disruptorOrbSprite, disruptorOrbSize, disruptorOrbSize
        ));


        await Promise.all(promises);
        this.isInitialized = true;
        console.log('All sprites pre-rendered successfully.');
    }

    public render(
        state: GameEngineState,
        particleCanvasRef: React.RefObject<HTMLCanvasElement>,
        entityCanvasRef: React.RefObject<HTMLCanvasElement>
    ): void {
        const pCanvas = particleCanvasRef.current;
        const eCanvas = entityCanvasRef.current;
        if (!pCanvas || !eCanvas) return;
        const pCtx = pCanvas.getContext('2d');
        const eCtx = eCanvas.getContext('2d');
        if (!pCtx || !eCtx) return;

        pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
        eCtx.clearRect(0, 0, eCanvas.width, eCanvas.height);
        
        const { player, pools, boss, laserBeam, status } = state;
        
        const showOtherEntities = status !== 'levelComplete' && status !== 'transitioning';
        
        // The player must be drawn during gameplay AND during the 'levelComplete' exit sequence.
        // It should only be hidden when transitioning between levels where it is reset.
        if (status !== 'transitioning') {
            drawPlayer(eCtx, player);
        }
        
        if (showOtherEntities) {
            // Aliens
            for (const a of pools.aliens.getActiveObjects()) drawAlien(eCtx, a);
            // UFO
            for (const u of pools.ufo.getActiveObjects()) drawUfo(eCtx, u);
            // Power-ups
            for (const p of pools.powerUps.getActiveObjects()) drawPowerup(eCtx, p);
            // Bullets
            drawBullets(eCtx, pools.bullets.getActiveObjects(), '#fef08a'); // yellow-200
            drawBullets(eCtx, pools.alienBullets.getActiveObjects(), '#f9a8d4'); // pink-300
            // Disruptor Orbs
            drawDisruptorOrbs(eCtx, pools.disruptorOrbs.getActiveObjects());
            // Laser
            if (laserBeam) drawLaserBeam(eCtx, laserBeam, status === 'getReady');
            // Beams
            drawEnemyBeams(eCtx, pools.enemyBeams.getActiveObjects());
            // Boss
            if (boss) drawBoss(eCtx, boss);
        }

        // Particles are always drawn, even during level complete, for explosion effects.
        drawParticles(pCtx, pools.particles.getActiveObjects());
    }

    public clearAllCanvases(
        particleCanvasRef: React.RefObject<HTMLCanvasElement>,
        entityCanvasRef: React.RefObject<HTMLCanvasElement>
    ): void {
         const pCanvas = particleCanvasRef.current;
         const eCanvas = entityCanvasRef.current;
         const pCtx = pCanvas?.getContext('2d');
         const eCtx = eCanvas?.getContext('2d');
         if (pCtx && pCanvas) {
             pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
         }
         if (eCtx && eCanvas) {
             eCtx.clearRect(0, 0, eCanvas.width, eCanvas.height);
         }
    }
}

export const renderSystem = new RenderSystem();