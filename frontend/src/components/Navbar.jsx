import { LANGS, useLang } from '../i18n.jsx';

export default function Navbar() {
  const { lang, setLang, t } = useLang();
  return (
    <header className="nav">
      <a className="logo" href="#top" aria-label="3M home">3M</a>
      <nav className="nav-links" aria-label="Main">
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
    </header>
  );
}
