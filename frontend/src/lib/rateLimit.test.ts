import { describe, expect, it } from 'vitest';
import { formatWait, retryAfterSeconds } from './rateLimit';

const NOW = Date.UTC(2026, 11, 12, 12, 0, 0);

describe('retryAfterSeconds', () => {
  it('reads Retry-After as seconds', () => {
    expect(retryAfterSeconds(new Headers({ 'Retry-After': '42' }), NOW)).toBe(42);
  });

  it('reads Retry-After as an HTTP date', () => {
    const date = new Date(NOW + 30_000).toUTCString();
    expect(retryAfterSeconds(new Headers({ 'Retry-After': date }), NOW)).toBe(30);
  });

  it('falls back to RateLimit-Reset', () => {
    expect(retryAfterSeconds(new Headers({ 'RateLimit-Reset': '17' }), NOW)).toBe(17);
  });

  it('returns null without a usable header', () => {
    expect(retryAfterSeconds(new Headers(), NOW)).toBeNull();
    expect(retryAfterSeconds(new Headers({ 'Retry-After': 'soon' }), NOW)).toBeNull();
  });

  it('keeps the wait between 1 second and 1 hour', () => {
    expect(retryAfterSeconds(new Headers({ 'Retry-After': '0' }), NOW)).toBe(1);
    expect(retryAfterSeconds(new Headers({ 'Retry-After': '999999' }), NOW)).toBe(3600);
    expect(retryAfterSeconds(new Headers({ 'Retry-After': new Date(NOW - 5_000).toUTCString() }), NOW)).toBe(1);
  });
});

describe('formatWait', () => {
  it('shows seconds under a minute and minutes after', () => {
    expect(formatWait(42)).toBe('42s');
    expect(formatWait(60)).toBe('1 min');
    expect(formatWait(61)).toBe('2 min');
  });
});
