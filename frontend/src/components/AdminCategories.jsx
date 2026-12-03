import { useEffect, useState } from 'react';
import { createAdminCategory, deleteAdminCategory, getAdminCategories } from '../api.js';

export default function AdminCategories({ password }) {
  const [categories, setCategories] = useState([]);
  const [nameEn, setNameEn] = useState('');
  const [nameTa, setNameTa] = useState('');
  const [nameSi, setNameSi] = useState('');
  const [swatch, setSwatch] = useState('');
  const [noteEn, setNoteEn] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getAdminCategories(password)
      .then((list) => { if (active) setCategories(list); })
      .catch((err) => { if (active) setError(err.message || 'Could not load categories.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [password]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!nameEn.trim()) return;
    setBusy(true);
    setError('');
    setStatus('');
    try {
      const created = await createAdminCategory(password, { nameEn, nameTa, nameSi, swatch, noteEn });
      setCategories((prev) => [...prev, created]);
      setNameEn('');
      setNameTa('');
      setNameSi('');
      setSwatch('');
      setNoteEn('');
      setStatus(`Added "${created.name.en}"!`);
    } catch (err) {
      setError(err.message || 'Could not add category.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (cat) => {
    const label = cat.name?.en || cat.id;
    if (!window.confirm(`Remove category "${label}" from the website?`)) return;
    setError('');
    setStatus('');
    try {
      await deleteAdminCategory(password, cat.id);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
    } catch (err) {
      setError(err.message || 'Could not remove category.');
    }
  };

  return (
    <div className="admin-media-section">
      <form className="admin-upload-card" onSubmit={handleAdd}>
        <h2>Add New Category</h2>
        <div className="admin-upload-grid">
          <label>
            Category Name (English) *
            <input
              type="text"
              placeholder="e.g. Stage Fireworks Deco"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
              required
              maxLength={80}
              disabled={busy}
            />
          </label>
          <label>
            Colour Hint (optional)
            <select value={swatch} onChange={(e) => setSwatch(e.target.value)} disabled={busy}>
              <option value="">None</option>
              <option value="single">Single colour</option>
              <option value="multi">Multi colour</option>
              <option value="custom">Custom colour</option>
            </select>
          </label>
          <label>
            Tamil Name (optional)
            <input
              type="text"
              placeholder="Defaults to English name"
              value={nameTa}
              onChange={(e) => setNameTa(e.target.value)}
              maxLength={100}
              disabled={busy}
            />
          </label>
          <label>
            Sinhala Name (optional)
            <input
              type="text"
              placeholder="Defaults to English name"
              value={nameSi}
              onChange={(e) => setNameSi(e.target.value)}
              maxLength={100}
              disabled={busy}
            />
          </label>
        </div>

        <label>
          Short Note (optional)
          <input
            type="text"
            placeholder="e.g. Pick any colour you like"
            value={noteEn}
            onChange={(e) => setNoteEn(e.target.value)}
            maxLength={120}
            disabled={busy}
          />
        </label>

        <div className="admin-upload-actions">
          <button className="btn primary" disabled={busy || !nameEn.trim()}>
            {busy ? 'Adding…' : 'Add category'}
          </button>
          {status && <span className="note sent">{status}</span>}
        </div>
        {error && <p className="note error" role="alert">{error}</p>}
      </form>

      <div className="admin-gallery-head">
        <h2>Categories ({categories.length})</h2>
      </div>

      {loading ? (
        <p className="admin-empty">Loading categories…</p>
      ) : categories.length === 0 ? (
        <p className="admin-empty">No categories yet. Add one above.</p>
      ) : (
        <div className="admin-cat-list">
          {categories.map((cat) => (
            <article key={cat.id} className="admin-cat-row">
              <div className="admin-cat-info">
                <strong>{cat.name?.en || cat.id}</strong>
                <span>
                  {[cat.name?.ta, cat.name?.si].filter((v) => v && v !== cat.name?.en).join(' · ') || cat.id}
                </span>
              </div>
              <button className="btn admin-del" type="button" onClick={() => handleDelete(cat)}>
                Remove
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
