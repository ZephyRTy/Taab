# New Tab Bookmarks Extension Design

## Goal

Build a Chrome/Edge Manifest V3 browser extension that replaces the new tab page with a customizable bookmark grid. Users can save the current page from the extension icon, manage bookmarks in the new tab page, customize icons, and organize bookmarks into merged grid groups.

## Scope

### In Scope

- Chrome and Edge support via Manifest V3.
- New tab page override as the primary UI.
- Extension action for one-click saving of the current page.
- Manual bookmark creation, editing, deletion, and sorting in the new tab page.
- Grid layout with draggable bookmark cards.
- Group creation by dragging one bookmark onto another bookmark.
- Group cards displayed as merged blocks inside the same grid.
- Group popover for viewing and managing grouped bookmarks.
- Automatic favicon capture.
- Custom image icon upload or paste, compressed before storage.
- Data persistence and browser-account sync through `chrome.storage.sync`.

### Out of Scope

- Firefox support.
- Backend service, account system, or custom cloud sync.
- Multiple layout templates.
- Team sharing or collaborative collections.
- Syncing large original image assets.

## Architecture

The extension has four main parts.

### Manifest

`manifest.json` declares the MV3 extension configuration:

- `chrome_url_overrides.newtab` for the new tab page.
- `action` for the toolbar entry.
- `background.service_worker` for one-click save handling.
- Required permissions for v1: `storage` and `activeTab`. Do not request host permissions or broad `tabs` permission unless implementation proves `activeTab` is insufficient for the toolbar save flow.

### Background Service Worker

The service worker handles toolbar action clicks. It reads the active tab's `title`, `url`, and `favIconUrl`, then saves or updates the bookmark through the storage layer.

If the page already exists, it updates title/favicon metadata and avoids duplicate bookmark creation. Since a toolbar action click has no persistent UI by default, v1 feedback uses an action badge text such as `Saved` or `Exists` and clears it after a short delay.

### New Tab App

The new tab app is the main user interface. It renders the grid, add/edit dialogs, drag interactions, group cards, and group popover.

Responsibilities:

- Render bookmark and group grid items.
- Add, edit, delete, and open bookmarks.
- Drag to reorder grid items.
- Drag bookmark onto bookmark to create a group.
- Open group popover and manage group contents.
- Upload or paste custom icons.
- Show feedback for save failures and validation errors.

### Storage Layer

The storage layer is the only module that talks directly to `chrome.storage.sync`. UI and background code call storage functions instead of using Chrome APIs directly.

Responsibilities:

- Load and save the full extension state.
- Enforce state shape.
- Deduplicate bookmarks by URL.
- Apply simple migrations if the state schema changes later.
- Surface storage errors to callers.

## Data Model

```ts
type Bookmark = {
  id: string;
  title: string;
  url: string;
  icon: BookmarkIcon;
  createdAt: number;
  updatedAt: number;
};

type BookmarkIcon =
  | { type: 'favicon'; url: string }
  | { type: 'image'; dataUrl: string }
  | { type: 'fallback'; label: string };

type Group = {
  id: string;
  title: string;
  bookmarkIds: string[];
  size: GridSize;
  createdAt: number;
  updatedAt: number;
};

type GridItem = {
  id: string;
  type: 'bookmark' | 'group';
  refId: string;
  order: number;
  size: GridSize;
};

type GridSize = 'small' | 'medium' | 'wide' | 'large';

type ExtensionState = {
  version: number;
  bookmarks: Record<string, Bookmark>;
  groups: Record<string, Group>;
  gridItems: GridItem[];
  settings: {
    theme: 'system' | 'light' | 'dark';
  };
  updatedAt: number;
};
```

Bookmarks, groups, and grid placement are separate. This keeps bookmark data stable if layout behavior changes later.

## Core Flows

### One-Click Save

1. User clicks the extension icon.
2. Service worker reads the active tab.
3. Storage layer checks for an existing bookmark with the same normalized URL.
4. If it exists, update `title`, favicon metadata, and `updatedAt`.
5. If it does not exist, create a bookmark and append a grid item at the end.
6. Show lightweight success or duplicate feedback through extension UI affordances available in MV3.

### Manual Add

1. User opens add dialog from the new tab page.
2. User enters URL and optional title.
3. If title is empty, derive a fallback title from the URL hostname.
4. Use favicon if available; otherwise use fallback icon.
5. Save bookmark and append it to the grid.

### Custom Icon

1. User uploads or pastes an image.
2. The app draws it to a canvas at `96x96`.
3. The app compresses the result to a WebP data URL when supported, with a target budget of `6 KB` per icon.
4. If the compressed result is still over `6 KB`, show an error and keep the previous icon.
5. Save the compressed image icon with the bookmark.

### Drag Reorder

1. User drags a grid item over another grid position.
2. The app updates `gridItems.order`.
3. Storage layer persists the new order.

### Drag To Group

1. User drags bookmark A onto bookmark B.
2. The app creates a new group with A and B.
3. Bookmark grid items for A and B are removed from top-level `gridItems`.
4. A group grid item is inserted in their place.
5. The group card appears as a merged block in the grid.

### Group Popover

1. User clicks a group card.
2. A popover opens over the grid.
3. The popover shows group title and contained bookmarks.
4. User can open links, rename the group, remove bookmarks from the group, or delete the group.
5. If a group becomes empty, delete the group and its grid item.

## Error Handling

- Storage write failure: show an error toast and keep the previous persisted state.
- Duplicate URL: do not create a second bookmark; update the existing bookmark metadata.
- Missing favicon: use a fallback icon based on the URL hostname or title initial.
- Oversized custom icon: reject the image after compression if it still exceeds `6 KB`.
- Sync conflict: use last-write-wins based on `updatedAt`.
- Invalid URL in manual add: block save and show inline validation.

## UI Direction

The default view is a clean bookmark grid. Individual bookmarks appear as compact icon cards. Groups appear as merged cards that occupy more grid space and preview several contained icons.

Editing should feel direct:

- Drag cards to reorder.
- Drag one bookmark onto another to group.
- Click a group to inspect it in a popover.
- Keep advanced management inside small dialogs or popovers, not separate pages.

## Testing Strategy

- Unit test storage read/write and schema defaults.
- Unit test URL deduplication.
- Unit test one-click save state transitions.
- Unit test drag-to-group state transitions.
- Unit test deletion cleanup for grouped bookmarks.
- Unit test image compression size guard where feasible.
- Component or browser-level test for initial new tab rendering.
- Manual extension test in Chrome/Edge developer mode.

## Implementation Constraints

- No backend for the first version.
- Avoid storing original large images in sync storage. Store only compressed icon data URLs with a `6 KB` per-icon limit.
- Keep Chrome API usage isolated behind the storage and extension adapter layers.
- Prefer the smallest viable UI and data model for v1.
