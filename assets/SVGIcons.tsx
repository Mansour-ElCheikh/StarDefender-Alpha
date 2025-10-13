import React from 'react';

export const SVG_GLOW_STD_DEVIATION = {
    CYAN: "3",
    PINK: "3.5",
    PURPLE: "3",
    LIME: "3",
    ORANGE: "3",
    YELLOW: "3",
};
export const SVG_FILTER_SETTINGS = {
    REGION: {
        X: '-50%',
        Y: '-50%',
        WIDTH: '200%',
        HEIGHT: '200%',
    },
    FLOOD_OPACITY: {
        CYAN: '0.8',
        PINK: '0.9',
        PURPLE: '0.8',
    }
};


export const SvgDefs: React.FC = () => (
  <defs>
    <filter id="neon-glow-cyan" x={SVG_FILTER_SETTINGS.REGION.X} y={SVG_FILTER_SETTINGS.REGION.Y} width={SVG_FILTER_SETTINGS.REGION.WIDTH} height={SVG_FILTER_SETTINGS.REGION.HEIGHT}>
      <feGaussianBlur in="SourceAlpha" stdDeviation={SVG_GLOW_STD_DEVIATION.CYAN} result="blur" />
      <feFlood floodColor="#06b6d4" floodOpacity={SVG_FILTER_SETTINGS.FLOOD_OPACITY.CYAN} result="color" />
      <feComposite in="color" in2="blur" operator="in" result="glow" />
      <feMerge>
        <feMergeNode in="glow" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="neon-glow-pink" x={SVG_FILTER_SETTINGS.REGION.X} y={SVG_FILTER_SETTINGS.REGION.Y} width={SVG_FILTER_SETTINGS.REGION.WIDTH} height={SVG_FILTER_SETTINGS.REGION.HEIGHT}>
      <feGaussianBlur in="SourceAlpha" stdDeviation={SVG_GLOW_STD_DEVIATION.PINK} result="blur" />
      <feFlood floodColor="#ec4899" floodOpacity={SVG_FILTER_SETTINGS.FLOOD_OPACITY.PINK} result="color" />
      <feComposite in="color" in2="blur" operator="in" result="glow" />
      <feMerge>
        <feMergeNode in="glow" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="neon-glow-purple" x={SVG_FILTER_SETTINGS.REGION.X} y={SVG_FILTER_SETTINGS.REGION.Y} width={SVG_FILTER_SETTINGS.REGION.WIDTH} height={SVG_FILTER_SETTINGS.REGION.HEIGHT}>
      <feGaussianBlur in="SourceAlpha" stdDeviation={SVG_GLOW_STD_DEVIATION.PURPLE} result="blur" />
      <feFlood floodColor="#a855f7" floodOpacity={SVG_FILTER_SETTINGS.FLOOD_OPACITY.PURPLE} result="color" />
      <feComposite in="color" in2="blur" operator="in" result="glow" />
      <feMerge>
        <feMergeNode in="glow" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
    <filter id="neon-glow-lime" x={SVG_FILTER_SETTINGS.REGION.X} y={SVG_FILTER_SETTINGS.REGION.Y} width={SVG_FILTER_SETTINGS.REGION.WIDTH} height={SVG_FILTER_SETTINGS.REGION.HEIGHT}>
        <feGaussianBlur in="SourceAlpha" stdDeviation={SVG_GLOW_STD_DEVIATION.LIME} result="blur"/>
        <feFlood floodColor="#84cc16" result="color"/>
        <feComposite in="color" in2="blur" operator="in" result="glow"/>
        <feMerge>
            <feMergeNode in="glow"/>
            <feMergeNode in="SourceGraphic"/>
        </feMerge>
    </filter>
     <filter id="neon-glow-orange" x={SVG_FILTER_SETTINGS.REGION.X} y={SVG_FILTER_SETTINGS.REGION.Y} width={SVG_FILTER_SETTINGS.REGION.WIDTH} height={SVG_FILTER_SETTINGS.REGION.HEIGHT}>
        <feGaussianBlur in="SourceAlpha" stdDeviation={SVG_GLOW_STD_DEVIATION.ORANGE} result="blur"/>
        <feFlood floodColor="#f97316" result="color"/>
        <feComposite in="color" in2="blur" operator="in" result="glow"/>
        <feMerge>
            <feMergeNode in="glow"/>
            <feMergeNode in="SourceGraphic"/>
        </feMerge>
    </filter>
    <filter id="neon-glow-yellow" x={SVG_FILTER_SETTINGS.REGION.X} y={SVG_FILTER_SETTINGS.REGION.Y} width={SVG_FILTER_SETTINGS.REGION.WIDTH} height={SVG_FILTER_SETTINGS.REGION.HEIGHT}>
        <feGaussianBlur in="SourceAlpha" stdDeviation={SVG_GLOW_STD_DEVIATION.YELLOW} result="blur"/>
        <feFlood floodColor="#facc15" result="color"/>
        <feComposite in="color" in2="blur" operator="in" result="glow"/>
        <feMerge>
            <feMergeNode in="glow"/>
            <feMergeNode in="SourceGraphic"/>
        </feMerge>
    </filter>
  </defs>
);