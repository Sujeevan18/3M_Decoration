import { useLang } from '../i18n.jsx';
import Img from './Img.jsx';

// Small colour hint: one bulb = single colour, four bulbs = multi colour, ring = choose your own.
function Swatch({ kind }) {
  if (!kind) return null;
  const dots = kind === 'multi' ? ['#ffc24b', '#ff5c8a', '#5ce0c6', '#7db7ff'] : kind === 'single' ? ['#ffc24b'] : [null];
  return (
    <span className={`sw ${kind}`} aria-hidden="true">
      {dots.map((c, i) => <i key={i} style={c ? { background: c } : undefined} />)}
    </span>
  );
}

export default function Types({ types, onPick }) {
  const { t, pick } = useLang();
  return (
    <section className="band light" id="types">
      <div className="wrap">
        <h2>{t('typesTitle')}</h2>
        <p className="lead">{t('typesSub')}</p>
        <div className="types">
          {types.map((ty) => (
            <a key={ty.id} href="#works" className="type" onClick={() => onPick(ty.id)}>
              <div className="type-img"><Img src={ty.image} alt={pick(ty.name)} /></div>
              <div className="type-meta">
                <h3>{pick(ty.name)}</h3>
                <Swatch kind={ty.swatch} />
              </div>
              {ty.note && <p className="type-note">{pick(ty.note)}</p>}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}