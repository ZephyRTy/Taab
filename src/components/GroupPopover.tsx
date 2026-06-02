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
          <button type="button" onClick={onClose}>
            Close
          </button>
        </header>
        <div className="group-list">
          {bookmarks.map((bookmark) => (
            <div key={bookmark.id} className="group-row">
              <a href={bookmark.url}>{bookmark.title}</a>
              <button
                type="button"
                onClick={() => onRemove(bookmark.id)}
              >
                Remove
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
