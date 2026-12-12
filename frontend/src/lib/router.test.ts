import { describe, expect, it } from 'vitest';
import { routeOf } from './router';

describe('routeOf', () => {
  it('maps paths to routes', () => {
    expect(routeOf('/')).toBe('home');
    expect(routeOf('/ideas')).toBe('ideas');
    expect(routeOf('/ideas/')).toBe('ideas');
  });

  it('sends unknown paths home', () => {
    expect(routeOf('/nope')).toBe('home');
    expect(routeOf('')).toBe('home');
  });
});
