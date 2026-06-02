import { describe, expect, it } from 'vitest';
import { isIconWithinBudget } from './icon';

describe('isIconWithinBudget', () => {
  it('accepts data urls at or under 6 KB', () => {
    expect(
      isIconWithinBudget(`data:image/webp;base64,${'a'.repeat(1024)}`),
    ).toBe(true);
  });

  it('rejects data urls over 6 KB', () => {
    expect(
      isIconWithinBudget(`data:image/webp;base64,${'a'.repeat(7000)}`),
    ).toBe(false);
  });
});
