// FIX: Add React import for React.RefObject type.
import React, { useEffect, useRef } from 'react';
import type { InputState } from '../types';
// FIX: Import GAME_HEIGHT to resolve reference error.
import { GAME_WIDTH, GAME_HEIGHT, KEY_BINDINGS } from '../constants';
import { gameConfig } from '../src/config';
import { useGameStore } from '../contexts/GameContext';

export const useInputHandler = (gameAreaRef: React.RefObject<HTMLDivElement>) => {
    const inputStateRef = useRef<InputState>({
        keysPressed: {},
        mousePosition: { x: GAME_WIDTH / 2, y: GAME_HEIGHT - gameConfig.player!.size.height - gameConfig.player!.startYPadding },
        isFiring: false,
        isTouchActive: false,
    });
    
    const { setIsFiring } = useGameStore.getState();

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            inputStateRef.current.keysPressed[e.key] = true;
            if (e.key === KEY_BINDINGS.FIRE) {
                e.preventDefault();
                setIsFiring(true);
            }
        };

        const handleKeyUp = (e: KeyboardEvent) => {
            delete inputStateRef.current.keysPressed[e.key];
            if (e.key === KEY_BINDINGS.FIRE) {
                e.preventDefault();
                setIsFiring(false);
            }
        };
        
        const handleMouseMove = (e: MouseEvent) => {
            if (!gameAreaRef.current || inputStateRef.current.isTouchActive) return;
            const scale = useGameStore.getState().uiScale;
            const rect = gameAreaRef.current.getBoundingClientRect();
            inputStateRef.current.mousePosition = { 
                x: (e.clientX - rect.left) / scale, 
                y: (e.clientY - rect.top) / scale 
            };
        };
        
        const handleMouseDown = (e: MouseEvent) => {
            if (inputStateRef.current.isTouchActive) return;
            setIsFiring(true);
        };

        const handleMouseUp = (e: MouseEvent) => {
            if (inputStateRef.current.isTouchActive) return;
            setIsFiring(false);
        };

        const handleTouchStart = (e: TouchEvent) => {
            e.preventDefault();
            inputStateRef.current.isTouchActive = true;
            if (!gameAreaRef.current) return;
            const scale = useGameStore.getState().uiScale;
            const rect = gameAreaRef.current.getBoundingClientRect();
            const touch = e.touches[0];
            inputStateRef.current.mousePosition = {
                x: (touch.clientX - rect.left) / scale,
                y: (touch.clientY - rect.top) / scale
            };
        };

        const handleTouchMove = (e: TouchEvent) => {
            e.preventDefault();
            if (!gameAreaRef.current) return;
            const scale = useGameStore.getState().uiScale;
            const rect = gameAreaRef.current.getBoundingClientRect();
            const touch = e.touches[0];
            inputStateRef.current.mousePosition = {
                x: (touch.clientX - rect.left) / scale,
                y: (touch.clientY - rect.top) / scale
            };
        };

        const handleTouchEnd = (e: TouchEvent) => {
            e.preventDefault();
            // isFiring is handled by the dedicated button
            inputStateRef.current.isTouchActive = false;
        };

        const gameAreaEl = gameAreaRef.current;

        // Standard listeners
        window.addEventListener('keydown', handleKeyDown);
        window.addEventListener('keyup', handleKeyUp);
        gameAreaEl?.addEventListener('mousemove', handleMouseMove);
        gameAreaEl?.addEventListener('mousedown', handleMouseDown);
        gameAreaEl?.addEventListener('mouseup', handleMouseUp);
        
        // Touch Listeners
        gameAreaEl?.addEventListener('touchstart', handleTouchStart);
        gameAreaEl?.addEventListener('touchmove', handleTouchMove);
        gameAreaEl?.addEventListener('touchend', handleTouchEnd);
        gameAreaEl?.addEventListener('touchcancel', handleTouchEnd);
        
        return () => {
            window.removeEventListener('keydown', handleKeyDown);
            window.removeEventListener('keyup', handleKeyUp);
            gameAreaEl?.removeEventListener('mousemove', handleMouseMove);
            gameAreaEl?.removeEventListener('mousedown', handleMouseDown);
            gameAreaEl?.removeEventListener('mouseup', handleMouseUp);
            gameAreaEl?.removeEventListener('touchstart', handleTouchStart);
            gameAreaEl?.removeEventListener('touchmove', handleTouchMove);
            gameAreaEl?.removeEventListener('touchend', handleTouchEnd);
            gameAreaEl?.removeEventListener('touchcancel', handleTouchEnd);
        };
    }, [gameAreaRef, setIsFiring]);
    
    return inputStateRef;
};
