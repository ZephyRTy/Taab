import type { Bookmark, ExtensionState, GridItem, PageInput } from '../types';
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
    icon: input.iconDataUrl
      ? { type: 'image', dataUrl: input.iconDataUrl }
      : input.favIconUrl
        ? { type: 'favicon', url: input.favIconUrl }
        : { type: 'fallback', label: title.slice(0, 1).toUpperCase() },
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function createBookmark(state: ExtensionState, input: PageInput): ExtensionState {
  const bookmark = makeBookmark(input);
  return touch({
    ...state,
    bookmarks: { ...state.bookmarks, [bookmark.id]: bookmark },
    gridItems: [
      ...state.gridItems,
      {
        id: id('grid'),
        type: 'bookmark',
        refId: bookmark.id,
        order: state.gridItems.length,
        size: 'small',
      },
    ],
  });
}

export function upsertBookmarkFromPage(
  state: ExtensionState,
  input: PageInput,
): ExtensionState {
  const normalizedUrl = normalizeUrl(input.url);
  const existing = Object.values(state.bookmarks).find(
    (b) => b.normalizedUrl === normalizedUrl,
  );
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
        icon: input.favIconUrl
          ? { type: 'favicon', url: input.favIconUrl }
          : existing.icon,
        updatedAt: now(),
      },
    },
  });
}

export function createGroupFromBookmarks(
  state: ExtensionState,
  sourceId: string,
  targetId: string,
): ExtensionState {
  if (
    sourceId === targetId ||
    !state.bookmarks[sourceId] ||
    !state.bookmarks[targetId]
  ) {
    return state;
  }

  const groupId = id('group');
  const gridItemId = id('grid');
  const timestamp = now();
  const firstOrder = Math.min(
    ...state.gridItems
      .filter(
        (item) =>
          item.refId === sourceId || item.refId === targetId,
      )
      .map((item) => item.order),
  );
  const remainingItems = state.gridItems.filter(
    (item) => item.refId !== sourceId && item.refId !== targetId,
  );

  const newGroupItem: GridItem = {
    id: gridItemId,
    type: 'group',
    refId: groupId,
    order: firstOrder,
    size: 'wide',
  };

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
        updatedAt: timestamp,
      },
    },
    gridItems: [...remainingItems, newGroupItem]
      .sort((a, b) => a.order - b.order)
      .map((item, order): GridItem => ({ ...item, order })),
  });
}

export function deleteBookmark(
  state: ExtensionState,
  bookmarkId: string,
): ExtensionState {
  const { [bookmarkId]: _removed, ...bookmarks } = state.bookmarks;
  const groups = Object.fromEntries(
    Object.entries(state.groups)
      .map(
        ([groupId, group]) =>
          [
            groupId,
            {
              ...group,
              bookmarkIds: group.bookmarkIds.filter(
                (id) => id !== bookmarkId,
              ),
              updatedAt: now(),
            },
          ] as const,
      )
      .filter(([, group]) => group.bookmarkIds.length > 0),
  );
  const gridItems = state.gridItems
    .filter((item) => item.refId !== bookmarkId)
    .filter(
      (item) => item.type !== 'group' || groups[item.refId],
    )
    .map((item, order): GridItem => ({ ...item, order }));

  return touch({ ...state, bookmarks, groups, gridItems });
}
