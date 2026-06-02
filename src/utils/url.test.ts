import { describe, expect, it } from 'vitest';
import { fallbackTitleFromUrl, normalizeUrl } from './url';

describe('normalizeUrl', () => {
  it('removes hash and trailing slash', () => {
    expect(normalizeUrl('https://example.com/path/#section')).toBe('https://example.com/path');
  });

  it('keeps query parameters', () => {
    expect(normalizeUrl('https://example.com/search?q=test')).toBe('https://example.com/search?q=test');
  });
});

describe('fallbackTitleFromUrl', () => {
  it('uses hostname without www prefix', () => {
    expect(fallbackTitleFromUrl('https://www.example.com/docs')).toBe('example.com');
  });
});
