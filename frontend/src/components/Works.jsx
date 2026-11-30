import { useEffect, useRef, useState } from 'react';
import { useLang } from '../i18n.jsx';
import Img from './Img.jsx';
import { CloseIcon } from './Icons.jsx';

export default function Works({ types, works, active, setActive }) {
  const { t, pick } = useLang();
  const [open, setOpen] = useState(null);
  const chipsRef = useRef(null);
  const list = active ? works.filter((w) => w.type === active) : works;

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && setOpen(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // keep the selected chip visible in the scrolling row (mobile)
  useEffect(() => {
    chipsRef.current?.querySelector('.on')?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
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
                <Img src={w.image} alt={pick(w.title)} />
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
            <Img src={open.image} alt={pick(open.title)} />
            <figcaption>{pick(open.title)}</figcaption>
          </figure>
        </div>
      )}
    </section>
  );
}