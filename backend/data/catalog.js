// Categories + past works. Names are trilingual: t(English, Tamil, Sinhala).
// swatch: 'single' | 'multi' | 'custom' | undefined  -> small colour hint shown on the card.
// Photos: backend/public/images/types/<id>.jpg  and  backend/public/images/works/<id>-1.jpg
const t = (en, ta, si) => ({ en, ta, si });

export const types = [
  { id: 'single-color',    swatch: 'single', name: t('Single Color Deco', 'ஒரே நிற அலங்காரம்', 'තනි වර්ණ සැරසිලි') },
  { id: 'multi-color',     swatch: 'multi',  name: t('Multi Color Deco', 'பல வண்ண அலங்காரம்', 'බහු වර්ණ සැරසිලි') },
  { id: 'panthal',         swatch: 'custom', name: t('Single Color Panthal', 'ஒரே நிற பந்தல்', 'තනි වර්ණ පන්දල්'),
    note: t('Pick any colour you like', 'விரும்பிய நிறத்தைத் தேர்வு செய்யலாம்', 'කැමති වර්ණයක් තෝරාගත හැක') },
  { id: 'vertical-single', swatch: 'single', name: t('Single Color Vertical Deco', 'ஒரே நிற செங்குத்து அலங்காரம்', 'තනි වර්ණ සිරස් සැරසිලි') },
  { id: 'vertical-multi',  swatch: 'multi',  name: t('Multi Color Vertical Deco', 'பல வண்ண செங்குத்து அலங்காரம்', 'බහු වර්ණ සිරස් සැරසිලි') },
  { id: 'cone-single',     swatch: 'single', name: t('Single Color Cone Deco', 'ஒரே நிற கூம்பு அலங்காரம்', 'තනි වර්ණ කේතු සැරසිලි') },
  { id: 'cone-multi',      swatch: 'multi',  name: t('Multi Color Cone Deco', 'பல வண்ண கூம்பு அலங்காரம்', 'බහු වර්ණ කේතු සැරසිලි') },
  { id: 'open-hall',       name: t('Open Place Full Hall Setup', 'திறந்தவெளி முழு மண்டப அலங்காரம்', 'විවෘත ස්ථාන සම්පූර්ණ ශාලා සැරසිලි') },
  { id: 'wedding-hall',    name: t('Wedding Hall Deco', 'திருமண மண்டப அலங்காரம்', 'මංගල ශාලා සැරසිලි') },
  { id: 'temple',          name: t('Temple Festival Deco', 'கோவில் திருவிழா அலங்காரம்', 'කෝවිල් උත්සව සැරසිලි') },
  { id: 'street',          name: t('Street Deco', 'தெரு அலங்காரம்', 'වීදි සැරසිලි') },
  { id: 'tree',            name: t('Tree Light Deco', 'மர விளக்கு அலங்காரம்', 'ගස් ආලෝක සැරසිලි') },
  { id: 'ring',            name: t('Ring Light Deco', 'வளைய விளக்கு அலங்காரம்', 'වළල් ආලෝක සැරසිලි') },
  { id: 'heart-entry',     name: t('Heart Shape Entry Deco', 'இதய வடிவ நுழைவாயில் அலங்காரம்', 'හදවත් හැඩැති ප්‍රවේශ සැරසිලි') },
  { id: 'welcome-board',   name: t('Welcome Board', 'வரவேற்பு பலகை', 'පිළිගැනීමේ පුවරුව') },
  { id: 'other',           name: t('Other Deco', 'மற்ற அலங்காரங்கள்', 'වෙනත් සැරසිලි') }
].map((x) => ({ ...x, image: `/images/types/${x.id}.jpg` }));

// One starter work per category. Add more below, e.g.
// { id: 101, type: 'tree', image: '/images/works/tree-2.jpg', title: t('Park tree lights', 'பூங்கா மர விளக்குகள்', 'උද්‍යාන ගස් ආලෝක') }
const moreWorks = [];

export const works = [
  ...types.map((ty, i) => ({ id: i + 1, type: ty.id, image: `/images/works/${ty.id}-1.jpg`, title: ty.name })),
  ...moreWorks
];