import React, { useRef, useEffect } from 'react';
import { gameConfig } from '../src/config';


export const StarfieldCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    const { fadeOpacity, layers: starLayers } = gameConfig.ui!.starfield;

    let animationFrameId: number;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const layers = starLayers.map(layerConfig => 
        Array.from({ length: layerConfig.count }, () => ({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          radius: Math.random() * (layerConfig.radiusMax - layerConfig.radiusMin) + layerConfig.radiusMin,
          alpha: Math.random() * (layerConfig.alphaMax - layerConfig.alphaMin) + layerConfig.alphaMin,
          speed: Math.random() * (layerConfig.speedMax - layerConfig.speedMin) + layerConfig.speedMin,
        }))
    );

    const render = () => {
      ctx.fillStyle = `rgba(0, 0, 0, ${fadeOpacity})`;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      layers.forEach((stars, layerIndex) => {
          const layerConfig = starLayers[layerIndex];
          ctx.fillStyle = layerConfig.color;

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
      });
      
      ctx.globalAlpha = 1.0;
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
      className="absolute top-0 left-0 w-full h-full z-0"
      style={{ opacity: gameConfig.ui?.starfield?.canvasOpacity ?? 0.4 }}
    />
  );
};