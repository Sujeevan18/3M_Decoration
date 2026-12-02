import { useLang, LANGS } from '../i18n.jsx';
import { PhoneIcon } from './Icons.jsx';
import HeroLightsCanvas from './HeroLightsCanvas.jsx';

export default function Hero({ config }) {
  const { lang, setLang, t } = useLang();
  return (
    <section className="hero" id="top">
      {/* Layer 1: Photorealistic luxury outdoor wedding night backdrop with slow camera drift */}
      <div className="hero-backdrop" aria-hidden="true" />

      {/* Layer 2: Progressive ignition, flowing warm-white/gold/blue/pink wave & reflections */}
      <HeroLightsCanvas />

      {/* Layer 3: Cinematic dark vignette for depth & crisp text contrast */}
      <div className="hero-vignette" aria-hidden="true" />

      {/* Layer 4: Centered 3M Decoration watermark */}
      <div className="hero-bg-logo" aria-hidden="true" />

      {/* Embedded nav bar */}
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

      <div className="hero-body">
        <p className="hero-kicker">3M DECORATION</p>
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