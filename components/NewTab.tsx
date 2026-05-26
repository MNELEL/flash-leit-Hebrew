import React, { useState, useEffect } from 'react';
import { ExamplesGallery } from './ExamplesGallery';

interface NewTabProps {
  onCreatePage: (prompt: string) => void;
  initialViewMode?: 'search' | 'examples';
  onViewModeChange?: (mode: 'search' | 'examples') => void;
}

const LUCKY_PROMPTS = [
  "מחולל פלטת צבעים עם יחסי ניגודיות וציוני נגישות",
  "לוח טיסות ממריאות עבור טרמינל תעופה רטרו-עתידני",
  "יוצר מתכוני קוקטיילים אינטראקטיבי שבו בוחרים מרכיבים ומקבלים הצעות למשקאות",
  "לוח בקרה למעקב אחר הרי געש עם פעילות סיסמית ורמות התרעה",
  "מדריך שדה של יצורי מעמקי הים עם אזורי עומק ומפות מחיה",
  "מתכנן מסלולי תחבורה ציבורית המציג חיבורים, תעריפים וזמני נסיעה",
  "יומן משימות חלל עם פרופילי צוות, ניסויים ועדכוני סטטוס",
  "קטלוג אוסף תקליטי ויניל וינטג' הממוין לפי ז'אנר ועשור",
  "אינדקס מסלולי טיול רגלי עם פרופילי גובה ורמות קושי",
  "לוח זמנים למעבורת עבור ארכיפלג איים עם מפות מסלול"
];

