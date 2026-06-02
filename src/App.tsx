import { useEffect, useState } from 'react';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import { BookmarkCard } from './components/BookmarkCard';
import { BookmarkDialog } from './components/BookmarkDialog';
import { GroupCard } from './components/GroupCard';
import { GroupPopover } from './components/GroupPopover';
import { Toast } from './components/Toast';
import {
  createBookmark,
  createGroupFromBookmarks,
  deleteBookmark,
} from './storage/bookmarkActions';
import { createDefaultState } from './storage/defaultState';
import { loadState, saveState } from './storage/chromeStorage';
import type { Bookmark, ExtensionState, Group } from './types';

export function App() {
  const [state, setState] = useState<ExtensionState>(() =>
    createDefaultState(),
  );
  const [editing, setEditing] = useState<Bookmark | undefined>();
  const [isAdding, setIsAdding] = useState(false);
  const [toast, setToast] = useState('');
  const [openGroup, setOpenGroup] = useState<Group | undefined>();

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 8 },
    }),
  );

  useEffect(() => {
    void loadState()
      .then(setState)
      .catch(() => setToast('Failed to load bookmarks'));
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

  function handleDragEnd(event: DragEndEvent) {
    const sourceId = String(event.active.id);
    const targetId = event.over?.id ? String(event.over.id) : '';
    if (!targetId || sourceId === targetId) return;
    if (state.bookmarks[sourceId] && state.bookmarks[targetId]) {
      void persist(
        createGroupFromBookmarks(state, sourceId, targetId),
        'Group created',
      );
    }
  }

  function removeFromGroup(groupId: string, bookmarkId: string) {
    const group = state.groups[groupId];
    if (!group) return;
    const newBookmarkIds = group.bookmarkIds.filter(
      (id) => id !== bookmarkId,
    );
    if (newBookmarkIds.length === 0) {
      const next = {
        ...state,
        groups: Object.fromEntries(
          Object.entries(state.groups).filter(
            ([id]) => id !== groupId,
          ),
        ),
        gridItems: state.gridItems.filter(
          (item) => item.refId !== groupId,
        ),
        updatedAt: Date.now(),
      };
      void persist(next, 'Group removed');
      setOpenGroup(undefined);
    } else {
      const next = {
        ...state,
        groups: {
          ...state.groups,
          [groupId]: { ...group, bookmarkIds: newBookmarkIds, updatedAt: Date.now() },
        },
        updatedAt: Date.now(),
      };
      void persist(next, 'Bookmark removed from group');
    }
  }

  const topLevel = state.gridItems
    .filter(
      (item) => item.type === 'bookmark' || item.type === 'group',
    )
    .sort((a, b) => a.order - b.order);

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">New Tab</p>
          <h1>Bookmarks</h1>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => setIsAdding(true)}
        >
          Add bookmark
        </button>
      </header>
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <section className="grid">
          {topLevel.map((item) =>
            item.type === 'group' ? (
              <GroupCard
                key={item.id}
                group={state.groups[item.refId]}
                bookmarks={state.groups[item.refId].bookmarkIds
                  .map((id) => state.bookmarks[id])
                  .filter(Boolean)}
                onOpen={() =>
                  setOpenGroup(state.groups[item.refId])
                }
              />
            ) : (
              <BookmarkCard
                key={item.id}
                bookmark={state.bookmarks[item.refId]}
                onEdit={() =>
                  setEditing(state.bookmarks[item.refId])
                }
                onDelete={() =>
                  void persist(
                    deleteBookmark(state, item.refId),
                    'Bookmark deleted',
                  )
                }
              />
            ),
          )}
        </section>
      </DndContext>
      {isAdding || editing ? (
        <BookmarkDialog
          bookmark={editing}
          onCancel={() => {
            setIsAdding(false);
            setEditing(undefined);
          }}
          onSave={(value) => {
            const next = editing
              ? {
                  ...state,
                  bookmarks: {
                    ...state.bookmarks,
                    [editing.id]: {
                      ...editing,
                      ...value,
                      updatedAt: Date.now(),
                    },
                  },
                  updatedAt: Date.now(),
                }
              : createBookmark(state, value);
            void persist(next, 'Bookmark saved');
            setIsAdding(false);
            setEditing(undefined);
          }}
        />
      ) : null}
      {openGroup ? (
        <GroupPopover
          group={openGroup}
          bookmarks={openGroup.bookmarkIds
            .map((id) => state.bookmarks[id])
            .filter(Boolean)}
          onClose={() => setOpenGroup(undefined)}
          onRemove={(id) => removeFromGroup(openGroup.id, id)}
        />
      ) : null}
      <Toast message={toast} />
    </main>
  );
}
