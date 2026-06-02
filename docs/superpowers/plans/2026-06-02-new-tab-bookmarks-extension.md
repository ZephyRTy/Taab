# New Tab Bookmarks Extension Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a Chrome/Edge Manifest V3 new tab extension for synced bookmark cards, grouped grid blocks, and custom icons.

**Architecture:** Create a Vite + React + TypeScript extension project. Keep Chrome APIs behind small adapter modules, store all app state in `chrome.storage.sync`, and keep grid/group state transitions in pure functions with unit tests.

**Tech Stack:** TypeScript, React, Vite, Vitest, Chrome Manifest V3, `@dnd-kit/core` for drag interactions.

---

## File Structure

- Create `package.json`: scripts and dependencies.
- Create `tsconfig.json`, `tsconfig.node.json`, `vite.config.ts`, `vitest.config.ts`: TypeScript, build, and test config.
- Create `index.html`: Vite entry for the new tab app.
- Create `public/manifest.json`: MV3 manifest copied into build output.
- Create `public/icons/icon.svg`: basic extension icon for local testing.
- Create `src/background.ts`: toolbar action one-click save flow.
- Create `src/main.tsx`: React entry.
- Create `src/App.tsx`: new tab UI composition.
- Create `src/styles.css`: grid, cards, dialogs, popover, toast styling.
- Create `src/types.ts`: shared app state types.
- Create `src/storage/defaultState.ts`: default state factory.
- Create `src/storage/chromeStorage.ts`: `chrome.storage.sync` adapter.
- Create `src/storage/bookmarkActions.ts`: pure state transition helpers.
- Create `src/utils/url.ts`: URL normalization and fallback labels.
- Create `src/utils/icon.ts`: favicon fallback and custom image compression.
- Create `src/components/BookmarkCard.tsx`: bookmark card.
- Create `src/components/GroupCard.tsx`: merged group grid card.
- Create `src/components/BookmarkDialog.tsx`: add/edit dialog.
- Create `src/components/GroupPopover.tsx`: group popover.
- Create `src/components/Toast.tsx`: transient feedback.
- Create `src/test/chromeMock.ts`: Chrome API mock for tests.
- Create `src/storage/bookmarkActions.test.ts`: state transition tests.
- Create `src/utils/url.test.ts`: URL helper tests.
- Create `src/utils/icon.test.ts`: icon helper tests.

## Task 1: Project Scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `tsconfig.node.json`
- Create: `vite.config.ts`
- Create: `vitest.config.ts`
- Create: `index.html`
- Create: `.gitignore`

- [ ] **Step 1: Create package config**

Write `package.json`:

```json
{
  "name": "new-tab-bookmarks-extension",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite --host 127.0.0.1",
    "build": "tsc -p tsconfig.json && vite build",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc -p tsconfig.json --noEmit"
  },
  "dependencies": {
    "@dnd-kit/core": "^6.1.0",
    "@dnd-kit/sortable": "^8.0.0",
    "@dnd-kit/utilities": "^3.2.2",
    "@vitejs/plugin-react": "^4.3.1",
    "vite": "^5.4.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@types/chrome": "^0.0.268",
    "@types/react": "^18.3.3",
    "@types/react-dom": "^18.3.0",
    "jsdom": "^24.1.1",
    "typescript": "^5.5.4",
    "vitest": "^2.0.5"
  }
}
```

- [ ] **Step 2: Create TypeScript configs**

