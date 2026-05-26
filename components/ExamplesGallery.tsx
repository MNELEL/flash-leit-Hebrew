import React, { useState, useMemo } from 'react';

interface ExampleItem {
  id: string;
  title: string;
  description: string;
  prompt: string;
  emoji: string;
  category: 'apps' | 'dashboards' | 'games';
  badges: string[];
}

interface ExamplesGalleryProps {
  onSelectPrompt: (prompt: string, startImmediately: boolean) => void;
  onBack: () => void;
}

const CATEGORIES = [
  { id: 'all', name: 'הכל' },
  { id: 'apps', name: 'יישומים וכלים' },
  { id: 'dashboards', name: 'מערכות בקרה ומידע' },
  { id: 'games', name: 'משחקים ומיקרו-אתרים' },
];

const EXAMPLES: ExampleItem[] = [
  {
    id: 'flight-board',
    title: 'לוח טיסות ממריאות רטרו-עתידני',
    description: 'לוח טיסות לתחנת חלל בעיצוב ניאון כהה. כולל עדכוני סטטוס בזמן אמת (בוורפ, מעוכב, בעלייה), חיפוש וסינון טיסות, ושעון קוסמי קבוע.',
    emoji: '🚀',
    category: 'apps',
    badges: ['עיצוב ניאון כהה', 'ממשק דינמי בזמן אמת', 'סינונים וחיפושים', 'אנימציות CSS'],
    prompt: 'A retro-futuristic airport flight departure board in dark tech neon style. Features scrolling departures with live status updates (Boarding, Delayed, Warp-Speed), a clock showing space-time, dynamic gates, searching with filter, and clickable flight numbers showing detail sidebars. Responsive and styled beautifully.'
  },
  {
    id: 'color-palette',
    title: 'מחולל פלטת צבעים מונחה נגישות',
    description: 'מערכת לבניית צבעים עם בדיקת יחסי ניגודיות תקן WCAG בזמן אמת. כולל נעילת צבעים, ערבוב אקראי, מצב תצוגה כהה/בהירה והעתקת קודי HEX.',
    emoji: '🎨',
    category: 'apps',
    badges: ['בדיקת נגישות WCAG', 'ניהול מצב מורכב', 'אינטראקטיביות מלאה', 'העתקת צבע קלילה'],
    prompt: 'A complete accessible design color palette generator tool in modern minimalist style. Users can lock colors, randomize palettes, see live WCAG contrast ratio calculations for text on backgrounds representing that color, toggle dark/light preview screens, and click-to-copy HEX codes. Uses Inter font and is beautifully coded.'
  },
  {
    id: 'deep-sea',
    title: 'מדריך שדה למעמקי האוקיינוס',
    description: 'מסע חווייתי המאפשר גלילה אל שכבות העומק של הים. חשיפת יצורים נדירים כגון דג-חכה ואייזופוד ענק עם מידע עשיר ותנועות אטמוספריות.',
    emoji: '🐙',
    category: 'games',
    badges: ['גלילה אוקיינוגרפית', 'אפקטים אטמוספריים', 'אקורדיון מידע', 'אנימציה רצה'],
    prompt: 'An interactive ocean depth scroller field guide for mysterious abyssal sea creatures. Scrolling down moves through different depth zones (Twilight, Midnight, Abyssal, Hadal zones). Click on individual retro-glow cards representing deep-sea creatures (e.g. Anglerfish, Giant Isopod) to open an inline details accordion. Pure HTML/CSS with gorgeous atmospheric animations.'
  },
  {
    id: 'volcano',
    title: 'לוח בקרה לניטור הרי געש פעילים',
    description: 'מערכת שליטה המציגה רעשים סיסמיים דינמיים באמצעות SVG, מדדי סיכון וחום, ויומן עדכונים חי לכל פליטת קיטור או רעידת אדמה קלה.',
    emoji: '🌋',
    category: 'dashboards',
    badges: ['הדמיית SVG חיה', 'מד גובה סיכון פעיל', 'סימולציית רעידות', 'התראות מבוססות מצב'],
    prompt: 'A live emergency dashboard for planetary volcano monitoring and seismic alerts. Left panel shows seismic tremor chart drawn with svg. Mid panel shows a hazard active level meter. Right panel shows a custom live log of minor steam releases and eruption history. Clicking \'Simulate Tremor\' triggers alert changes. Modern aesthetic in vivid warm/charcoal palettes.'
  },
  {
    id: 'vinyl',
    title: 'קטלוג ונגן תקליטים קלאסיים (ויניל)',
    description: 'חגיגה נוסטלגית של שנות ה-70 וה-80. החליפו תקליטים על פטיפון פיזי המגיב ללחיצות, צפו במילים של השירים ותיהנו מאנימציות מחט.',
    emoji: '📻',
    category: 'games',
    badges: ['אנימציית סיבוב פטיפון', 'חלופת סטיקרים חמה', 'מילים דינמיות', 'אינטראקציה אנלוגית'],
    prompt: 'A retro music catalog of 70s-80s classical vinyl rock records. Left side shows a spinning record turntable with a play/pause selector. Right side shows a grid of classic tracks. Clicking a track swaps the record sleeve background, displays lyrics, and animates the needle onto the spinning vinyl disc. Highly visual with elegant nostalgia styling.'
  },
  {
    id: 'pension',
    title: 'מחשבון פיננסי עצמאי לפנסיה',
    description: 'ממשק אינטראקטיבי המעניק לבעלי חסכונות כלים לבדיקת ריבית דריבית, קביעת יעדי פרישה עם גרפים של SVG המתעדכנים דינמית לפי השינויים שלכם.',
    emoji: '📈',
    category: 'dashboards',
    badges: ['נוסחאות פיננסיות', 'גרפים וקטוריים מתעדכנים', 'בקרי גלילה דינמיים', 'ייעוץ מותאם אישית'],
    prompt: 'A highly engaging financial planning and interactive pension calculator. Includes slider controls for current age, retirement goals, and monthly savings. Shows results using beautiful live SVG graphs representing compound interest over time, with an interactive advice card generator that changes dynamically as values shift. Polished like a fine-tech landing page.'
  },
  {
    id: 'metro',
    title: 'מתכנן מסלולים וכרטיסי נסיעה',
    description: 'לוח ניווט לרכבות תחתיות המקשר בין תחנות מוצא ויעד, מסלולי מעבר מומלצים, תמחורי נסיעה וסימולטור רכישת כרטיסים על גבי מפה ייעודית.',
    emoji: '🚇',
    category: 'apps',
    badges: ['מפת קווים סכמטית', 'מחשבון מסלולים חכם', 'סימולטור רכישה', 'רספונסיביות מלאה'],
    prompt: 'An interactive metro line transit route planner and fare ticket calculator. Features a schematic rail network map, selectors for start and destination stations, live route recommendations with transfers, travel time, and ticket buying flow. Styling is clean modern transit style (Helvetica-like feel). Highly interactive and fully styled.'
  },
  {
    id: 'cocktail',
    title: 'יוצר מתכוני קוקטיילים דינמי',
    description: 'ברים ומיקסולוגיה אישית במדע מדויק. ביחרו משקאות בסיס, תמציות ותוספות, וצפו בקוקטייל נמזג לכוס CSS צבעונית בהתאם למרכיבים שבחרתם.',
    emoji: '🍹',
    category: 'games',
    badges: ['כוס מזיגה נוזלית ב-CSS', 'מערכת מיקסולוגיה', 'סינון מרכיבים', 'שלבי הכנה שלב-אחר-שלב'],
    prompt: 'An interactive cocktail recipe sandbox and mixology bar assistant. Users can select multiple base spirits (Gin, Rum, Whiskey) and mixers (Lime, Tonic, Syrup) from a list, click \'Mix Drink\', and see a matching drink served in a dynamically styled CSS glass, complete with realistic layer colors, recipe details, mixing steps, and historical origin. Super responsive and visually stunning.'
  }
];

