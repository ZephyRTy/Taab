import type { ExtensionState } from '../types';
import { createDefaultState } from './defaultState';

const STORAGE_KEY = 'extensionState';

export async function loadState(): Promise<ExtensionState> {
  const result = await chrome.storage.sync.get(STORAGE_KEY);
  return (result[STORAGE_KEY] as ExtensionState) ?? createDefaultState();
}

export async function saveState(state: ExtensionState): Promise<void> {
  await chrome.storage.sync.set({ [STORAGE_KEY]: state });
}

export async function updateState(
  updater: (state: ExtensionState) => ExtensionState,
): Promise<ExtensionState> {
  const current = await loadState();
  const next = updater(current);
  await saveState(next);
  return next;
}
