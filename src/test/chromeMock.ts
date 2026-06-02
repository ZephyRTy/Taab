export function installChromeStorageMock(initial: Record<string, unknown> = {}) {
  const store = { ...initial };
  vi.stubGlobal('chrome', {
    storage: {
      sync: {
        get: vi.fn(async (key: string) => ({ [key]: store[key] })),
        set: vi.fn(async (value: Record<string, unknown>) => {
          Object.assign(store, value);
        }),
      },
    },
    action: {
      setBadgeText: vi.fn(async () => undefined),
      onClicked: { addListener: vi.fn() },
    },
  });
  return store;
}