Write `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "useDefineForClassFields": true,
    "lib": ["DOM", "DOM.Iterable", "ES2022"],
    "allowJs": false,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "types": ["chrome", "vitest/globals"]
  },
  "include": ["src", "vite.config.ts", "vitest.config.ts"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

Write `tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "allowSyntheticDefaultImports": true
  },
  "include": ["vite.config.ts", "vitest.config.ts"]
}
```

- [ ] **Step 3: Create Vite configs**

Write `vite.config.ts`:

```ts
import { resolve } from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        newtab: resolve(__dirname, 'index.html'),
        background: resolve(__dirname, 'src/background.ts')
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'assets/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]'
      }
    }
  }
});
```

Write `vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true
  }
});
```

- [ ] **Step 4: Create HTML and ignore file**

Write `index.html`:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Bookmarks</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

Write `.gitignore`:

```gitignore
node_modules/
dist/
.DS_Store
.superpowers/
```

- [ ] **Step 5: Install dependencies**

Run: `npm install`

Expected: `package-lock.json` is created and dependencies install successfully.

- [ ] **Step 6: Run empty build check**

Run: `npm run typecheck`

Expected: FAIL because `src/background.ts` and `src/main.tsx` do not exist yet.

## Task 2: Manifest And Extension Shell

**Files:**
- Create: `public/manifest.json`
- Create: `public/icons/icon.svg`
- Create: `src/background.ts`
- Create: `src/main.tsx`
- Create: `src/App.tsx`
- Create: `src/styles.css`

- [ ] **Step 1: Create MV3 manifest**

Write `public/manifest.json`:

```json
{
  "manifest_version": 3,
  "name": "Grouped Grid Bookmarks",
  "version": "0.1.0",
  "description": "A synced bookmark grid for your new tab page.",
  "permissions": ["storage", "activeTab"],
  "action": {
    "default_title": "Save current page"
  },
  "background": {
    "service_worker": "background.js",
    "type": "module"
  },
  "chrome_url_overrides": {
    "newtab": "index.html"
  },
  "icons": {
    "128": "icons/icon.svg"
  }
}
```

- [ ] **Step 2: Create icon**

Write `public/icons/icon.svg`:

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128">
  <rect width="128" height="128" rx="28" fill="#111827"/>
  <rect x="24" y="24" width="34" height="34" rx="10" fill="#22c55e"/>
  <rect x="70" y="24" width="34" height="34" rx="10" fill="#38bdf8"/>
  <rect x="24" y="70" width="80" height="34" rx="10" fill="#a78bfa"/>
</svg>
```

- [ ] **Step 3: Create temporary app shell**

Write `src/main.tsx`:

```tsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './styles.css';

createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

Write `src/App.tsx`:

```tsx
export function App() {
  return (
    <main className="app-shell">
      <section className="hero">
        <p className="eyebrow">New Tab</p>
        <h1>Grouped Grid Bookmarks</h1>
        <p>Save pages, customize icons, and merge bookmarks into grid groups.</p>
      </section>
    </main>
  );
}
```

Write `src/styles.css`:

```css
:root {
  color: #e5e7eb;
  background: #0f172a;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  min-width: 320px;
  min-height: 100vh;
}

button,
input {
  font: inherit;
}

.app-shell {
  min-height: 100vh;
  padding: 40px;
}

.hero {
  max-width: 760px;
}

.eyebrow {
  color: #38bdf8;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  font-size: clamp(40px, 8vw, 88px);
  line-height: 0.95;
}
```

- [ ] **Step 4: Create no-op background**

Write `src/background.ts`:

```ts
chrome.action.onClicked.addListener(async () => {
  await chrome.action.setBadgeText({ text: 'Soon' });
  window.setTimeout(() => {
    void chrome.action.setBadgeText({ text: '' });
  }, 1200);
});
```

- [ ] **Step 5: Verify shell builds**

Run: `npm run build`

Expected: PASS and `dist/manifest.json`, `dist/index.html`, `dist/background.js` exist.

## Task 3: Types And Pure Bookmark Actions

**Files:**
- Create: `src/types.ts`
- Create: `src/storage/defaultState.ts`
- Create: `src/utils/url.ts`
- Create: `src/storage/bookmarkActions.ts`
- Create: `src/storage/bookmarkActions.test.ts`
- Create: `src/utils/url.test.ts`

- [ ] **Step 1: Write URL helper tests**

Write `src/utils/url.test.ts`:

```ts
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
```

- [ ] **Step 2: Write action tests**

Write `src/storage/bookmarkActions.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { createBookmark, createGroupFromBookmarks, deleteBookmark, upsertBookmarkFromPage } from './bookmarkActions';
import { createDefaultState } from './defaultState';

describe('upsertBookmarkFromPage', () => {
  it('creates a bookmark and grid item', () => {
    const state = createDefaultState();
    const next = upsertBookmarkFromPage(state, {
      title: 'Example',
      url: 'https://example.com/',
      favIconUrl: 'https://example.com/favicon.ico'
    });

    expect(Object.values(next.bookmarks)).toHaveLength(1);
    expect(next.gridItems).toHaveLength(1);
    expect(Object.values(next.bookmarks)[0].title).toBe('Example');
  });

  it('updates an existing bookmark instead of duplicating it', () => {
    const state = createDefaultState();
    const first = upsertBookmarkFromPage(state, { title: 'Old', url: 'https://example.com/' });
    const second = upsertBookmarkFromPage(first, { title: 'New', url: 'https://example.com/#hash' });

    expect(Object.values(second.bookmarks)).toHaveLength(1);
    expect(Object.values(second.bookmarks)[0].title).toBe('New');
    expect(second.gridItems).toHaveLength(1);
  });
});

