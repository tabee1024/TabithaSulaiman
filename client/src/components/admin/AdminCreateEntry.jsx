import { useRef, useState } from 'react';
import { ENTRY_TYPES, slugFromTitle } from './createEntryModel';

export default function AdminCreateEntry({ onCreate, onCancel, busy }) {
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [displayType, setDisplayType] = useState('project');
  const [error, setError] = useState('');
  const manuallyEdited = useRef(false);
  const submitting = useRef(false);

  async function submit(event) {
    event.preventDefault();
    if (submitting.current || busy) return;
    submitting.current = true;
    setError('');
    try {
      await onCreate({ title, slug, displayType });
    } catch (err) {
      setError(err.message || 'Unable to create entry.');
    } finally {
      submitting.current = false;
    }
  }

  return (
    <form className="contact-form admin-project-card" onSubmit={submit} aria-labelledby="admin-create-entry-title">
      <h3 id="admin-create-entry-title">Create a new entry</h3>
      <p>Start a private draft, then add the details in the existing editor.</p>
      <div className="form-field">
        <label htmlFor="new-entry-title">Title</label>
        <input id="new-entry-title" required maxLength={140} value={title} disabled={busy}
          onChange={event => { const value = event.target.value; setTitle(value); if (!manuallyEdited.current) setSlug(slugFromTitle(value)); }} />
      </div>
      <div className="form-field">
        <label htmlFor="new-entry-slug">Slug</label>
        <input id="new-entry-slug" required maxLength={140} pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value={slug} disabled={busy}
          onChange={event => { manuallyEdited.current = true; setSlug(event.target.value.toLowerCase()); }} aria-describedby="new-entry-slug-help" />
        <small id="new-entry-slug-help">Public URL: /projects/{slug || 'your-entry-slug'}. Changing it later can break association links.</small>
        <button type="button" className="button button-secondary" disabled={busy} onClick={() => { manuallyEdited.current = false; setSlug(slugFromTitle(title)); }}>Use title as slug</button>
      </div>
      <div className="form-field">
        <label htmlFor="new-entry-type">Category</label>
        <select id="new-entry-type" value={displayType} disabled={busy} onChange={event => setDisplayType(event.target.value)}>
          {ENTRY_TYPES.map(type => <option key={type.value} value={type.value}>{type.label}</option>)}
        </select>
      </div>
      {error && <p className="form-status" role="alert">{error}</p>}
      <div className="admin-project-actions">
        <button type="submit" className="button button-primary" disabled={busy}>{busy ? 'Creating…' : 'Create draft'}</button>
        <button type="button" className="button button-secondary" disabled={busy} onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
