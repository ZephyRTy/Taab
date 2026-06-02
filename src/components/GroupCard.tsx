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
            {bookmark.icon.type === 'favicon' ||
            bookmark.icon.type === 'image' ? (
              <img
                src={
                  bookmark.icon.type === 'favicon'
                    ? bookmark.icon.url
                    : bookmark.icon.dataUrl
                }
                alt=""
              />
            ) : (
              bookmark.icon.label
            )}
          </span>
        ))}
      </span>
      <span className="group-count">{bookmarks.length} links</span>
    </button>
  );
}
