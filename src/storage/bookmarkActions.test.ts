import { describe, expect, it } from 'vitest';
import { createBookmark, createGroupFromBookmarks, deleteBookmark, upsertBookmarkFromPage } from './bookmarkActions';
import { createDefaultState } from './defaultState';

describe('upsertBookmarkFromPage', () => {
  it('creates a bookmark and grid item', () => {
    const state = createDefaultState();
    const next = upsertBookmarkFromPage(state, {
      title: 'Example',
      url: 'https://example.com/',
      favIconUrl: 'https://example.com/favicon.ico',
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
