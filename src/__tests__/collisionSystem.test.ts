import { describe, it, expect, beforeAll } from 'vitest';
import { checkCollision } from '../engine/collisionSystem';
import { loadGameConfig, loadLevels } from '../config';

// Load config once for all engine tests that might need it
beforeAll(async () => {
  // Mock fetch for the node environment
  global.fetch = async (url) => {
    const fs = await import('fs');
    const path = await import('path');
    // Vite runs tests from the project root
    const filePath = path.join(process.cwd(), 'public', url.toString());
    const fileContent = fs.readFileSync(filePath, 'utf-8');
    return new Response(fileContent, {
      headers: { 'Content-Type': 'application/json' },
    });
  };
  await loadGameConfig();
  await loadLevels();
});

describe('Engine: Collision System', () => {
    const objA = { position: { x: 10, y: 10 }, size: { width: 20, height: 20 } };

    it('should return true for overlapping objects', () => {
        const objB = { position: { x: 20, y: 20 }, size: { width: 20, height: 20 } };
        expect(checkCollision(objA, objB)).toBe(true);
    });

    it('should return false for non-overlapping objects', () => {
        const objB = { position: { x: 40, y: 40 }, size: { width: 20, height: 20 } };
        expect(checkCollision(objA, objB)).toBe(false);
    });

    it('should return false for objects touching at the edge', () => {
        const objB = { position: { x: 30, y: 10 }, size: { width: 20, height: 20 } };
        expect(checkCollision(objA, objB)).toBe(false);
    });

    it('should return true for an object fully contained within another', () => {
        const objB = { position: { x: 12, y: 12 }, size: { width: 5, height: 5 } };
        expect(checkCollision(objA, objB)).toBe(true);
    });

    it('should return true when an object is a container for another', () => {
        const container = { position: { x: 0, y: 0 }, size: { width: 100, height: 100 } };
        expect(checkCollision(objA, container)).toBe(true);
    });
});