const getBadgeStyles = (badge: string) => {
  const norm = badge.toLowerCase();
  
  if (norm.includes('svg') || norm.includes('גרפים') || norm.includes('מדדים') || norm.includes('הדמיה') || norm.includes('וקטוריים')) {
    return {
      bg: 'bg-purple-950/40 text-purple-300 border border-purple-800/50',
      icon: 'insights'
    };
  }
  if (norm.includes('אנימצי') || norm.includes('סיבוב') || norm.includes('אפקטים') || norm.includes('ניאון') || norm.includes('רטרו') || norm.includes('פטיפון')) {
    return {
      bg: 'bg-pink-950/40 text-pink-300 border border-pink-800/50',
      icon: 'auto_awesome'
    };
  }
  if (norm.includes('דינמי') || norm.includes('בזמן אמת') || norm.includes('חיים') || norm.includes('מחזורי') || norm.includes('מיקסולוגיה')) {
    return {
      bg: 'bg-emerald-950/40 text-emerald-300 border border-emerald-800/50',
      icon: 'bolt'
    };
  }
  if (norm.includes('מחשבון') || norm.includes('נוסחאות') || norm.includes('חישוב') || norm.includes('פיננסי') || norm.includes('תשלום')) {
    return {
      bg: 'bg-cyan-950/40 text-cyan-300 border border-cyan-800/50',
      icon: 'calculate'
    };
  }
  if (norm.includes('חיפוש') || norm.includes('סינון') || norm.includes('שליטה') || norm.includes('כלי') || norm.includes('מערכת') || norm.includes('תקני') || norm.includes('נגישות') || norm.includes('משתנה') || norm.includes('התאמ') || norm.includes('בוחר')) {
    return {
      bg: 'bg-amber-950/40 text-amber-300 border border-amber-800/50',
      icon: 'construction'
    };
  }
  if (norm.includes('קולינריה') || norm.includes('כוס') || norm.includes('הכנה') || norm.includes('מוזיקה') || norm.includes('וינטג\'')) {
    return {
      bg: 'bg-rose-950/40 text-rose-300 border border-rose-800/50',
      icon: 'palette'
    };
  }
  if (norm.includes('תחבורה') || norm.includes('מפה') || norm.includes('מסלול') || norm.includes('חינוכי') || norm.includes('גלילה')) {
    return {
      bg: 'bg-blue-950/40 text-blue-300 border border-blue-800/50',
      icon: 'explore'
    };
  }

  return {
    bg: 'bg-zinc-800/60 text-zinc-300 border border-zinc-700/60',
    icon: 'api'
  };
};

