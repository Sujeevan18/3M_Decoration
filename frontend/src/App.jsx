import { useEffect, useState } from 'react';
import { getConfig, getTypes, getWorks } from './api.js';
import { useLang } from './i18n.jsx';
import Hero from './components/Hero.jsx';
import Types from './components/Types.jsx';
import Works from './components/Works.jsx';
import Contact from './components/Contact.jsx';
import FloatingCall from './components/FloatingCall.jsx';
import Admin from './components/Admin.jsx';

const DEFAULT_CONFIG = {
  phone: '+94763314353',
  phoneDisplay: '076 331 4353',
  whatsapp: 'https://wa.me/94763314353',
  facebook: '#',
  instagram: '#',
  tiktok: '#'
};
const isAdminRoute = () => window.location.pathname.replace(/\/+$/, '') === '/admin';

export default function App() {
  const { t } = useLang();
  const [config, setConfig] = useState(DEFAULT_CONFIG);
  const [types, setTypes] = useState([]);
  const [works, setWorks] = useState([]);
  const [active, setActive] = useState(null);
  const adminPage = isAdminRoute();

  useEffect(() => {
    if (adminPage) return;
    if (!window.location.hash) {
      if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    }
    getConfig().then(setConfig).catch(() => {});
    getTypes().then(setTypes).catch(() => {});
    getWorks().then(setWorks).catch(() => {});
  }, [adminPage]);

  if (adminPage) return <Admin />;

  return (
    <>
      <main>
        <Hero config={config} />
        <Types types={types} onPick={setActive} />
        <Works types={types} works={works} active={active} setActive={setActive} />
        <Contact config={config} />
      </main>
      <footer className="footer">
        <span>© {new Date().getFullYear()} 3M · {t('rights')}</span>
        <a className="admin-link-btn" href="/admin">Admin</a>
      </footer>
      <FloatingCall />
    </>
  );
}