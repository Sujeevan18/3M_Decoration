import { createContext, useContext, useEffect, useState } from 'react';

export const LANGS = [
  { code: 'en', label: 'EN', name: 'English' },
  { code: 'ta', label: 'தமிழ்', name: 'Tamil' },
  { code: 'si', label: 'සිං', name: 'Sinhala' }
];

const dict = {
  en: {
    navTypes: 'Decorations', navWorks: 'Our work', navContact: 'Contact',
    heroTitle: 'We light up the moments you remember.',
    heroSub: 'We provide the necessary light decoration for wedding functions, birthday functions, temple festival',
    viewWorks: 'See our work', callNow: 'Call now',
    typesTitle: 'Choose your kind of glow', typesSub: 'Tap a type to see real events we have lit.',
    worksTitle: 'Events we have lit', all: 'All', noWorks: 'No photos in this type yet.',
    contactTitle: 'Plan your lighting', contactSub: 'Call us, or leave your number and we will call you back.',
    callUs: 'Call us', follow: 'Follow our work',
    name: 'Your name', phone: 'Phone number', message: 'What are you planning? (date, place, event)',
    send: 'Request a call back', sent: 'Thank you! We will call you soon.', error: 'Please enter your name and a valid phone number.',
    close: 'Close', rights: 'All rights reserved.'
  },
  ta: {
    navTypes: 'அலங்காரங்கள்', navWorks: 'எங்கள் பணிகள்', navContact: 'தொடர்புக்கு',
    heroTitle: 'உங்கள் நினைவுமிகு தருணங்களை நாங்கள் ஒளிரச் செய்கிறோம்.',
    heroSub: 'திருமண விழாக்கள், பிறந்தநாள் விழாக்கள், கோவில் திருவிழாக்கள் ஆகியவற்றுக்குத் தேவையான ஒளி அலங்காரங்களை நாங்கள் வழங்குகிறோம்.',
    viewWorks: 'எங்கள் பணிகளைப் பாருங்கள்', callNow: 'இப்போது அழைக்கவும்',
    typesTitle: 'உங்களுக்கான ஒளியைத் தேர்ந்தெடுங்கள்', typesSub: 'ஒரு வகையைத் தொட்டு எங்கள் பணிகளைப் பாருங்கள்.',
    worksTitle: 'நாங்கள் அலங்கரித்த நிகழ்வுகள்', all: 'அனைத்தும்', noWorks: 'இந்த வகையில் இன்னும் படங்கள் இல்லை.',
    contactTitle: 'உங்கள் அலங்காரத்தைத் திட்டமிடுங்கள்', contactSub: 'எங்களை அழைக்கவும், அல்லது உங்கள் எண்ணை விட்டால் நாங்கள் அழைப்போம்.',
    callUs: 'எங்களை அழைக்கவும்', follow: 'எங்களைப் பின்தொடருங்கள்',
    name: 'உங்கள் பெயர்', phone: 'தொலைபேசி எண்', message: 'உங்கள் திட்டம் என்ன? (திகதி, இடம், நிகழ்வு)',
    send: 'திரும்ப அழைக்கச் சொல்லுங்கள்', sent: 'நன்றி! விரைவில் அழைப்போம்.', error: 'பெயர் மற்றும் சரியான தொலைபேசி எண்ணை உள்ளிடவும்.',
    close: 'மூடு', rights: 'அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.'
  },
  si: {
    navTypes: 'සැරසිලි', navWorks: 'අපගේ වැඩ', navContact: 'අමතන්න',
    heroTitle: 'ඔබගේ අමතක නොවන මොහොත් අපි ආලෝකමත් කරමු.',
    heroSub: 'විවාහ උත්සව, උපන්දින උත්සව සහ කෝවිල් උත්සව සඳහා අවශ්‍ය ආලෝක සැරසිලි අපි සපයන්නෙමු.',
    viewWorks: 'අපගේ වැඩ බලන්න', callNow: 'දැන් අමතන්න',
    typesTitle: 'ඔබට ගැලපෙන ආලෝකය තෝරන්න', typesSub: 'වර්ගයක් තට්ටු කර අපගේ වැඩ බලන්න.',
    worksTitle: 'අප ආලෝකමත් කළ අවස්ථා', all: 'සියල්ල', noWorks: 'මෙම වර්ගයට තවම ඡායාරූප නැත.',
    contactTitle: 'ඔබේ සැරසිල්ල සැලසුම් කරන්න', contactSub: 'අපට අමතන්න, නැතහොත් ඔබේ අංකය තබන්න, අපි ඔබට අමතමු.',
    callUs: 'අපට අමතන්න', follow: 'අපව අනුගමනය කරන්න',
    name: 'ඔබේ නම', phone: 'දුරකථන අංකය', message: 'ඔබ සැලසුම් කරන්නේ කුමක්ද? (දිනය, ස්ථානය, අවස්ථාව)',
    send: 'ආපසු ඇමතුමක් ඉල්ලන්න', sent: 'ස්තූතියි! අපි ඉක්මනින් අමතමු.', error: 'කරුණාකර නම සහ වලංගු දුරකථන අංකයක් ඇතුළත් කරන්න.',
    close: 'වසන්න', rights: 'සියලුම හිමිකම් ඇවිරිණි.'
  }
};

const Ctx = createContext(null);

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('lang') || 'en');
  useEffect(() => {
    localStorage.setItem('lang', lang);
    document.documentElement.lang = lang;
  }, [lang]);
  const t = (key) => dict[lang][key] ?? dict.en[key] ?? key;
  const pick = (obj) => (typeof obj === 'string' ? obj : (obj && (obj[lang] || obj.en)) || ''); // pick text from string or { en, ta, si }
  return <Ctx.Provider value={{ lang, setLang, t, pick }}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);