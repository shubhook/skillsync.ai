import { describe, expect, it } from 'vitest';
import { readUrlState, stateKey, writeUrlState } from './urlState';

describe('urlState', () => {
  it('round-trips stack and preferences', () => {
    const state = {
      stack: ['React.js', 'C/C++', 'Ruby on Rails'],
      preferences: { level: 'Beginner' as const, timeBudget: 'weeks' as const, goal: 'learning' as const, interests: ['Health', 'Dev tools'] },
    };
    expect(readUrlState(writeUrlState(state))).toEqual(state);
  });

  it('writes nothing for an empty state', () => {
    expect(writeUrlState({ stack: [], preferences: { interests: [] } })).toBe('');
  });

  it('ignores unknown values and caps interests', () => {
    const state = readUrlState('?level=Expert&time=forever&goal=fun&interests=Health,Nope,Games,Music,Travel');
    expect(state.preferences).toEqual({ level: undefined, timeBudget: undefined, goal: undefined, interests: ['Health', 'Games', 'Music'] });
  });
});

describe('stateKey', () => {
  const prefs = { level: 'Beginner' as const, interests: ['Games', 'Health'] };

  it('ignores stack order and case', () => {
    expect(stateKey({ stack: ['Go', 'PostgreSQL'], preferences: prefs })).toBe(
      stateKey({ stack: ['postgresql', 'go'], preferences: { ...prefs, interests: ['Health', 'Games'] } }),
    );
  });

  it('changes when a preference changes', () => {
    expect(stateKey({ stack: ['Go'], preferences: prefs })).not.toBe(
      stateKey({ stack: ['Go'], preferences: { ...prefs, level: 'Advanced' } }),
    );
  });
});
