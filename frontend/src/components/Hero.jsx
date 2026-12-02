import { useLang, LANGS } from '../i18n.jsx';
import { PhoneIcon } from './Icons.jsx';
import HeroLightsCanvas from './HeroLightsCanvas.jsx';

export default function Hero({ config }) {
  const { lang, setLang, t } = useLang();
  return (
    <section className="hero" id="top">
      {/* Layer 1: 0-5s golden pixel LED opening animation + continuous shimmer/stars/glitter */}
      <HeroLightsCanvas />

      {/* Layer 2: Soft edge vignette for depth */}
      <div className="hero-vignette" aria-hidden="true" />

      {/* Layer 3: Always-visible centered 3M logo with continuous left-to-right golden shine sweep */}
      <div className="hero-logo-stage" aria-hidden="true">
        <div className="hero-logo-shine">
          <img src="/logo.jpeg" alt="" />
        </div>
      </div>

      {/* Embedded nav bar (fades in smoothly after the 5s opening) */}
      <div className="hero-nav hero-ui-reveal">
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

      <div className="hero-body hero-ui-reveal">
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