import { describe, expect, it } from 'vitest';
import { getErrorMessage } from './errors';

describe('getErrorMessage', () => {
  it('uses a normal Error message', () => {
    expect(getErrorMessage(new Error('Network unavailable'))).toBe(
      'Network unavailable',
    );
  });

  it('uses the supplied fallback for an unknown value', () => {
    expect(getErrorMessage(null, 'Could not load')).toBe('Could not load');
  });
});
