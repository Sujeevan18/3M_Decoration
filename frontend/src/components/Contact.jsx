import { useState } from 'react';
import { useLang } from '../i18n.jsx';
import { sendInquiry } from '../api.js';
import { PhoneIcon, WhatsAppIcon, FacebookIcon, InstagramIcon, TikTokIcon } from './Icons.jsx';

export default function Contact({ config }) {
  const { t } = useLang();
  const [form, setForm] = useState({ name: '', phone: '', message: '' });
  const [status, setStatus] = useState('idle'); // idle | sending | sent | error
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setStatus('sending');
    try { await sendInquiry(form); setStatus('sent'); setForm({ name: '', phone: '', message: '' }); }
    catch { setStatus('error'); }
  };

  const whatsappHref =
    config.whatsapp || (config.phone ? `https://wa.me/${String(config.phone).replace(/[^\d]/g, '')}` : '#');

  const socials = [
    { href: whatsappHref, label: 'WhatsApp', Icon: WhatsAppIcon },
    { href: config.facebook, label: 'Facebook', Icon: FacebookIcon },
    { href: config.instagram, label: 'Instagram', Icon: InstagramIcon },
    { href: config.tiktok, label: 'TikTok', Icon: TikTokIcon }
  ];

  return (
    <section className="band light" id="contact">
      <div className="wrap contact">
      <div className="contact-left">
        <h2>{t('contactTitle')}</h2>
        <p className="lead">{t('contactSub')}</p>
        <a className="call-card" href={`tel:${config.phone}`}>
          <span className="call-ic"><PhoneIcon width={28} height={28} /></span>
          <span><small>{t('callUs')}</small><strong>{config.phoneDisplay}</strong></span>
        </a>
        <p className="follow">{t('follow')}</p>
        <div className="socials">
          {socials.map(({ href, label, Icon }) => (
            <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}><Icon /></a>
          ))}
        </div>
      </div>

      <form className="form" onSubmit={submit}>
        <label>{t('name')}<input value={form.name} onChange={set('name')} required maxLength={80} autoComplete="name" /></label>
        <label>{t('phone')}<input value={form.phone} onChange={set('phone')} required inputMode="tel" autoComplete="tel" /></label>
        <label>{t('message')}<textarea rows="4" value={form.message} onChange={set('message')} maxLength={1000} /></label>
        <button className="btn primary" disabled={status === 'sending'}>{t('send')}</button>
        <p className={`note ${status}`} role="status">{status === 'sent' ? t('sent') : status === 'error' ? t('error') : ''}</p>
      </form>
      </div>
    </section>
  );
}