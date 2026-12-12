import { describe, expect, it } from 'vitest';
import { timeAgo } from './timeAgo';

const NOW = Date.UTC(2026, 11, 12, 12, 0, 0);

describe('timeAgo', () => {
  it('says just now for the first 45 seconds', () => {
    expect(timeAgo(NOW - 10_000, NOW)).toBe('just now');
    expect(timeAgo(NOW + 5_000, NOW)).toBe('just now');
  });

  it('counts minutes, then hours', () => {
    expect(timeAgo(NOW - 4 * 60_000, NOW)).toBe('4 min ago');
    expect(timeAgo(NOW - 2 * 3_600_000, NOW)).toBe('2 h ago');
  });

  it('falls back to a date after a day', () => {
    expect(timeAgo(NOW - 3 * 86_400_000, NOW)).not.toMatch(/ago/);
  });
});
