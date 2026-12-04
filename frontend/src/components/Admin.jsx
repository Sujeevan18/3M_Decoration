import { useCallback, useEffect, useState } from 'react';
import { deleteInquiry, getAdminInquiries, updateInquiryStatus } from '../api.js';
import { PhoneIcon } from './Icons.jsx';
import AdminMedia from './AdminMedia.jsx';
import AdminCategories from './AdminCategories.jsx';
import AdminPassword from './AdminPassword.jsx';

function formatTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

function telHref(phone) {
  return `tel:${String(phone || '').replace(/[^\d+]/g, '')}`;
}

export default function Admin() {
  const [savedPw, setSavedPw] = useState('');
  const [inputPw, setInputPw] = useState('');
  const [tab, setTab] = useState('requests'); // requests | media | categories
  const [items, setItems] = useState([]);
  const [filter, setFilter] = useState('all'); // all | pending | called
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    sessionStorage.removeItem('3m_admin_pw');
  }, []);

  const load = useCallback(async (pw) => {
    if (!pw) return false;
    setLoading(true);
    setError('');
    try {
      const data = await getAdminInquiries(pw);
      setItems(data);
      setSavedPw(pw);
      return true;
    } catch (err) {
      setError(err.message || 'Could not sign in.');
      setSavedPw('');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const login = async (e) => {
    e.preventDefault();
    const ok = await load(inputPw);
    if (ok) setInputPw('');
  };

  const logout = () => {
    setSavedPw('');
    setInputPw('');
    setItems([]);
    setError('');
  };

  const toggleStatus = async (item) => {
    const next = item.status === 'called' ? 'pending' : 'called';
    try {
      const updated = await updateInquiryStatus(savedPw, item.id, next);
      setItems((prev) => prev.map((x) => (x.id === item.id ? updated : x)));
    } catch (err) {
      setError(err.message);
    }
  };

  const remove = async (item) => {
    if (!window.confirm(`Delete request from ${item.name}?`)) return;
    try {
      await deleteInquiry(savedPw, item.id);
      setItems((prev) => prev.filter((x) => x.id !== item.id));
    } catch (err) {
      setError(err.message);
    }
  };

  if (!savedPw) {
    return (
      <main className="admin-shell">
        <form className="admin-login" onSubmit={login}>
          <a className="admin-back" href="/">← Back to 3M website</a>
          <h1>3M Admin</h1>
          <p className="admin-sub">Sign in to view customer callback requests and call them directly.</p>
          <label>
            Admin password
            <input
              type="password"
              value={inputPw}
              onChange={(e) => setInputPw(e.target.value)}
              required
              autoFocus
              autoComplete="off"
            />
          </label>
          <button className="btn primary" disabled={loading}>
            {loading ? 'Checking…' : 'Sign in'}
          </button>
          {error && <p className="note error" role="alert">{error}</p>}
        </form>
      </main>
    );
  }

  const pendingCount = items.filter((x) => x.status !== 'called').length;
  const calledCount = items.length - pendingCount;
  const visible = items.filter((x) => (filter === 'all' ? true : x.status === filter));

  return (
    <main className="admin-shell">
      <div className="wrap admin-wrap">
        <header className="admin-head">
          <div>
            <a className="admin-back" href="/">← Back to 3M website</a>
            <h1>3M Admin Portal</h1>
          </div>
          <div className="admin-head-actions">
            {tab === 'requests' && (
              <button className="btn ghost" type="button" onClick={() => load(savedPw)} disabled={loading}>
                {loading ? 'Refreshing…' : 'Refresh'}
              </button>
            )}
            <button className="btn ghost" type="button" onClick={logout}>Log out</button>
          </div>
        </header>

        <div className="admin-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'requests'}
            className={tab === 'requests' ? 'on' : ''}
            onClick={() => setTab('requests')}
          >
            Callback Requests ({items.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'media'}
            className={tab === 'media' ? 'on' : ''}
            onClick={() => setTab('media')}
          >
            Photos &amp; Videos
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'categories'}
            className={tab === 'categories' ? 'on' : ''}
            onClick={() => setTab('categories')}
          >
            Categories
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'password'}
            className={tab === 'password' ? 'on' : ''}
            onClick={() => setTab('password')}
          >
            Change Password
          </button>
        </div>

        {tab === 'media' ? (
          <AdminMedia password={savedPw} />
        ) : tab === 'categories' ? (
          <AdminCategories password={savedPw} />
        ) : tab === 'password' ? (
          <AdminPassword password={savedPw} onChanged={setSavedPw} />
        ) : (
          <>
            <div className="admin-stats">
              <button type="button" className={`admin-stat ${filter === 'all' ? 'on' : ''}`} onClick={() => setFilter('all')}>
                <strong>{items.length}</strong><span>All requests</span>
              </button>
              <button type="button" className={`admin-stat ${filter === 'pending' ? 'on' : ''}`} onClick={() => setFilter('pending')}>
                <strong>{pendingCount}</strong><span>Pending call</span>
              </button>
              <button type="button" className={`admin-stat ${filter === 'called' ? 'on' : ''}`} onClick={() => setFilter('called')}>
                <strong>{calledCount}</strong><span>Called</span>
              </button>
            </div>

            {error && <p className="note error" role="alert">{error}</p>}

            {visible.length === 0 ? (
              <p className="admin-empty">{loading ? 'Loading requests…' : 'No requests in this list.'}</p>
            ) : (
              <div className="admin-list">
                {visible.map((item) => {
                  const isCalled = item.status === 'called';
                  return (
                    <article key={item.id} className={`admin-card ${isCalled ? 'is-called' : ''}`}>
                      <div className="admin-card-main">
                        <div className="admin-card-top">
                          <h2>{item.name}</h2>
                          <span className={`admin-badge ${isCalled ? 'called' : 'pending'}`}>
                            {isCalled ? 'Called' : 'Pending'}
                          </span>
                        </div>
                        <time className="admin-time" dateTime={item.at}>{formatTime(item.at)}</time>
                        {item.message && <p className="admin-msg">{item.message}</p>}
                      </div>

                      <div className="admin-card-actions">
                        <a className="btn primary admin-call" href={telHref(item.phone)}>
                          <PhoneIcon width={18} height={18} /> Call {item.phone}
                        </a>
                        <button className="btn admin-toggle" type="button" onClick={() => toggleStatus(item)}>
                          {isCalled ? 'Mark pending' : 'Mark called'}
                        </button>
                        <button className="btn admin-del" type="button" onClick={() => remove(item)}>
                          Delete
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}
