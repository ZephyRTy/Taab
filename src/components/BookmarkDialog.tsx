import { FormEvent, useState } from 'react';
import type { Bookmark } from '../types';

type Props = {
  bookmark?: Bookmark;
  onCancel: () => void;
  onSave: (value: {
    title: string;
    url: string;
    iconDataUrl?: string;
  }) => void;
};

export function BookmarkDialog({ bookmark, onCancel, onSave }: Props) {
  const [title, setTitle] = useState(bookmark?.title ?? '');
  const [url, setUrl] = useState(bookmark?.url ?? '');
  const [iconDataUrl, setIconDataUrl] = useState('');
  const [error, setError] = useState('');

  function submit(event: FormEvent) {
    event.preventDefault();
    try {
      new URL(url);
      onSave({ title, url, iconDataUrl: iconDataUrl || undefined });
    } catch {
      setError('Enter a valid URL including https://');
    }
  }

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

  return (
    <div className="dialog-backdrop" role="presentation">
      <form className="dialog" onSubmit={submit}>
        <h2>{bookmark ? 'Edit bookmark' : 'Add bookmark'}</h2>
        <label>
          Title
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Example"
          />
        </label>
        <label>
          URL
          <input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com"
          />
        </label>
        <label>
          Custom icon
          <input
            type="file"
            accept="image/*"
            onChange={(event) =>
              void chooseIcon(event.currentTarget.files?.[0])
            }
          />
        </label>
        {error ? <p className="form-error">{error}</p> : null}
        <div className="dialog-actions">
          <button type="button" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit">Save</button>
        </div>
      </form>
    </div>
  );
}
