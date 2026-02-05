/**
 * CI test: collision system (pure, no config needed).
 * Full engine tests run in browser with ?run_tests=true.
 */
import { describe, it, expect } from 'vitest';
import { checkCollision } from '../engine/collisionSystem';

describe('checkCollision', () => {
  const objA = { position: { x: 10, y: 10 }, size: { width: 20, height: 20 } };

  it('returns true for overlapping objects', () => {
    const objB = { position: { x: 20, y: 20 }, size: { width: 20, height: 20 } };
    expect(checkCollision(objA, objB)).toBe(true);
  });

  it('returns false for non-overlapping objects', () => {
    const objB = { position: { x: 40, y: 40 }, size: { width: 20, height: 20 } };
    expect(checkCollision(objA, objB)).toBe(false);
  });

  it('returns false for objects touching at the edge', () => {
    const objB = { position: { x: 30, y: 10 }, size: { width: 20, height: 20 } };
    expect(checkCollision(objA, objB)).toBe(false);
  });
});
