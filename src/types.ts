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
  iconDataUrl?: string;
};
