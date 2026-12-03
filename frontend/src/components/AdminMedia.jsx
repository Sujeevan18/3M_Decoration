import { useEffect, useRef, useState } from 'react';
import {
  assetUrl,
  deleteAdminMedia,
  getAdminMedia,
  getTypes,
  setAdminMediaCover,
  uploadAdminMedia
} from '../api.js';

export default function AdminMedia({ password }) {
  const [types, setTypes] = useState([]);
  const [media, setMedia] = useState([]);
  const [filterType, setFilterType] = useState('all');
  const [selectedType, setSelectedType] = useState('single-color');
  const [title, setTitle] = useState('');
  const [isCover, setIsCover] = useState(false);
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [busy, setBusy] = useState(false);
  const [stepMsg, setStepMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const fileRef = useRef(null);

  const loadAll = async () => {
    setLoading(true);
    setError('');
    try {
      const [typeList, mediaList] = await Promise.all([getTypes(), getAdminMedia(password)]);
      setTypes(typeList);
      setMedia(mediaList);
      if (typeList.length && !typeList.some((t) => t.id === selectedType)) {
        setSelectedType(typeList[0].id);
      }
    } catch (err) {
      setError(err.message || 'Could not load gallery media.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [password]);

  useEffect(() => {
    if (!file) {
      setPreviewUrl('');
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const onFileChange = (e) => {
    const picked = e.target.files?.[0] || null;
    setFile(picked);
    setError('');
    setStepMsg('');
    if (picked && picked.type.startsWith('video/')) setIsCover(false);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      const created = await uploadAdminMedia(
        password,
        file,
        { type: selectedType, title, isCover },
        setStepMsg
      );
      setMedia((prev) => {
        const next = created.is_cover
          ? prev.map((m) => (m.type === created.type ? { ...m, is_cover: false } : m))
          : prev;
        return [created, ...next];
      });
      setTitle('');
      setIsCover(false);
      setFile(null);
      if (fileRef.current) fileRef.current.value = '';
      setStepMsg('Added to website!');
    } catch (err) {
      setError(err.message || 'Upload failed.');
      setStepMsg('');
    } finally {
      setBusy(false);
    }
  };

  const handleSetCover = async (item) => {
    setError('');
    try {
      const updated = await setAdminMediaCover(password, item.id);
      setMedia((prev) =>
        prev.map((m) => (m.type === updated.type ? { ...m, is_cover: m.id === updated.id } : m))
      );
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm('Remove this photo/video from the website?')) return;
    setError('');
    try {
      await deleteAdminMedia(password, item.id);
      setMedia((prev) => prev.filter((m) => m.id !== item.id));
    } catch (err) {
      setError(err.message);
    }
  };

  const typeNameMap = new Map(types.map((t) => [t.id, t.name?.en || t.id]));
  const visible = filterType === 'all' ? media : media.filter((m) => m.type === filterType);
  const isImageFile = file?.type?.startsWith('image/');

  return (
    <div className="admin-media-section">
      <form className="admin-upload-card" onSubmit={handleUpload}>
        <h2>Add Photo or Video</h2>
        <div className="admin-upload-grid">
          <label>
            Decoration category
            <select value={selectedType} onChange={(e) => setSelectedType(e.target.value)} disabled={busy}>
              {types.map((ty) => (
                <option key={ty.id} value={ty.id}>{ty.name?.en || ty.id}</option>
              ))}
            </select>
          </label>

          <label>
            Title / caption (optional)
            <input
              type="text"
              placeholder="e.g. Jaffna wedding hall lights"
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              disabled={busy}
            />
          </label>
        </div>

        <label className="admin-file-label">
          Choose photo or video (JPG, PNG, WEBP, MP4, WEBM, MOV — up to 50 MB)
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            onChange={onFileChange}
            required
            disabled={busy}
          />
        </label>

        {previewUrl && (
          <div className="admin-preview">
            {file.type.startsWith('video/') ? (
              <video src={previewUrl} controls muted playsInline />
            ) : (
              <img src={previewUrl} alt="Preview" />
            )}
            <span>{file.name} ({(file.size / (1024 * 1024)).toFixed(1)} MB)</span>
          </div>
        )}

        {isImageFile && (
          <label className="admin-check">
            <input
              type="checkbox"
              checked={isCover}
              onChange={(e) => setIsCover(e.target.checked)}
              disabled={busy}
            />
            Use as main cover photo for this category card
          </label>
        )}

        <div className="admin-upload-actions">
          <button className="btn primary" disabled={busy || !file}>
            {busy ? (stepMsg || 'Uploading…') : 'Upload to website'}
          </button>
          {!busy && stepMsg && <span className="note sent">{stepMsg}</span>}
        </div>
        {error && <p className="note error" role="alert">{error}</p>}
      </form>

      <div className="admin-gallery-head">
        <h2>Uploaded Gallery ({visible.length})</h2>
        <select
          aria-label="Filter gallery by category"
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
        >
          <option value="all">All categories</option>
          {types.map((ty) => (
            <option key={ty.id} value={ty.id}>{ty.name?.en || ty.id}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="admin-empty">Loading gallery…</p>
      ) : visible.length === 0 ? (
        <p className="admin-empty">No photos or videos uploaded yet. Use the form above to add your first one.</p>
      ) : (
        <div className="admin-media-grid">
          {visible.map((item) => (
            <article key={item.id} className="admin-media-card">
              <div className="admin-media-thumb">
                {item.kind === 'video' ? (
                  <video src={assetUrl(item.url)} controls muted playsInline preload="metadata" />
                ) : (
                  <img src={assetUrl(item.url)} alt={item.title || typeNameMap.get(item.type)} loading="lazy" />
                )}
                {item.is_cover && <span className="admin-cover-pill">Category Cover</span>}
              </div>
              <div className="admin-media-meta">
                <strong>{item.title || typeNameMap.get(item.type) || item.type}</strong>
                <span>{typeNameMap.get(item.type) || item.type} · {item.kind === 'video' ? 'Video' : 'Photo'}</span>
              </div>
              <div className="admin-media-actions">
                {item.kind === 'image' && !item.is_cover && (
                  <button className="btn admin-toggle" type="button" onClick={() => handleSetCover(item)}>
                    Set as cover
                  </button>
                )}
                <button className="btn admin-del" type="button" onClick={() => handleDelete(item)}>
                  Remove
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
