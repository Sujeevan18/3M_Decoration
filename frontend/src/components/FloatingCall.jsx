import { PhoneIcon } from './Icons.jsx';
import { useLang } from '../i18n.jsx';

// Phone icon: takes the customer to the call section (#contact), where the tap-to-call button lives.
export default function FloatingCall() {
  const { t } = useLang();
  return (
    <a className="fab" href="#contact" aria-label={t('callNow')} title={t('callNow')}>
      <PhoneIcon width={26} height={26} />
    </a>
  );
}