describe('createGroupFromBookmarks', () => {
  it('moves two bookmark grid items into a new group item', () => {
    const state = createDefaultState();
    const withA = createBookmark(state, { title: 'A', url: 'https://a.com' });
    const withB = createBookmark(withA, { title: 'B', url: 'https://b.com' });
    const [a, b] = Object.keys(withB.bookmarks);

    const next = createGroupFromBookmarks(withB, a, b);

    expect(Object.values(next.groups)).toHaveLength(1);
    expect(Object.values(next.groups)[0].bookmarkIds).toEqual([a, b]);
    expect(next.gridItems).toHaveLength(1);
    expect(next.gridItems[0].type).toBe('group');
  });
});

describe('deleteBookmark', () => {
  it('removes empty groups after deleting grouped bookmarks', () => {
    const state = createDefaultState();
    const withA = createBookmark(state, { title: 'A', url: 'https://a.com' });
    const withB = createBookmark(withA, { title: 'B', url: 'https://b.com' });
    const [a, b] = Object.keys(withB.bookmarks);
    const grouped = createGroupFromBookmarks(withB, a, b);
    const withoutA = deleteBookmark(grouped, a);
    const withoutB = deleteBookmark(withoutA, b);

    expect(Object.values(withoutB.groups)).toHaveLength(0);
    expect(withoutB.gridItems).toHaveLength(0);
  });
});
```

- [ ] **Step 3: Run tests to verify missing modules fail**

Run: `npm test -- src/utils/url.test.ts src/storage/bookmarkActions.test.ts`

Expected: FAIL with missing module errors.

- [ ] **Step 4: Implement types and defaults**

Write `src/types.ts`:

```ts
export type BookmarkIcon =
  | { type: 'favicon'; url: string }
  | { type: 'image'; dataUrl: string }
  | { type: 'fallback'; label: string };

export type Bookmark = {
  id: string;
  title: string;
  url: string;
  normalizedUrl: string;
  icon: BookmarkIcon;
  createdAt: number;
  updatedAt: number;
};

export type GridSize = 'small' | 'medium' | 'wide' | 'large';

export type Group = {
  id: string;
  title: string;
  bookmarkIds: string[];
  size: GridSize;
  createdAt: number;
  updatedAt: number;
};

export type GridItem = {
  id: string;
  type: 'bookmark' | 'group';
  refId: string;
  order: number;
  size: GridSize;
};

export type ExtensionState = {
  version: number;
  bookmarks: Record<string, Bookmark>;
  groups: Record<string, Group>;
  gridItems: GridItem[];
  settings: {
    theme: 'system' | 'light' | 'dark';
  };
  updatedAt: number;
};

export type PageInput = {
  title?: string;
  url: string;
  favIconUrl?: string;
};
```

Write `src/storage/defaultState.ts`:

```ts
import type { ExtensionState } from '../types';

export function createDefaultState(): ExtensionState {
  return {
    version: 1,
    bookmarks: {},
    groups: {},
    gridItems: [],
    settings: { theme: 'system' },
    updatedAt: Date.now()
  };
}
```

- [ ] **Step 5: Implement URL helpers**

Write `src/utils/url.ts`:

```ts
export function normalizeUrl(input: string): string {
  const url = new URL(input);
  url.hash = '';
  if (url.pathname !== '/') {
    url.pathname = url.pathname.replace(/\/$/, '');
  }
  if (url.pathname === '/') {
    url.pathname = '';
  }
  return url.toString().replace(/\/$/, '');
}

export function fallbackTitleFromUrl(input: string): string {
  const hostname = new URL(input).hostname;
  return hostname.replace(/^www\./, '');
}
```

- [ ] **Step 6: Implement bookmark actions**

Write `src/storage/bookmarkActions.ts`:

```ts
import type { Bookmark, ExtensionState, PageInput } from '../types';
import { fallbackTitleFromUrl, normalizeUrl } from '../utils/url';

function id(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}

function now(): number {
  return Date.now();
}

function touch(state: ExtensionState): ExtensionState {
  return { ...state, updatedAt: now() };
}

function makeBookmark(input: PageInput): Bookmark {
  const normalizedUrl = normalizeUrl(input.url);
  const title = input.title?.trim() || fallbackTitleFromUrl(input.url);
  const timestamp = now();

  return {
    id: id('bookmark'),
    title,
    url: input.url,
    normalizedUrl,
    icon: input.favIconUrl ? { type: 'favicon', url: input.favIconUrl } : { type: 'fallback', label: title.slice(0, 1).toUpperCase() },
    createdAt: timestamp,
    updatedAt: timestamp
  };
}

