import { useState } from 'react';
import { Bookmark, BookmarkCheck, Trash2 } from 'lucide-react';
import api from '../api/client';
import { button, message } from './RoundLayout';
import '../pages/notebook.css';

export function BookmarkControl({ questionId, saved, onSaved, onRemoved }) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(saved?.note ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { data } = await api.put('/bookmarks/' + questionId, { note: note.trim() });
      onSaved?.(data);
      setOpen(false);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    setBusy(true);
    setError('');
    try {
      await api.delete('/bookmarks/' + questionId);
      setNote('');
      onRemoved?.(questionId);
      setOpen(false);
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="bm-wrap">
      <div className="bm-actions">
        <button
          type="button"
          className={'bm-toggle' + (saved ? ' active' : '')}
          aria-pressed={Boolean(saved)}
          onClick={() => {
            setNote(saved?.note ?? '');
            setOpen((v) => !v);
          }}
        >
          {saved ? <BookmarkCheck size={14} /> : <Bookmark size={14} />}
          {saved ? 'Bookmarked' : 'Bookmark & note'}
        </button>
        {saved?.note && !open && <span className="bm-preview">{saved.note}</span>}
      </div>
      {open && (
        <form className="bm-editor" onSubmit={save}>
          <textarea
            aria-label="Personal note"
            maxLength={500}
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Write a quick reminder for revision…"
          />
          {error && <p role="alert" className="dr-error">{error}</p>}
          <div className="bm-editor-actions">
            <button type="submit" disabled={busy} className={button}>Save note</button>
            {saved && (
              <button type="button" disabled={busy} className="dr-secondary" onClick={remove}>
                <Trash2 size={14} /> Remove
              </button>
            )}
          </div>
        </form>
      )}
    </div>
  );
}
