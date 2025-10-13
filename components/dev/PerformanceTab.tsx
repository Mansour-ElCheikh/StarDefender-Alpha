import React, { useRef, useEffect } from 'react';
import { performanceDataRef } from '../../contexts/GameContext';
import { TARGET_FRAME_TIME } from '../../constants';

interface PerformanceTabProps {
    isGameRunning: boolean;
}

const GRAPH_HEIGHT = 120;
const GRAPH_WIDTH = 400; // should match parent container width minus padding
const MAX_FRAME_TIME = 50; // ms, for graph scaling (corresponds to 20 FPS)

export const PerformanceTab: React.FC<PerformanceTabProps> = ({ isGameRunning }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    // FIX: Initialize useRef with null and update type to handle null value, consistent with other parts of the app.
    const animationFrameId = useRef<number | null>(null);
    const latestFps = useRef<number>(0);
    const latestLogicTime = useRef<number>(0);
    const latestFrameTime = useRef<number>(0);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        
        const draw = () => {
            const data = performanceDataRef.current;
            if (!data || data.length === 0) {
                 animationFrameId.current = requestAnimationFrame(draw);
                 return;
            }
            const lastDataPoint = data[data.length-1];
            latestFrameTime.current = lastDataPoint.frameTime;
            latestFps.current = 1000 / lastDataPoint.frameTime;
            latestLogicTime.current = lastDataPoint.logicTime;

            ctx.clearRect(0, 0, GRAPH_WIDTH, GRAPH_HEIGHT);
            
            // Draw background guides
            ctx.strokeStyle = '#4b5563'; // gray-600
            ctx.lineWidth = 0.5;
            ctx.beginPath();
            // 60 FPS line
            const y60 = GRAPH_HEIGHT - (TARGET_FRAME_TIME / MAX_FRAME_TIME) * GRAPH_HEIGHT;
            ctx.moveTo(0, y60);
            ctx.lineTo(GRAPH_WIDTH, y60);
             // 30 FPS line
            const y30 = GRAPH_HEIGHT - ((1000/30) / MAX_FRAME_TIME) * GRAPH_HEIGHT;
            ctx.moveTo(0, y30);
            ctx.lineTo(GRAPH_WIDTH, y30);
            ctx.stroke();

            // Draw frame time (yellow)
            ctx.strokeStyle = '#facc15'; // yellow-400
            ctx.lineWidth = 2;
            ctx.beginPath();
            data.forEach((d, i) => {
                const x = (i / (data.length -1)) * GRAPH_WIDTH;
                const y = GRAPH_HEIGHT - (Math.min(d.frameTime, MAX_FRAME_TIME) / MAX_FRAME_TIME) * GRAPH_HEIGHT;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.stroke();

            // Draw logic time (pink)
            ctx.strokeStyle = '#ec4899'; // pink-500
            ctx.lineWidth = 1;
            ctx.beginPath();
            data.forEach((d, i) => {
                const x = (i / (data.length -1)) * GRAPH_WIDTH;
                const y = GRAPH_HEIGHT - (Math.min(d.logicTime, MAX_FRAME_TIME) / MAX_FRAME_TIME) * GRAPH_HEIGHT;
                if (i === 0) ctx.moveTo(x, y);
                else ctx.lineTo(x, y);
            });
            ctx.stroke();

            animationFrameId.current = requestAnimationFrame(draw);
        };

        draw();

        return () => {
            if (animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
        };

    }, []);

    return (
        <div className="space-y-2 p-1">
             <h3 className="text-base text-purple-300">Performance Monitor</h3>
             {!isGameRunning && <p className="text-sm text-yellow-400">Start a game to see performance data.</p>}
            <div className="bg-gray-800 p-2 border border-purple-500/50">
                 <div className="flex justify-around text-center mb-2">
                    <div>
                        <div className="text-xs text-gray-400">FPS</div>
                        <div className="text-2xl font-mono text-yellow-400">{isGameRunning ? latestFps.current.toFixed(1) : '0.0'}</div>
                    </div>
                    <div>
                        <div className="text-xs text-gray-400">Frame Time</div>
                        <div className="text-2xl font-mono text-yellow-400">{isGameRunning ? latestFrameTime.current.toFixed(1) : '0.0'}ms</div>
                    </div>
                     <div>
                        <div className="text-xs text-gray-400">Logic Time</div>
                        <div className="text-2xl font-mono text-pink-500">{isGameRunning ? latestLogicTime.current.toFixed(1) : '0.0'}ms</div>
                    </div>
                </div>
                <canvas ref={canvasRef} width={GRAPH_WIDTH} height={GRAPH_HEIGHT} className="bg-black/50" />
                <div className="text-xs text-gray-400 mt-1 flex justify-between">
                    <span>Frame Time (ms)</span>
                    <div className="flex space-x-4">
                        <span className="text-gray-400">60fps line</span>
                        <span className="text-gray-400">30fps line</span>
                    </div>
                </div>
            </div>
        </div>
    );
};