export function createBookmark(state: ExtensionState, input: PageInput): ExtensionState {
  const bookmark = makeBookmark(input);
  return touch({
    ...state,
    bookmarks: { ...state.bookmarks, [bookmark.id]: bookmark },
    gridItems: [
      ...state.gridItems,
      { id: id('grid'), type: 'bookmark', refId: bookmark.id, order: state.gridItems.length, size: 'small' }
    ]
  });
}

export function upsertBookmarkFromPage(state: ExtensionState, input: PageInput): ExtensionState {
  const normalizedUrl = normalizeUrl(input.url);
  const existing = Object.values(state.bookmarks).find((bookmark) => bookmark.normalizedUrl === normalizedUrl);
  if (!existing) {
    return createBookmark(state, input);
  }

  const title = input.title?.trim() || existing.title;
  return touch({
    ...state,
    bookmarks: {
      ...state.bookmarks,
      [existing.id]: {
        ...existing,
        title,
        icon: input.favIconUrl ? { type: 'favicon', url: input.favIconUrl } : existing.icon,
        updatedAt: now()
      }
    }
  });
}

export function createGroupFromBookmarks(state: ExtensionState, sourceId: string, targetId: string): ExtensionState {
  if (sourceId === targetId || !state.bookmarks[sourceId] || !state.bookmarks[targetId]) {
    return state;
  }

  const groupId = id('group');
  const gridItemId = id('grid');
  const timestamp = now();
  const firstOrder = Math.min(
    ...state.gridItems.filter((item) => item.refId === sourceId || item.refId === targetId).map((item) => item.order)
  );
  const remainingItems = state.gridItems.filter((item) => item.refId !== sourceId && item.refId !== targetId);

  return touch({
    ...state,
    groups: {
      ...state.groups,
      [groupId]: {
        id: groupId,
        title: 'New Group',
        bookmarkIds: [sourceId, targetId],
        size: 'wide',
        createdAt: timestamp,
        updatedAt: timestamp
      }
    },
    gridItems: [...remainingItems, { id: gridItemId, type: 'group', refId: groupId, order: firstOrder, size: 'wide' }]
      .sort((a, b) => a.order - b.order)
      .map((item, order) => ({ ...item, order }))
  });
}

export function deleteBookmark(state: ExtensionState, bookmarkId: string): ExtensionState {
  const { [bookmarkId]: _removed, ...bookmarks } = state.bookmarks;
  const groups = Object.fromEntries(
    Object.entries(state.groups)
      .map(([groupId, group]) => [groupId, { ...group, bookmarkIds: group.bookmarkIds.filter((id) => id !== bookmarkId), updatedAt: now() }] as const)
      .filter(([, group]) => group.bookmarkIds.length > 0)
  );
  const gridItems = state.gridItems
    .filter((item) => item.refId !== bookmarkId)
    .filter((item) => item.type !== 'group' || groups[item.refId])
    .map((item, order) => ({ ...item, order }));

  return touch({ ...state, bookmarks, groups, gridItems });
}
```

- [ ] **Step 7: Verify tests pass**

Run: `npm test -- src/utils/url.test.ts src/storage/bookmarkActions.test.ts`

Expected: PASS.

## Task 4: Chrome Storage Adapter And Background Save

**Files:**
- Create: `src/storage/chromeStorage.ts`
- Modify: `src/background.ts`
- Create: `src/test/chromeMock.ts`

- [ ] **Step 1: Create storage adapter**

Write `src/storage/chromeStorage.ts`:

```ts
import type { ExtensionState } from '../types';
import { createDefaultState } from './defaultState';

const STORAGE_KEY = 'extensionState';

export async function loadState(): Promise<ExtensionState> {
  const result = await chrome.storage.sync.get(STORAGE_KEY);
  return result[STORAGE_KEY] ?? createDefaultState();
}

export async function saveState(state: ExtensionState): Promise<void> {
  await chrome.storage.sync.set({ [STORAGE_KEY]: state });
}

export async function updateState(updater: (state: ExtensionState) => ExtensionState): Promise<ExtensionState> {
  const current = await loadState();
  const next = updater(current);
  await saveState(next);
  return next;
}
```

- [ ] **Step 2: Replace background no-op save**

Write `src/background.ts`:

```ts
import { upsertBookmarkFromPage } from './storage/bookmarkActions';
import { updateState } from './storage/chromeStorage';