export const NewTab: React.FC<NewTabProps> = ({ 
  onCreatePage, 
  initialViewMode = 'search', 
  onViewModeChange 
}) => {
  const [prompt, setPrompt] = useState('');
  const [viewMode, setViewMode] = useState<'search' | 'examples'>(initialViewMode);
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallGuide, setShowInstallGuide] = useState(false);
  const [isStandalone, setIsStandalone] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setViewMode(initialViewMode);
  }, [initialViewMode]);

  useEffect(() => {
    // Check display mode
    if (window.matchMedia('(display-mode: standalone)').matches || (window.navigator as any).standalone) {
      setIsStandalone(true);
    }

    const handleBeforePrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforePrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforePrompt);
    };
  }, []);

  const handleInstallClick = async () => {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      console.log(`User installation outcome: ${outcome}`);
      setDeferredPrompt(null);
    } else {
      setShowInstallGuide(true);
    }
  };

  const handleViewModeChange = (mode: 'search' | 'examples') => {
    setViewMode(mode);
    if (onViewModeChange) {
      onViewModeChange(mode);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (prompt.trim()) {
      onCreatePage(prompt.trim());
    }
  };

  const handleHowItWorks = () => {
    onCreatePage(
      `A docs page in Hebrew for "Flash-Lite Browser" (דפדפן פלאש-לייט) — a demo powered by Gemini 3.1 Flash-Lite, a model released in March 2026. ` +
      `Ensure the page is written entirely in high-quality Hebrew. ` +
      `The Flash-Lite Browser demo works by sending the user's description in Hebrew or English to the Gemini API, and Gemini generates a complete HTML page in real-time using streaming. ` +
      `The page is rendered live in an iframe as tokens arrive. Links within the page trigger new prompts to Gemini, so users can navigate an entirely AI-generated web. ` +
      `Introduce the Flash-Lite Browser in the docs, how every page is generated in realtime by Gemini 3.1 Flash-Lite, how each click becomes a new prompt, generated based on the previous page. ` +
      `All pages are generated from scratch using a prompt, including this one. State that this is enabled by the speed and coding capabilities of Gemini 3.1 Flash-Lite.` +
      `Add that this is an experiment only, Gemini can make mistakes, results may vary. Don't make claims about 'worlds first' or 'groundbreaking'.` +
      `Emphasize that every page (*including this one*!) is generated from scratch. Generations use the previous page only, there is no state apart from the previous page.` +
      `Add a call to action of 'See Examples' (ראה דוגמאות) which takes the user to a page with examples of things Gemini can generate.`
    );
  };

  const handleLucky = () => {
    if (prompt.trim().length >= 3) {
      onCreatePage(prompt.trim());
    } else {
      const randomPrompt = LUCKY_PROMPTS[Math.floor(Math.random() * LUCKY_PROMPTS.length)];
      onCreatePage(randomPrompt);
    }
  };

  const handleSelectExample = (selectedPrompt: string, startImmediately: boolean) => {
    if (startImmediately) {
      onCreatePage(selectedPrompt);
    } else {
      setPrompt(selectedPrompt);
      handleViewModeChange('search');
    }
  };

  if (viewMode === 'examples') {
    return (
      <ExamplesGallery 
        onSelectPrompt={handleSelectExample} 
        onBack={() => handleViewModeChange('search')} 
      />
    );
  }

  return (
    <div className="newtab-page" dir="rtl">
      <div className="newtab-content">
        {/* Branding — visible only on mobile (CSS-controlled) */}
        <div className="newtab-branding">
          <h1 className="newtab-brand-title">דפדפן Flash-Lite</h1>
          <p className="newtab-brand-subtitle">דמיינו כל אתר אינטרנט, המופק בזמן אמת על ידי Gemini 3.1 Flash-Lite</p>
        </div>

        <form onSubmit={handleSubmit} className="newtab-form">
          <div className="newtab-input-row" style={{ flexDirection: 'row' }}>
            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              className="newtab-input"
              placeholder="דמיינו כל אתר אינטרנט..."
              aria-label="תארו אתר אינטרנט שברצונכם ליצור"
              style={{ textAlign: 'right', direction: 'rtl' }}
              autoFocus
            />
            <button type="submit" className="newtab-submit" aria-label="שלח" style={{ padding: '0 14px 0 14px' }}>
              <span className="material-symbols-outlined" style={{ transform: 'scaleX(-1)' }}>keyboard_return</span>
            </button>
          </div>
        </form>

        <div className="newtab-buttons" style={{ display: 'flex', flexDirection: 'row', gap: '12px' }}>
          <button onClick={handleHowItWorks} className="newtab-btn newtab-how-it-works hover:opacity-90" style={{ cursor: 'pointer' }}>
            איך זה עובד?
          </button>
          <button onClick={() => handleViewModeChange('examples')} className="newtab-btn hover:opacity-90 font-semibold" style={{ cursor: 'pointer', background: 'white', color: 'black' }}>
            ראה דוגמאות
          </button>
          <button onClick={handleLucky} className="newtab-btn newtab-lucky hover:opacity-90" style={{ cursor: 'pointer' }}>
            אני מרגיש בר מזל
          </button>
        </div>

        {/* Android Installation Assistance Center */}
        <div className="w-full max-w-lg mt-4 bg-[#1f2025]/80 border border-[#2d2f34] hover:border-white/10 rounded-xl p-4 transition-all duration-300 backdrop-blur-md">
          <div className="flex items-center justify-between text-right">
            <div className="flex items-center gap-2.5">
              <span className="text-2xl">📱</span>
              <div>
                <h4 className="text-sm font-bold text-white leading-tight">התקנה על אנדרואיד</h4>
                <p className="text-[11px] text-[#9aa0a6] mt-0.5">מדריך למכשירים ללא דפדפן וקיוסקים</p>
              </div>
            </div>
            <button 
              type="button"
              onClick={() => setShowInstallGuide(prev => !prev)}
              className="px-2.5 py-1.5 text-xs font-semibold bg-[#2a2b30] hover:bg-[#32343a] text-[#e8eaed] rounded-lg border border-[#3c4043] transition-colors cursor-pointer flex items-center gap-1"
            >
              <span>{showInstallGuide ? 'סגור מדריך' : 'הצג מדריך'}</span>
              <span className="material-symbols-outlined text-[14px]">
                {showInstallGuide ? 'expand_less' : 'expand_more'}
              </span>
            </button>
          </div>

          {/* Prompt banner when dynamic PWA installation matches */}
          {deferredPrompt && (
            <div className="mt-3 pt-3 border-t border-[#2d2f34] flex items-center justify-between bg-emerald-500/10 border border-emerald-500/20 p-3 rounded-lg">
              <div className="text-right flex-1 pl-2">
                <p className="text-xs font-semibold text-emerald-400">התקנה מהירה זמינה!</p>
                <p className="text-[10px] text-[#9aa0a6]">המערכת מוכנה להתקנה ישירה בלחיצה אחת</p>
              </div>
              <button
                type="button"
                onClick={handleInstallClick}
                className="px-3 py-1.5 text-xs font-bold bg-emerald-500 text-black hover:bg-emerald-400 rounded-lg shadow transition-all cursor-pointer flex items-center gap-1 shrink-0"
              >
                <span className="material-symbols-outlined text-[15px]">download</span>
                <span>התקן כעת</span>
              </button>
            </div>
          )}

          {/* Interactive instruction guides */}
          {showInstallGuide && (
            <div className="mt-3.5 pt-3 border-t border-[#2d2f34] text-right space-y-3">
              <p className="text-xs text-[#cbd5e1] leading-relaxed">
                מכשירי אנדרואיד מסוימים (כרכבים, טאבלטים מוגבלים או קיוסקים) אינם כוללים דפדפן אינטרנט גלוי בממשק. להלן הדרכים המומלצות להרצת <strong className="text-white">דפדפן Flash-Lite</strong> כמערכת עצמאית (Standalone Web App):
              </p>

              <div className="space-y-2.5 text-xs">
                {/* Method 1: WebView Utilities */}
                <div className="bg-[#16171b] p-3 rounded-lg border border-[#2d2f34]">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-emerald-400 font-bold text-sm">1.</span>
                    <strong className="text-white">שימוש במחוללי WebAPK עצמאיים (מומלץ)</strong>
                  </div>
                  <p className="text-[#9aa0a6] text-[11px] leading-relaxed">
                    במכשירים ללא דפדפן מובנה, מומלץ להתקין יישום קליל ליצירת יישומוני WebView עצמאיים דוגמת <strong className="text-slate-300">Hermit</strong> או <strong className="text-slate-300">Native Alpha</strong>. 
                     הזינו בהם את כתובת האפליקציה למטה, והם ייצרו עבורכם קובץ קישור עצמאי ללא תלות בדפדפנים חיצוניים.
                  </p>
                  <div className="flex items-center gap-1.5 mt-2 bg-black/40 p-2 rounded-md border border-[#2d2f34] justify-between">
                    <span className="bg-[#2c2e35] text-[10px] text-[#8ab4f8] px-2 py-0.5 rounded font-mono select-all truncate flex-1 block text-left mr-2">
                      {window.location.origin}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(window.location.origin);
                        setCopiedLink(true);
                        setTimeout(() => setCopiedLink(false), 2000);
                      }}
                      className="px-2 py-1 bg-white text-black font-semibold rounded text-[10px] hover:bg-zinc-200 transition-all shrink-0 cursor-pointer"
                    >
                      {copiedLink ? 'הועתק!' : 'העתק'}
                    </button>
                  </div>
                </div>

                {/* Method 2: Manual additions via secondary browsers */}
                <div className="bg-[#16171b] p-3 rounded-lg border border-[#2d2f34]">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-emerald-400 font-bold text-sm">2.</span>
                    <strong className="text-white">הוספה למסך הבית (פיסת PWA)</strong>
                  </div>
                  <p className="text-[#9aa0a6] text-[11px] leading-relaxed">
                    אם מותקן במכשיר דפדפן צד-שלישי כלשהו (כמו Chrome או Opera):
                    לחצו על שלוש הנקודות בתפריט הדפדפן <strong className="text-white">(⋮)</strong> ובחרו באפשרות <strong className="text-[#8ab4f8]">"הוסף למסך הבית" (Add to Home Screen)</strong> או <strong className="text-[#8ab4f8]">התקן יישום</strong>.
                  </p>
                </div>

                {/* Method 3: Bookmark shortcuts */}
                <div className="bg-[#16171b] p-3 rounded-lg border border-[#2d2f34]">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-emerald-400 font-bold text-sm">3.</span>
                    <strong className="text-white">הרצה בקיוסקים ומנטרלי דפדפן</strong>
                  </div>
                  <p className="text-[#9aa0a6] text-[11px] leading-relaxed">
                    דפדפן Flash-Lite תומך ברישום שירותי מנוע ברקע (Service Worker) מלא המבטיח שמירת קבצים מקומיים, נטעי עיצוב וגרפיקה, מה שמאפשר גם למערכות המריצות WebViews מקומיים להעלות את הממשק באופן מיידי ומאובטח.
                  </p>
                </div>
              </div>

              <div className="text-center pt-1">
                <span className="text-[10px] text-[#5f6368]">טכנולוגיית Progressive Web App (PWA) מופעלת</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};