import type { ExtensionState } from '../types';

export function createDefaultState(): ExtensionState {
  return {
    version: 1,
    bookmarks: {},
    groups: {},
    gridItems: [],
    settings: { theme: 'system' },
    updatedAt: Date.now(),
  };
}