export const ExamplesGallery: React.FC<ExamplesGalleryProps> = ({ onSelectPrompt, onBack }) => {
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sharingItem, setSharingItem] = useState<ExampleItem | null>(null);
  const [copyFeedback, setCopyFeedback] = useState(false);

  const filteredExamples = useMemo(() => {
    return EXAMPLES.filter(item => {
      const matchesCategory = activeCategory === 'all' || item.category === activeCategory;
      const matchesQuery = searchQuery.trim() === '' || 
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        item.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.badges.some(badge => badge.toLowerCase().includes(searchQuery.toLowerCase()));
      return matchesCategory && matchesQuery;
    });
  }, [activeCategory, searchQuery]);

  return (
    <div className="w-full h-full bg-[#18181b] overflow-y-auto px-6 py-8 md:px-12 flex flex-col font-sans" dir="rtl" style={{ color: '#e4e4e7' }}>
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#2d2f34] pb-6 mb-6">
        <div>
          <button 
            onClick={onBack}
            className="flex items-center gap-1.5 text-sm text-[#9aa0a6] hover:text-white transition-colors mb-2 group"
          >
            <span className="material-symbols-outlined text-[18px] transform scale-x-[-1] group-hover:translate-x-1 transition-transform">arrow_forward</span>
            <span>חזרה לחיפוש</span>
          </button>
          <h1 className="text-2xl md:text-3xl font-bold font-sans tracking-tight text-white mb-1">
            גלריית הדוגמאות של Flash-Lite
          </h1>
          <p className="text-sm md:text-base text-[#9aa0a6]">
            בחרו דוגמה יוצאת דופן כדי לראות את כוחו של דגם Gemini 3.1 Flash-Lite בזמן אמת!
          </p>
        </div>

        {/* Input search nested in header */}
        <div className="relative w-full md:w-64">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="חיפוש דוגמאות..."
            className="w-full text-sm bg-[#222429] border border-[#2d2f34] focus:border-white/40 outline-none rounded-lg px-3 py-2 text-right text-white pr-9"
            style={{ direction: 'rtl' }}
          />
          <span className="material-symbols-outlined absolute right-3 top-2.5 text-[#5f6368] text-[18px]">search</span>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2 mb-8">
        {CATEGORIES.map(cat => (
          <button
            key={cat.id}
            onClick={() => setActiveCategory(cat.id)}
            className={`px-4 py-2 text-xs md:text-sm font-medium rounded-full cursor-pointer transition-all duration-150 ${
              activeCategory === cat.id
                ? 'bg-white text-black font-semibold'
                : 'bg-[#222429] text-[#9aa0a6] hover:bg-[#2d2f34] hover:text-white'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Grid of cards */}
      {filteredExamples.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center py-12">
          <span className="material-symbols-outlined text-5xl text-[#5f6368] mb-4">search_off</span>
          <p className="text-lg text-[#9aa0a6]">לא נמצאו דוגמאות תואמות לחיפוש שלכם.</p>
          <button 
            onClick={() => { setSearchQuery(''); setActiveCategory('all'); }} 
            className="mt-3 text-[#cbd5e1] underline hover:text-white transition-colors text-sm"
          >
            אפסו את המסננים
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pb-12">
          {filteredExamples.map(item => (
            <div 
              key={item.id}
              className="bg-[#1f2025] hover:bg-[#24262c] rounded-xl border border-[#2d2f34] hover:border-[#424449] transition-all duration-200 p-5 flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-start justify-between mb-3 gap-2">
                  <div className="flex items-start gap-3.5">
                    <span className="text-3xl p-2 bg-[#2a2b30] rounded-xl select-none group-hover:scale-110 transition-transform duration-200">
                      {item.emoji}
                    </span>
                    <div className="flex-1">
                      <h3 className="text-base md:text-lg font-bold text-white group-hover:text-white leading-tight mb-1">
                        {item.title}
                      </h3>
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {item.badges.map((badge, idx) => {
                          const style = getBadgeStyles(badge);
                          return (
                            <span 
                              key={idx} 
                              onClick={(e) => {
                                e.stopPropagation();
                                setSearchQuery(badge);
                              }}
                              className={`text-[10px] md:text-xs font-semibold px-2 py-0.5 rounded-md flex items-center gap-1 transition-all duration-150 cursor-pointer hover:brightness-125 select-none ${style.bg}`}
                              title={`סנן דוגמאות לפי "${badge}"`}
                            >
                              <span className="material-symbols-outlined text-[12px] shrink-0 font-normal">{style.icon}</span>
                              <span>{badge}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSharingItem(item);
                    }}
                    className="p-1.5 text-[#9aa0a6] hover:text-white hover:bg-[#2d2f34] rounded-lg transition-all focus:outline-none cursor-pointer flex items-center justify-center self-start shrink-0"
                    title="שתף דוגמה זו"
                    aria-label="שתף"
                  >
                    <span className="material-symbols-outlined text-[18px]">share</span>
                  </button>
                </div>
                <p className="text-xs md:text-sm text-[#9aa0a6] leading-relaxed mb-6">
                  {item.description}
                </p>
              </div>

              {/* Action Buttons with clear CTA */}
              <div className="flex flex-row gap-2" style={{ flexDirection: 'row' }}>
                <button
                  onClick={() => onSelectPrompt(item.prompt, true)}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold py-2.5 bg-white text-black rounded-lg hover:bg-[#e4e4e7] transition-all duration-150 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]">play_arrow</span>
                  <span>בנה אתר כעת</span>
                </button>
                <button
                  onClick={() => onSelectPrompt(item.prompt, false)}
                  className="flex-1 flex items-center justify-center gap-1.5 text-xs text-[#cbd5e1] bg-[#2a2c31] py-2.5 rounded-lg hover:bg-[#34373d] hover:text-white transition-all duration-150 cursor-pointer border border-[#3e4147]"
                  title="העתק את ההנחיה אל תיבת החיפוש בדף הבית כדי לשנות ולהתאים אותה"
                >
                  <span className="material-symbols-outlined text-[16px]">edit_note</span>
                  <span>התאם הצעה</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Share Modal Overlay */}
      {sharingItem && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs font-sans" 
          dir="rtl"
          onClick={() => { setSharingItem(null); setCopyFeedback(false); }}
        >
          <div 
            className="w-full max-w-md bg-[#1f2025] rounded-xl border border-[#2d2f34] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-[#2d2f34] px-5 py-4">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{sharingItem.emoji}</span>
                <h3 className="text-base md:text-lg font-bold text-white">שתפו את: {sharingItem.title}</h3>
              </div>
              <button 
                onClick={() => { setSharingItem(null); setCopyFeedback(false); }}
                className="text-[#9aa0a6] hover:text-white p-1 rounded-lg hover:bg-[#2d2f34] transition-colors cursor-pointer flex items-center justify-center"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4">
              {/* Prompt Preview & Copy */}
              <div>
                <label className="block text-xs text-[#9aa0a6] mb-1.5 font-semibold">הנחיית הבנייה המקורית של Gemini:</label>
                <div className="relative">
                  <div className="text-xs bg-[#16171b] border border-[#2d2f34] p-3 rounded-lg text-[#cbd5e1] leading-relaxed font-mono max-h-24 overflow-y-auto break-words whitespace-pre-wrap select-all">
                    {sharingItem.prompt}
                  </div>
                  <button 
                    onClick={() => {
                      navigator.clipboard.writeText(sharingItem.prompt);
                      setCopyFeedback(true);
                      setTimeout(() => setCopyFeedback(false), 2000);
                    }}
                    className="absolute bottom-2 left-2 px-2.5 py-1 bg-[#2a2c31] text-white hover:bg-[#34373d] rounded text-[10px] font-semibold transition-all border border-[#3e4147] flex items-center gap-1 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[12.5px]">content_copy</span>
                    <span>העתק הנחיה</span>
                  </button>
                </div>
              </div>

              {/* Direct Launch Link Input & Copy */}
              <div>
                <label className="block text-xs text-[#9aa0a6] mb-1.5 font-semibold">קישור להרצה ישירה בדפדפן:</label>
                <div className="flex items-center gap-1.5">
                  <input 
                    type="text" 
                    readOnly 
                    value={`${window.location.origin}${window.location.pathname}?prompt=${encodeURIComponent(sharingItem.prompt)}`} 
                    className="flex-1 text-xs bg-[#16171b] border border-[#2d2f34] px-3 py-2.5 rounded-lg text-[#9aa0a6] truncate select-all outline-none"
                  />
                  <button 
                    onClick={() => {
                      const url = `${window.location.origin}${window.location.pathname}?prompt=${encodeURIComponent(sharingItem.prompt)}`;
                      navigator.clipboard.writeText(url);
                      setCopyFeedback(true);
                      setTimeout(() => setCopyFeedback(false), 2000);
                    }}
                    className="px-3 py-2.5 bg-white text-black text-xs font-semibold rounded-lg hover:bg-[#cbd5e1] transition-all duration-150 shrink-0 cursor-pointer flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[16px]">{copyFeedback ? 'check' : 'link'}</span>
                    <span>{copyFeedback ? 'הועתק!' : 'העתק קישור'}</span>
                  </button>
                </div>
              </div>

              {/* Social Sharing */}
              <div className="pt-3 border-t border-[#2d2f34]">
                <label className="block text-xs text-[#9aa0a6] mb-2.5 font-semibold text-right">שתפו ברשתות חברתיות:</label>
                <div className="grid grid-cols-3 gap-2">
                  <a 
                    href={`https://api.whatsapp.com/send?text=${encodeURIComponent(`שלום! תראו את הדוגמה המדהימה הזו בדפדפן Flash-Lite: "${sharingItem.title}". תוכלו לצפות בה ולהריץ אותה ישירות כאן: ` + `${window.location.origin}${window.location.pathname}?prompt=${encodeURIComponent(sharingItem.prompt)}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col md:flex-row items-center justify-center gap-1 py-2 px-1 bg-[#25D366] text-white hover:bg-[#20ba5a] rounded-lg text-xs font-semibold transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]">chat</span>
                    <span>WhatsApp</span>
                  </a>

                  <a 
                    href={`https://x.com/intent/tweet?text=${encodeURIComponent(`הנה אתר מתוך גלריית הדוגמאות השיתופית של דפדפן Flash-Lite: "${sharingItem.title}"! נסו לבנות אותו כעת: `)}&url=${encodeURIComponent(`${window.location.origin}${window.location.pathname}?prompt=${encodeURIComponent(sharingItem.prompt)}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col md:flex-row items-center justify-center gap-1 py-2 px-1 bg-black text-white hover:bg-zinc-800 rounded-lg text-xs font-semibold border border-zinc-700 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16.5px]">send</span>
                    <span>X (Twitter)</span>
                  </a>

                  <a 
                    href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(`${window.location.origin}${window.location.pathname}?prompt=${encodeURIComponent(sharingItem.prompt)}`)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col md:flex-row items-center justify-center gap-1 py-1 px-1 bg-[#1877F2] text-white hover:bg-[#1464cd] rounded-lg text-xs font-semibold transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16.5px]">public</span>
                    <span>Facebook</span>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