async function setTemporaryBadge(text: string): Promise<void> {
  await chrome.action.setBadgeText({ text });
  window.setTimeout(() => {
    void chrome.action.setBadgeText({ text: '' });
  }, 1200);
}

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab.url || tab.url.startsWith('chrome://') || tab.url.startsWith('edge://')) {
    await setTemporaryBadge('Nope');
    return;
  }

  try {
    await updateState((state) =>
      upsertBookmarkFromPage(state, {
        title: tab.title,
        url: tab.url as string,
        favIconUrl: tab.favIconUrl
      })
    );
    await setTemporaryBadge('Saved');
  } catch {
    await setTemporaryBadge('Error');
  }
});
```

- [ ] **Step 3: Create Chrome mock for later tests**

Write `src/test/chromeMock.ts`:

```ts
export function installChromeStorageMock(initial: Record<string, unknown> = {}) {
  const store = { ...initial };
  vi.stubGlobal('chrome', {
    storage: {
      sync: {
        get: vi.fn(async (key: string) => ({ [key]: store[key] })),
        set: vi.fn(async (value: Record<string, unknown>) => {
          Object.assign(store, value);
        })
      }
    },
    action: {
      setBadgeText: vi.fn(async () => undefined),
      onClicked: { addListener: vi.fn() }
    }
  });
  return store;
}
```

- [ ] **Step 4: Verify build**

Run: `npm run build`

Expected: PASS.

## Task 5: New Tab UI And Basic CRUD

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/styles.css`
- Create: `src/components/BookmarkCard.tsx`
- Create: `src/components/BookmarkDialog.tsx`
- Create: `src/components/Toast.tsx`

- [ ] **Step 1: Create bookmark card**

Write `src/components/BookmarkCard.tsx`:

```tsx
import type { Bookmark } from '../types';

type Props = {
  bookmark: Bookmark;
  onEdit: () => void;
  onDelete: () => void;
};

export function BookmarkCard({ bookmark, onEdit, onDelete }: Props) {
  return (
    <article className="bookmark-card">
      <a className="bookmark-link" href={bookmark.url}>
        <span className="bookmark-icon">
          {bookmark.icon.type === 'favicon' || bookmark.icon.type === 'image' ? <img src={bookmark.icon.type === 'favicon' ? bookmark.icon.url : bookmark.icon.dataUrl} alt="" /> : bookmark.icon.label}
        </span>
        <span className="bookmark-title">{bookmark.title}</span>
      </a>
      <div className="card-actions">
        <button type="button" onClick={onEdit}>Edit</button>
        <button type="button" onClick={onDelete}>Delete</button>
      </div>
    </article>
  );
}
```

- [ ] **Step 2: Create add/edit dialog**

Write `src/components/BookmarkDialog.tsx`:

```tsx
import { FormEvent, useState } from 'react';
import type { Bookmark } from '../types';

type Props = {
  bookmark?: Bookmark;
  onCancel: () => void;
  onSave: (value: { title: string; url: string }) => void;
};

export function BookmarkDialog({ bookmark, onCancel, onSave }: Props) {
  const [title, setTitle] = useState(bookmark?.title ?? '');
  const [url, setUrl] = useState(bookmark?.url ?? '');
  const [error, setError] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      new URL(url);
      onSave({ title, url });
    } catch {
      setError('Enter a valid URL including https://');
    }
  }

  return (
    <div className="dialog-backdrop" role="presentation">
      <form className="dialog" onSubmit={submit}>
        <h2>{bookmark ? 'Edit bookmark' : 'Add bookmark'}</h2>
        <label>
          Title
          <input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Example" />
        </label>
        <label>
          URL
          <input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://example.com" />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <div className="dialog-actions">
          <button type="button" onClick={onCancel}>Cancel</button>
          <button type="submit">Save</button>
        </div>
      </form>
    </div>
  );
}
```

- [ ] **Step 3: Create toast**

Write `src/components/Toast.tsx`:

```tsx
type Props = {
  message: string;
};

export function Toast({ message }: Props) {
  if (!message) return null;
  return <div className="toast">{message}</div>;
}
```

- [ ] **Step 4: Implement app CRUD**

Replace `src/App.tsx`:

```tsx
import { useEffect, useState } from 'react';
import { BookmarkCard } from './components/BookmarkCard';
import { BookmarkDialog } from './components/BookmarkDialog';
import { Toast } from './components/Toast';
import { createBookmark, deleteBookmark } from './storage/bookmarkActions';
import { createDefaultState } from './storage/defaultState';
import { loadState, saveState } from './storage/chromeStorage';
import type { Bookmark, ExtensionState } from './types';

export function App() {
  const [state, setState] = useState<ExtensionState>(() => createDefaultState());
  const [editing, setEditing] = useState<Bookmark | undefined>();
  const [isAdding, setIsAdding] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => {
    void loadState().then(setState).catch(() => setToast('Failed to load bookmarks'));
  }, []);

  async function persist(next: ExtensionState, message: string) {
    const previous = state;
    setState(next);
    try {
      await saveState(next);
      setToast(message);
    } catch {
      setState(previous);
      setToast('Failed to save changes');
    }
  }

  const topLevelBookmarks = state.gridItems
    .filter((item) => item.type === 'bookmark')
    .sort((a, b) => a.order - b.order)
    .map((item) => state.bookmarks[item.refId])
    .filter(Boolean);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">New Tab</p>
          <h1>Bookmarks</h1>
        </div>
        <button type="button" className="primary-button" onClick={() => setIsAdding(true)}>Add bookmark</button>
      </header>
      <section className="grid">
        {topLevelBookmarks.map((bookmark) => (
          <BookmarkCard
            key={bookmark.id}
            bookmark={bookmark}
            onEdit={() => setEditing(bookmark)}
            onDelete={() => void persist(deleteBookmark(state, bookmark.id), 'Bookmark deleted')}
          />
        ))}
      </section>
      {(isAdding || editing) ? (
        <BookmarkDialog
          bookmark={editing}
          onCancel={() => {
            setIsAdding(false);
            setEditing(undefined);
          }}
          onSave={(value) => {
            const next = editing
              ? { ...state, bookmarks: { ...state.bookmarks, [editing.id]: { ...editing, ...value, updatedAt: Date.now() } }, updatedAt: Date.now() }
              : createBookmark(state, value);
            void persist(next, 'Bookmark saved');
            setIsAdding(false);
            setEditing(undefined);
          }}
        />
      ) : null}
      <Toast message={toast} />
    </main>
  );
}
```

- [ ] **Step 5: Replace styles**

Append to `src/styles.css`:

```css
.topbar {
  align-items: center;
  display: flex;
  justify-content: space-between;
  gap: 24px;
}

.primary-button,
.dialog-actions button,
.card-actions button {
  border: 0;
  border-radius: 999px;
  cursor: pointer;
  padding: 10px 14px;
}

.primary-button {
  background: #38bdf8;
  color: #082f49;
  font-weight: 800;
}

.grid {
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
  margin-top: 36px;
}

.bookmark-card {
  background: rgba(15, 23, 42, 0.78);
  border: 1px solid rgba(148, 163, 184, 0.22);
  border-radius: 24px;
  min-height: 150px;
  padding: 16px;
}

.bookmark-link {
  color: inherit;
  display: grid;
  gap: 12px;
  text-decoration: none;
}

.bookmark-icon {
  align-items: center;
  background: #1f2937;
  border-radius: 18px;
  display: flex;
  font-size: 24px;
  font-weight: 800;
  height: 58px;
  justify-content: center;
  overflow: hidden;
  width: 58px;
}

.bookmark-icon img {
  height: 100%;
  object-fit: cover;
  width: 100%;
}

.bookmark-title {
  font-weight: 700;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.card-actions {
  display: flex;
  gap: 8px;
  margin-top: 16px;
}

.dialog-backdrop {
  align-items: center;
  background: rgba(2, 6, 23, 0.74);
  display: flex;
  inset: 0;
  justify-content: center;
  position: fixed;
}

.dialog {
  background: #111827;
  border: 1px solid #334155;
  border-radius: 24px;
  display: grid;
  gap: 16px;
  padding: 24px;
  width: min(420px, calc(100vw - 32px));
}

.dialog label {
  display: grid;
  gap: 8px;
}

.dialog input {
  background: #020617;
  border: 1px solid #334155;
  border-radius: 12px;
  color: #e5e7eb;
  padding: 12px;
}

.dialog-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.form-error {
  color: #fca5a5;
}

.toast {
  background: #e5e7eb;
  border-radius: 999px;
  bottom: 24px;
  color: #020617;
  font-weight: 700;
  padding: 12px 16px;
  position: fixed;
  right: 24px;
}
```

- [ ] **Step 6: Verify build**

Run: `npm run build`

Expected: PASS.

## Task 6: Group Cards And Drag To Group

**Files:**
- Modify: `src/App.tsx`
- Create: `src/components/GroupCard.tsx`
- Create: `src/components/GroupPopover.tsx`

