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
  const [files, setFiles] = useState([]); // [{ id, file, previewUrl, isVideo }]
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, label: '' });
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const fileRef = useRef(null);
  const filesRef = useRef([]);

  useEffect(() => {
    filesRef.current = files;
  }, [files]);

  useEffect(() => {
    return () => {
      filesRef.current.forEach((entry) => URL.revokeObjectURL(entry.previewUrl));
    };
  }, []);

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

  const appendFiles = (fileList) => {
    const picked = Array.from(fileList || []).filter(
      (f) => f.type.startsWith('image/') || f.type.startsWith('video/')
    );
    if (!picked.length) return;
    const mapped = picked.map((f, idx) => ({
      id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 7)}`,
      file: f,
      isVideo: f.type.startsWith('video/'),
      previewUrl: URL.createObjectURL(f)
    }));
    setFiles((prev) => [...prev, ...mapped]);
    setError('');
    setStatusMsg('');
  };

  const removeQueuedFile = (id) => {
    setFiles((prev) => {
      const target = prev.find((f) => f.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((f) => f.id !== id);
      if (!next.some((f) => !f.isVideo)) setIsCover(false);
      return next;
    });
  };

  const clearQueue = () => {
    files.forEach((f) => URL.revokeObjectURL(f.previewUrl));
    setFiles([]);
    setIsCover(false);
    if (fileRef.current) fileRef.current.value = '';
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!files.length) return;
    setBusy(true);
    setError('');
    setStatusMsg('');

    const total = files.length;
    let uploadedCount = 0;
    let coverAssigned = false;
    const failed = [];

    for (let i = 0; i < files.length; i++) {
      const entry = files[i];
      const useAsCover = Boolean(isCover && !entry.isVideo && !coverAssigned);
      setProgress({
        done: i,
        total,
        label: `Uploading ${i + 1} of ${total}: ${entry.file.name}`
      });

      try {
        const created = await uploadAdminMedia(
          password,
          entry.file,
          { type: selectedType, title, isCover: useAsCover },
          (step) => setProgress({ done: i, total, label: `(${i + 1}/${total}) ${step}` })
        );
        if (created.is_cover) coverAssigned = true;
        uploadedCount++;
        URL.revokeObjectURL(entry.previewUrl);

        setMedia((prev) => {
          const next = created.is_cover
            ? prev.map((m) => (m.type === created.type ? { ...m, is_cover: false } : m))
            : prev;
          return [created, ...next];
        });
      } catch (err) {
        failed.push({ entry, message: err.message || 'Upload failed' });
      }
    }

    setFiles(failed.map((f) => f.entry));
    if (fileRef.current) fileRef.current.value = '';
    setProgress({ done: total, total, label: '' });

    if (failed.length) {
      setError(`${uploadedCount} uploaded, ${failed.length} failed (${failed[0].entry.file.name}: ${failed[0].message}).`);
    } else {
      setTitle('');
      setIsCover(false);
      setStatusMsg(
        uploadedCount === 1
          ? '1 file uploaded to website!'
          : `All ${uploadedCount} files uploaded to website!`
      );
    }
    setBusy(false);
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
  const hasImageSelected = files.some((f) => !f.isVideo);
  const pct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="admin-media-section">
      <form className="admin-upload-card" onSubmit={handleUpload}>
        <h2>Add Photos or Videos (Bulk Upload Supported)</h2>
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

        <label
          className={`admin-dropzone ${dragOver ? 'drag-over' : ''}`}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            if (!busy) appendFiles(e.dataTransfer.files);
          }}
        >
          <strong>Select multiple photos or videos (or drag &amp; drop here)</strong>
          <span>JPG, PNG, WEBP, MP4, WEBM, MOV — up to 50 MB each</span>
          <input
            ref={fileRef}
            type="file"
            accept="image/*,video/*"
            multiple
            onChange={(e) => appendFiles(e.target.files)}
            disabled={busy}
          />
        </label>

        {files.length > 0 && (
          <div className="admin-queue">
            <div className="admin-queue-head">
              <span>{files.length} file{files.length > 1 ? 's' : ''} ready to upload</span>
              {!busy && (
                <button type="button" className="admin-clear-btn" onClick={clearQueue}>
                  Clear all
                </button>
              )}
            </div>
            <div className="admin-queue-grid">
              {files.map((entry) => (
                <div key={entry.id} className="admin-queue-item">
                  {entry.isVideo ? (
                    <video src={entry.previewUrl} muted playsInline />
                  ) : (
                    <img src={entry.previewUrl} alt={entry.file.name} />
                  )}
                  <span className="admin-queue-name" title={entry.file.name}>{entry.file.name}</span>
                  {!busy && (
                    <button
                      type="button"
                      className="admin-queue-remove"
                      onClick={() => removeQueuedFile(entry.id)}
                      aria-label={`Remove ${entry.file.name}`}
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {hasImageSelected && (
          <label className="admin-check">
            <input
              type="checkbox"
              checked={isCover}
              onChange={(e) => setIsCover(e.target.checked)}
              disabled={busy}
            />
            {files.length > 1
              ? 'Use first photo as main cover photo for this category card'
              : 'Use as main cover photo for this category card'}
          </label>
        )}

        {busy && progress.total > 0 && (
          <div className="admin-progress">
            <div className="admin-progress-bar"><i style={{ width: `${pct}%` }} /></div>
            <span>{progress.label}</span>
          </div>
        )}

        <div className="admin-upload-actions">
          <button className="btn primary" disabled={busy || files.length === 0}>
            {busy
              ? `Uploading (${progress.done}/${progress.total})…`
              : files.length > 1
                ? `Upload all ${files.length} files`
                : 'Upload to website'}
          </button>
          {!busy && statusMsg && <span className="note sent">{statusMsg}</span>}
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
        <p className="admin-empty">No photos or videos uploaded yet. Select files above to add them.</p>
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
