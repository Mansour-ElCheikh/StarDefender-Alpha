// FIX: Add React import for React.RefObject type.
import React, { useEffect, useRef } from 'react';
import type { InputState } from '../types';
import { gameConfig } from '../src/config';
import { useGameStore } from '../contexts/GameContext';

// Movement threshold in pixels to prevent accidental input mode switches
const MOUSE_MOVEMENT_THRESHOLD = 2;

export const useInputHandler = (gameAreaRef: React.RefObject<HTMLDivElement>) => {
  const inputStateRef = useRef<InputState>({
    keysPressed: {},
    mousePosition: {
      x: gameConfig.engine!.gameWidth / 2,
      y:
        gameConfig.engine!.gameHeight -
        gameConfig.player!.size.height -
        gameConfig.player!.startYPadding,
    },
    isFiring: false,
    isTouchActive: false,
    activeInputMethod: 'mouse', // Default to mouse
  });

  useEffect(() => {
    const keyBindings = gameConfig.controls!.keyBindings;

    const handleKeyDown = (e: KeyboardEvent) => {
      inputStateRef.current.keysPressed[e.key] = true;
      if (e.key === keyBindings.fire) {
        e.preventDefault();
        inputStateRef.current.isFiring = true;
      }

      // If any movement key is pressed, switch to keyboard mode
      const movementKeys = [
        keyBindings.moveLeftPrimary,
        keyBindings.moveLeftSecondary,
        keyBindings.moveLeftSecondaryUpper,
        keyBindings.moveRightPrimary,
        keyBindings.moveRightSecondary,
        keyBindings.moveRightSecondaryUpper,
      ];
      if (movementKeys.includes(e.key)) {
        inputStateRef.current.activeInputMethod = 'keyboard';
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      delete inputStateRef.current.keysPressed[e.key];
      if (e.key === keyBindings.fire) {
        e.preventDefault();
        inputStateRef.current.isFiring = false;
      }
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!gameAreaRef.current || inputStateRef.current.isTouchActive) return;

      const scale = useGameStore.getState().uiScale;
      const rect = gameAreaRef.current.getBoundingClientRect();
      const newMousePosition = {
        x: (e.clientX - rect.left) / scale,
        y: (e.clientY - rect.top) / scale,
      };

      // Calculate movement delta to detect intentional mouse movement
      const deltaX = Math.abs(newMousePosition.x - inputStateRef.current.mousePosition.x);
      const deltaY = Math.abs(newMousePosition.y - inputStateRef.current.mousePosition.y);

      // Always update mouse position for smooth tracking
      inputStateRef.current.mousePosition = newMousePosition;

      // Only switch to mouse mode if there's significant movement
      if (deltaX > MOUSE_MOVEMENT_THRESHOLD || deltaY > MOUSE_MOVEMENT_THRESHOLD) {
        inputStateRef.current.activeInputMethod = 'mouse';
      }
    };

    const handleMouseDown = (_e: MouseEvent) => {
      if (inputStateRef.current.isTouchActive) return;
      // Set input method to mouse on click
      inputStateRef.current.activeInputMethod = 'mouse';
      inputStateRef.current.isFiring = true;
    };

    const handleMouseUp = (_e: MouseEvent) => {
      if (inputStateRef.current.isTouchActive) return;
      inputStateRef.current.isFiring = false;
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
        y: (touch.clientY - rect.top) / scale,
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
        y: (touch.clientY - rect.top) / scale,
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
  }, [gameAreaRef]);

  return inputStateRef;
};