- [ ] **Step 1: Create group card**

Write `src/components/GroupCard.tsx`:

```tsx
import type { Bookmark, Group } from '../types';

type Props = {
  group: Group;
  bookmarks: Bookmark[];
  onOpen: () => void;
};

export function GroupCard({ group, bookmarks, onOpen }: Props) {
  return (
    <button type="button" className="group-card" onClick={onOpen}>
      <span className="group-title">{group.title}</span>
      <span className="group-icons">
        {bookmarks.slice(0, 4).map((bookmark) => (
          <span key={bookmark.id} className="mini-icon">
            {bookmark.icon.type === 'favicon' || bookmark.icon.type === 'image' ? <img src={bookmark.icon.type === 'favicon' ? bookmark.icon.url : bookmark.icon.dataUrl} alt="" /> : bookmark.icon.label}
          </span>
        ))}
      </span>
      <span className="group-count">{bookmarks.length} links</span>
    </button>
  );
}
```

- [ ] **Step 2: Create group popover**

Write `src/components/GroupPopover.tsx`:

```tsx
import type { Bookmark, Group } from '../types';

type Props = {
  group: Group;
  bookmarks: Bookmark[];
  onClose: () => void;
  onRemove: (bookmarkId: string) => void;
};

export function GroupPopover({ group, bookmarks, onClose, onRemove }: Props) {
  return (
    <div className="dialog-backdrop" role="presentation">
      <section className="dialog group-popover">
        <header className="popover-header">
          <h2>{group.title}</h2>
          <button type="button" onClick={onClose}>Close</button>
        </header>
        <div className="group-list">
          {bookmarks.map((bookmark) => (
            <div key={bookmark.id} className="group-row">
              <a href={bookmark.url}>{bookmark.title}</a>
              <button type="button" onClick={() => onRemove(bookmark.id)}>Remove</button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
```

- [ ] **Step 3: Wire drag grouping in App**

Modify `src/App.tsx` to use `@dnd-kit/core` sensors. The key behavior is: when `active.id` and `over.id` are bookmark IDs, call `createGroupFromBookmarks(state, active.id, over.id)` and persist.

```tsx
import { DndContext, DragEndEvent, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
```

Add inside `App`:

```tsx
const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 8 } }));

function handleDragEnd(event: DragEndEvent) {
  const sourceId = String(event.active.id);
  const targetId = event.over?.id ? String(event.over.id) : '';
  if (!targetId || sourceId === targetId) return;
  if (state.bookmarks[sourceId] && state.bookmarks[targetId]) {
    void persist(createGroupFromBookmarks(state, sourceId, targetId), 'Group created');
  }
}
```

Wrap the grid:

```tsx
<DndContext sensors={sensors} onDragEnd={handleDragEnd}>
  <section className="grid">...</section>
</DndContext>
```

- [ ] **Step 4: Add group styles**

Append to `src/styles.css`:

```css
.group-card {
  background: linear-gradient(135deg, rgba(56, 189, 248, 0.24), rgba(167, 139, 250, 0.24));
  border: 1px solid rgba(148, 163, 184, 0.32);
  border-radius: 24px;
  color: #e5e7eb;
  cursor: pointer;
  display: grid;
  gap: 14px;
  grid-column: span 2;
  min-height: 150px;
  padding: 18px;
  text-align: left;
}

.group-title {
  font-size: 18px;
  font-weight: 800;
}

.group-icons {
  display: flex;
}

.mini-icon {
  align-items: center;
  background: #111827;
  border: 2px solid #0f172a;
  border-radius: 14px;
  display: flex;
  font-weight: 800;
  height: 42px;
  justify-content: center;
  margin-right: -8px;
  overflow: hidden;
  width: 42px;
}

.mini-icon img {
  height: 100%;
  object-fit: cover;
  width: 100%;
}

.group-count {
  color: #cbd5e1;
}

.popover-header,
.group-row {
  align-items: center;
  display: flex;
  justify-content: space-between;
  gap: 12px;
}

.group-list {
  display: grid;
  gap: 12px;
}

.group-row a {
  color: #e5e7eb;
}
```

- [ ] **Step 5: Verify drag grouping manually**

Run: `npm run dev`

Expected: app opens locally; adding two bookmarks and dragging one onto another creates a group card.

## Task 7: Custom Icon Compression

**Files:**
- Create: `src/utils/icon.ts`
- Create: `src/utils/icon.test.ts`
- Modify: `src/components/BookmarkDialog.tsx`
- Modify: `src/storage/bookmarkActions.ts`

