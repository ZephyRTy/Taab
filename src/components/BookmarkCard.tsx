import { useDraggable, useDroppable } from '@dnd-kit/core';
import type { Bookmark } from '../types';

type Props = {
  bookmark: Bookmark;
  onEdit: () => void;
  onDelete: () => void;
};

export function BookmarkCard({ bookmark, onEdit, onDelete }: Props) {
  const { setNodeRef: setDragRef, attributes, listeners, transform, isDragging } = useDraggable({
    id: bookmark.id,
  });
  const { setNodeRef: setDropRef, isOver } = useDroppable({
    id: bookmark.id,
  });

  const style = transform
    ? { transform: `translate(${transform.x}px, ${transform.y}px)` }
    : undefined;

  return (
    <article
      ref={(node) => {
        setDragRef(node);
        setDropRef(node);
      }}
      style={style}
      className={`bookmark-card${isDragging ? ' is-dragging' : ''}${isOver ? ' is-over' : ''}`}
      {...listeners}
      {...attributes}
    >
      <a className="bookmark-link" href={bookmark.url}>
        <span className="bookmark-icon">
          {bookmark.icon.type === 'favicon' || bookmark.icon.type === 'image' ? (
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
        <span className="bookmark-title">{bookmark.title}</span>
      </a>
      <div className="card-actions">
        <button type="button" onClick={onEdit}>
          Edit
        </button>
        <button type="button" onClick={onDelete}>
          Delete
        </button>
      </div>
    </article>
  );
}
