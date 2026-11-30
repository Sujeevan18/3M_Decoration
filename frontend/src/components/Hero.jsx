import { useLang, LANGS } from '../i18n.jsx';
import { PhoneIcon } from './Icons.jsx';

const BULBS = 16;

export default function Hero({ config }) {
  const { lang, setLang, t } = useLang();
  return (
    <section className="hero" id="top">
      {/* Embedded nav bar — no separate sticky header */}
      <div className="hero-nav">
        <nav className="hero-nav-links" aria-label="Main">
          <a href="#types">{t('navTypes')}</a>
          <a href="#works">{t('navWorks')}</a>
          <a href="#contact">{t('navContact')}</a>
        </nav>
        <div className="lang" role="group" aria-label="Language">
          {LANGS.map((l) => (
            <button key={l.code} className={l.code === lang ? 'on' : ''} onClick={() => setLang(l.code)} aria-pressed={l.code === lang} title={l.name}>
              {l.label}
            </button>
          ))}
        </div>
      </div>

      {/* The string of lights */}
      <div className="string" aria-hidden="true">
        <svg viewBox="0 0 1600 90" preserveAspectRatio="none"><path d="M0 8 Q 200 78 400 8 T 800 8 T 1200 8 T 1600 8" /></svg>
        <ul>{Array.from({ length: BULBS }, (_, i) => <li key={i} style={{ '--i': i }} />)}</ul>
      </div>

      {/* Logo as full-section background (blend-mode screens out the black) */}
      <div className="hero-bg-logo" aria-hidden="true" />

      <div className="hero-body">
        <h1>{t('heroTitle')}</h1>
        <p className="tagline">{t('heroSub')}</p>
        <div className="hero-cta">
          <a className="btn primary" href="#works">{t('viewWorks')}</a>
          <a className="btn ghost" href={`tel:${config.phone}`}><PhoneIcon /> {t('callNow')}</a>
        </div>
      </div>
    </section>
  );
}