- [ ] **Step 1: Write icon helper test**

Write `src/utils/icon.test.ts`:

```ts
import { describe, expect, it } from 'vitest';
import { isIconWithinBudget } from './icon';

describe('isIconWithinBudget', () => {
  it('accepts data urls at or under 6 KB', () => {
    expect(isIconWithinBudget(`data:image/webp;base64,${'a'.repeat(1024)}`)).toBe(true);
  });

  it('rejects data urls over 6 KB', () => {
    expect(isIconWithinBudget(`data:image/webp;base64,${'a'.repeat(7000)}`)).toBe(false);
  });
});
```

- [ ] **Step 2: Implement icon helpers**

Write `src/utils/icon.ts`:

```ts
const MAX_ICON_BYTES = 6 * 1024;

export function isIconWithinBudget(dataUrl: string): boolean {
  return new Blob([dataUrl]).size <= MAX_ICON_BYTES;
}

export async function compressIcon(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is unavailable');
  context.clearRect(0, 0, 96, 96);
  context.drawImage(bitmap, 0, 0, 96, 96);
  const dataUrl = canvas.toDataURL('image/webp', 0.72);
  if (!isIconWithinBudget(dataUrl)) {
    throw new Error('Icon is too large after compression');
  }
  return dataUrl;
}
```

- [ ] **Step 3: Add icon upload to dialog**

Modify `BookmarkDialog` props:

```ts
onSave: (value: { title: string; url: string; iconDataUrl?: string }) => void;
```

Add state and file handler:

```tsx
const [iconDataUrl, setIconDataUrl] = useState('');

async function chooseIcon(file?: File) {
  if (!file) return;
  try {
    const { compressIcon } = await import('../utils/icon');
    setIconDataUrl(await compressIcon(file));
    setError('');
  } catch {
    setError('Choose a smaller icon image');
  }
}
```

Add input before errors:

```tsx
<label>
  Custom icon
  <input type="file" accept="image/*" onChange={(event) => void chooseIcon(event.currentTarget.files?.[0])} />
</label>
```

Change submit save:

```tsx
onSave({ title, url, iconDataUrl: iconDataUrl || undefined });
```

- [ ] **Step 4: Persist custom icon**

Modify `PageInput` in `src/types.ts`:

```ts
export type PageInput = {
  title?: string;
  url: string;
  favIconUrl?: string;
  iconDataUrl?: string;
};
```

Modify `makeBookmark` icon selection in `src/storage/bookmarkActions.ts`:

```ts
icon: input.iconDataUrl
  ? { type: 'image', dataUrl: input.iconDataUrl }
  : input.favIconUrl
    ? { type: 'favicon', url: input.favIconUrl }
    : { type: 'fallback', label: title.slice(0, 1).toUpperCase() },
```

- [ ] **Step 5: Verify tests and build**

Run: `npm test && npm run build`

Expected: PASS.

## Task 8: Final Verification

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Create README**

Write `README.md`:

```md
# Grouped Grid Bookmarks

Chrome/Edge Manifest V3 extension that replaces the new tab page with a synced bookmark grid.

## Features

- New tab bookmark grid
- One-click save from the extension toolbar icon
- Manual add, edit, and delete
- Drag bookmark onto bookmark to create a merged group card
- Group popover for opening and managing grouped links
- Favicon and compressed custom image icons
- `chrome.storage.sync` persistence

## Development

```bash
npm install
npm run dev
```

## Build

```bash
npm run build
```

Load `dist/` in Chrome or Edge with Developer Mode enabled.

## Test

```bash
npm test
npm run build
```
```

- [ ] **Step 2: Run full verification**

Run: `npm test && npm run build`

Expected: PASS.

- [ ] **Step 3: Manual browser extension verification**

Run: `npm run build`, then load `dist/` in Chrome/Edge Developer Mode.

Expected:

- New tab page opens bookmark grid.
- Add bookmark works.
- Toolbar action saves current page.
- Duplicate toolbar save updates existing bookmark.
- Drag bookmark onto bookmark creates a group card.
- Clicking group opens popover.
- Custom icon upload works for small images and rejects oversized images.

## Plan Self-Review

- Spec coverage: Chrome/Edge MV3, new tab override, one-click save, manual CRUD, grid, drag grouping, group popover, favicon/custom image icons, `storage.sync`, and no backend are covered.
- Placeholder scan: no TBD/TODO/implement-later placeholders remain.
- Type consistency: `Bookmark`, `Group`, `GridItem`, `ExtensionState`, and `PageInput` are defined before use and reused consistently.
