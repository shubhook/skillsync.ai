import { describe, expect, it } from 'vitest';
import { MAX_PIXEL_NAME, pixelName } from './pixelName';

describe('pixelName', () => {
  it('uses the known short form', () => {
    expect(pixelName('TypeScript')).toBe('TS');
    expect(pixelName('React.js')).toBe('React');
  });

  it('keeps short names as they are', () => {
    expect(pixelName('Go')).toBe('Go');
    expect(pixelName('Supabase')).toBe('Supabase');
  });

  it('shortens long custom names to initials or a prefix', () => {
    expect(pixelName('Bun runtime for edge workers')).toBe('BRFE');
    expect(pixelName('Microsoft.AspNetCore')).toBe('MA');
    expect(pixelName('Elasticsearch')).toBe('Elasti');
  });

  it('never returns more than the panel can show', () => {
    for (const name of ['A very long name with many words', 'Supercalifragilistic', 'x'.repeat(50)]) {
      expect(pixelName(name).length).toBeLessThanOrEqual(MAX_PIXEL_NAME);
    }
  });
});
