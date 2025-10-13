import React, { useRef, useEffect } from 'react';

const BACKGROUND_STAR_COUNT = 500;
const BACKGROUND_FADE_OPACITY = 0.25;
const STAR_RADIUS_MIN = 0.8;
const STAR_RADIUS_MAX = 2.6;
const STAR_ALPHA_MIN = 0.3;
const STAR_ALPHA_MAX = 1.0;
const STAR_SPEED_MIN = 0.5;
const STAR_SPEED_MAX = 2.0;
const BACKGROUND_CANVAS_OPACITY = 'opacity-40';

export const StarfieldCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const stars = Array.from({ length: BACKGROUND_STAR_COUNT }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * (STAR_RADIUS_MAX - STAR_RADIUS_MIN) + STAR_RADIUS_MIN,
      alpha: Math.random() * (STAR_ALPHA_MAX - STAR_ALPHA_MIN) + STAR_ALPHA_MIN,
      speed: Math.random() * (STAR_SPEED_MAX - STAR_SPEED_MIN) + STAR_SPEED_MIN,
    }));

    const render = () => {
      ctx.fillStyle = `rgba(0, 0, 0, ${BACKGROUND_FADE_OPACITY})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#FFF';
      
      stars.forEach(star => {
        star.y += star.speed;
        if (star.y > canvas.height) {
          star.y = 0;
          star.x = Math.random() * canvas.width;
        }
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
        ctx.globalAlpha = star.alpha;
        ctx.fill();
      });
      
      animationFrameId = window.requestAnimationFrame(render);
    };

    render();

    const handleResize = () => {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', handleResize);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  return (
    <canvas 
      ref={canvasRef} 
      className={`absolute top-0 left-0 w-full h-full z-0 ${BACKGROUND_CANVAS_OPACITY}`} 
    />
  );
};