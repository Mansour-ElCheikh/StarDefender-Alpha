import React from 'react';
import { gameConfig } from '../src/config';

export const SvgDefs: React.FC = () => {
  const filters = gameConfig.ui!.svgFilters;
  const glow = filters.glowStdDeviation;
  const region = filters.region;
  const opacity = filters.floodOpacity;
  return (
    <defs>
      <filter
        id="neon-glow-cyan"
        x={region.x}
        y={region.y}
        width={region.width}
        height={region.height}
      >
        <feGaussianBlur in="SourceAlpha" stdDeviation={glow.cyan} result="blur" />
        <feFlood floodColor="#06b6d4" floodOpacity={opacity.cyan} result="color" />
        <feComposite in="color" in2="blur" operator="in" result="glow" />
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter
        id="neon-glow-pink"
        x={region.x}
        y={region.y}
        width={region.width}
        height={region.height}
      >
        <feGaussianBlur in="SourceAlpha" stdDeviation={glow.pink} result="blur" />
        <feFlood floodColor="#ec4899" floodOpacity={opacity.pink} result="color" />
        <feComposite in="color" in2="blur" operator="in" result="glow" />
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter
        id="neon-glow-purple"
        x={region.x}
        y={region.y}
        width={region.width}
        height={region.height}
      >
        <feGaussianBlur in="SourceAlpha" stdDeviation={glow.purple} result="blur" />
        <feFlood floodColor="#a855f7" floodOpacity={opacity.purple} result="color" />
        <feComposite in="color" in2="blur" operator="in" result="glow" />
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter
        id="neon-glow-lime"
        x={region.x}
        y={region.y}
        width={region.width}
        height={region.height}
      >
        <feGaussianBlur in="SourceAlpha" stdDeviation={glow.lime} result="blur" />
        <feFlood floodColor="#84cc16" result="color" />
        <feComposite in="color" in2="blur" operator="in" result="glow" />
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter
        id="neon-glow-orange"
        x={region.x}
        y={region.y}
        width={region.width}
        height={region.height}
      >
        <feGaussianBlur in="SourceAlpha" stdDeviation={glow.orange} result="blur" />
        <feFlood floodColor="#f97316" result="color" />
        <feComposite in="color" in2="blur" operator="in" result="glow" />
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <filter
        id="neon-glow-yellow"
        x={region.x}
        y={region.y}
        width={region.width}
        height={region.height}
      >
        <feGaussianBlur in="SourceAlpha" stdDeviation={glow.yellow} result="blur" />
        <feFlood floodColor="#facc15" result="color" />
        <feComposite in="color" in2="blur" operator="in" result="glow" />
        <feMerge>
          <feMergeNode in="glow" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </defs>
  );
};
