import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n.jsx';
import { assetUrl } from '../api.js';
import Img from './Img.jsx';
import { CloseIcon } from './Icons.jsx';

function MediaThumb({ item, alt }) {
  const src = item.url || item.image;
  if (item.kind === 'video') {
    return (
      <>
        <video src={assetUrl(src)} muted playsInline preload="metadata" aria-label={alt} />
        <i className="work-video-badge" aria-hidden="true">▶ Video</i>
      </>
    );
  }
  return <Img src={src} alt={alt} />;
}

export default function Works({ types, works, active, setActive }) {
  const { t, pick } = useLang();
  const [open, setOpen] = useState(null);
  const chipsRef = useRef(null);
  const didMountRef = useRef(false);
  const list = active ? works.filter((w) => w.type === active) : works;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Keep the selected chip horizontally centered in the mobile chip row without scrolling the page
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }
    const row = chipsRef.current;
    const chip = row?.querySelector('.on');
    if (!row || !chip) return;
    const left = chip.offsetLeft - (row.clientWidth - chip.clientWidth) / 2;
    row.scrollTo({ left: Math.max(0, left), behavior: 'smooth' });
  }, [active]);

  return (
    <section className="band" id="works">
      <div className="wrap">
        <h2>{t('worksTitle')}</h2>
        <div className="chips" ref={chipsRef}>
          <button className={!active ? 'on' : ''} onClick={() => setActive(null)}>{t('all')}</button>
          {types.map((ty) => (
            <button key={ty.id} className={active === ty.id ? 'on' : ''} onClick={() => setActive(ty.id)}>{pick(ty.name)}</button>
          ))}
        </div>

        {list.length === 0 ? <p className="lead">{t('noWorks')}</p> : (
          <div className="grid">
            {list.map((w) => (
              <button key={w.id} className="work" onClick={() => setOpen(w)}>
                <MediaThumb item={w} alt={pick(w.title)} />
                <span>{pick(w.title)}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {open && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label={pick(open.title)} onClick={() => setOpen(null)}>
          <button className="lb-close" onClick={() => setOpen(null)} aria-label={t('close')}><CloseIcon /></button>
          <figure onClick={(e) => e.stopPropagation()}>
            {open.kind === 'video' ? (
              <video src={assetUrl(open.url || open.image)} controls autoPlay playsInline />
            ) : (
              <Img src={open.url || open.image} alt={pick(open.title)} />
            )}
            <figcaption>{pick(open.title)}</figcaption>
          </figure>
        </div>
      )}
    </section>
  );
}