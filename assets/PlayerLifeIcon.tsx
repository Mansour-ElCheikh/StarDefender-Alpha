import React from 'react';
import { SvgDefs } from './SVGIcons';

export const PlayerLifeIcon: React.FC = () => (
  <div className="w-5 h-5 transform -rotate-90">
    <svg viewBox="0 0 50 25" className="w-full h-full overflow-visible">
      <SvgDefs />
      <g filter="url(#neon-glow-cyan)">
        {/* Main Body */}
        <path
          d="M25,2 L48,15 L48,20 L2,20 L2,15 Z"
          fill="#083344"
          stroke="#06b6d4"
          strokeWidth="1.5"
        />
        {/* Cockpit */}
        <path d="M22,8 L28,8 L32,14 L18,14 Z" fill="#0e7490" stroke="#67e8f9" strokeWidth="1" />
      </g>
    </svg>
  </div>
);
