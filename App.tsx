import React, { useState, useCallback, useRef } from 'react';
import { OuterFrame } from './components/OuterFrame';
import { BrowserShell } from './components/BrowserShell';
import { Sandbox } from './components/Sandbox';
import { NewTab } from './components/NewTab';
import { streamPageGeneration } from './services/geminiService';
import { Page, Breadcrumb, TokenCount, FormFieldState, GroundingSource, Tab, createTab } from './types';
import { siteNameFromPrompt, parsePageFromHref, extractTitleFromHtml } from './utils/urlHelpers';

const App: React.FC = () => {
  // Tab state
  const [tabs, setTabs] = useState<Tab[]>([createTab()]);
  const [activeTabIndex, setActiveTabIndex] = useState(0);

  // Global controls (shared across tabs)
  const [isGrounded, setIsGrounded] = useState(false);

  // Interactive action custom direction state
  const [pendingAction, setPendingAction] = useState<{
    type: 'navigate' | 'action';
    href?: string;
    linkText?: string;
    intent?: string;
    payload?: string;
    formState?: FormFieldState[];
  } | null>(null);
  const [actionInstruction, setActionInstruction] = useState('');

  // Abort controllers keyed by tab id
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());

  const activeTab = tabs[activeTabIndex];
  const currentPage = activeTab.currentIndex >= 0 ? activeTab.history[activeTab.currentIndex] : null;

  // -- Helper to update the active tab immutably --
  const updateTab = useCallback((tabIndex: number, updater: (tab: Tab) => Tab) => {
    setTabs(prev => prev.map((t, i) => i === tabIndex ? updater(t) : t));
  }, []);

  // -- Core Generation Logic --
  const generate = useCallback(async (
    prompt: string,
    currentHtml: string | null,
    fallbackBreadcrumb: Breadcrumb,
    pushHistory: boolean = true,
    formState?: FormFieldState[]
  ) => {
    const tabIndex = activeTabIndex;
    const tabId = tabs[tabIndex].id;

    // Abort any in-flight request for this tab
    const existingController = abortControllersRef.current.get(tabId);
    if (existingController) {
      existingController.abort();
    }
    const controller = new AbortController();
    abortControllersRef.current.set(tabId, controller);

    updateTab(tabIndex, tab => ({
      ...tab,
      loading: true,
      loadingMessage: 'מזרים אתר מ-Gemini 3.1 Flash...',
      generatedContent: '',
      tokenCount: null,
      groundingSources: [],
      searchEntryPointHtml: '',
      breadcrumb: { sitename: fallbackBreadcrumb.sitename, page: '' },
      ...(pushHistory ? { navigationId: tab.navigationId + 1 } : {}),
    }));

    let fullHtml = '';
    let pageTokenCount: TokenCount = { input: 0, output: 0 };
    let pageGroundingSources: GroundingSource[] = [];
    let pageSearchEntryPointHtml = '';
    let titleExtracted = false;

    try {
      const stream = streamPageGeneration(prompt, currentHtml, isGrounded, controller.signal, formState, window.innerWidth <= 768);

      for await (const chunk of stream) {
        if (controller.signal.aborted) break;

        // Live token count updates (estimated during streaming)
        if (chunk.startsWith('__TOKEN__')) {
          try {
            const tokenData = JSON.parse(chunk.replace('__TOKEN__', ''));
            updateTab(tabIndex, tab => ({ ...tab, tokenCount: tokenData }));
          } catch { }
          continue;
        }

        if (chunk.startsWith('__META__')) {
          try {
            const meta = JSON.parse(chunk.replace('__META__', ''));
            pageTokenCount = meta.tokenCount;
            // Update with confirmed (non-estimate) values
            updateTab(tabIndex, tab => ({ ...tab, tokenCount: pageTokenCount }));
            if (meta.groundingSources?.length) {
              pageGroundingSources = meta.groundingSources;
              updateTab(tabIndex, tab => ({ ...tab, groundingSources: meta.groundingSources }));
            }
            if (meta.searchEntryPointHtml) {
              pageSearchEntryPointHtml = meta.searchEntryPointHtml;
              updateTab(tabIndex, tab => ({ ...tab, searchEntryPointHtml: meta.searchEntryPointHtml }));
            }
          } catch { }
          continue;
        }
        fullHtml += chunk;

        const currentFullHtml = fullHtml;
        let extractedBreadcrumb: Breadcrumb | null = null;
        if (!titleExtracted && currentFullHtml.includes('</title>')) {
          extractedBreadcrumb = extractTitleFromHtml(currentFullHtml);
          if (extractedBreadcrumb) titleExtracted = true;
        }

        updateTab(tabIndex, tab => ({
          ...tab,
          generatedContent: currentFullHtml,
          loadingMessage: 'מזרים אתר מ-Gemini 3.1 Flash...',
          ...(extractedBreadcrumb ? { breadcrumb: extractedBreadcrumb } : {}),
        }));
      }

      if (controller.signal.aborted) return;

      const finalBreadcrumb = titleExtracted
        ? (extractTitleFromHtml(fullHtml) || fallbackBreadcrumb)
        : fallbackBreadcrumb;

      const newPage: Page = {
        html: fullHtml,
        breadcrumb: finalBreadcrumb,
        scrollPosition: 0,
        timestamp: Date.now(),
        tokenCount: pageTokenCount,
        prompt,
        contextHtml: currentHtml,
        isGrounded,
        groundingSources: pageGroundingSources,
        searchEntryPointHtml: pageSearchEntryPointHtml,
      };

      updateTab(tabIndex, tab => {
        if (pushHistory) {
          const newHistory = [...tab.history.slice(0, tab.currentIndex + 1), newPage];
          return {
            ...tab,
            history: newHistory,
            currentIndex: newHistory.length - 1,
            breadcrumb: finalBreadcrumb,
            tokenCount: pageTokenCount,
          };
        } else {
          const updated = [...tab.history];
          if (tab.currentIndex >= 0) {
            updated[tab.currentIndex] = newPage;
          }
          return {
            ...tab,
            history: updated,
            breadcrumb: finalBreadcrumb,
            tokenCount: pageTokenCount,
          };
        }
      });

    } catch (e: any) {
      if (e?.name === 'AbortError' || controller.signal.aborted) return;
      console.error('Generation failed', e);
      updateTab(tabIndex, tab => ({
        ...tab,
        breadcrumb: fallbackBreadcrumb,
        generatedContent: `<div class="p-10" dir="rtl"><h1>שגיאה</h1><p>הפקת הדף נכשלה</p></div>`,
      }));
    } finally {
      if (abortControllersRef.current.get(tabId) === controller) {
        updateTab(tabIndex, tab => ({
          ...tab,
          loading: false,
          loadingMessage: '',
        }));
        abortControllersRef.current.delete(tabId);
      }
    }
  }, [isGrounded, activeTabIndex, tabs, updateTab]);

  // -- Stop loading --
  const handleStop = useCallback(() => {
    const tabId = activeTab.id;
    const controller = abortControllersRef.current.get(tabId);
    if (controller) {
      controller.abort();
      abortControllersRef.current.delete(tabId);
    }
    updateTab(activeTabIndex, tab => ({
      ...tab,
      loading: false,
      loadingMessage: '',
    }));
  }, [activeTab, activeTabIndex, updateTab]);

  const handleShowExamples = useCallback(() => {
    // Abort any in-flight request
    const tabId = activeTab.id;
    const controller = abortControllersRef.current.get(tabId);
    if (controller) {
      controller.abort();
      abortControllersRef.current.delete(tabId);
    }

    updateTab(activeTabIndex, tab => ({
      ...tab,
      currentIndex: -1,
      loading: false,
      loadingMessage: '',
      generatedContent: '',
      breadcrumb: { sitename: '', page: '' },
      tokenCount: null,
      groundingSources: [],
      searchEntryPointHtml: '',
      showExamples: true,
    }));
  }, [activeTab, activeTabIndex, updateTab]);

  // ============================================================
  // ALL PAGE GENERATION TRIGGERS
  // ============================================================

  const handleCreate = useCallback((prompt: string) => {
    const fallback: Breadcrumb = { sitename: siteNameFromPrompt(prompt), page: 'דף הבית' };
    generate(prompt, null, fallback, true);
  }, [generate]);

  // Handle auto-generation of prompts from sharing links (e.g. ?prompt=...)
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initialPrompt = params.get('prompt') || params.get('p');
    if (initialPrompt) {
      // Clear URL params after reading so simple page updates/refreshes work normally
      window.history.replaceState({}, document.title, window.location.pathname);
      handleCreate(initialPrompt);
    }
  }, [handleCreate]);

  const handleLinkClick = useCallback((href: string, linkText: string, formState?: FormFieldState[]) => {
    const isExamplesLink = href.includes('example') || href.includes('examples') || href.includes('דוגמאות') || linkText.includes('דוגמאות') || linkText.toLowerCase().includes('example');
    if (isExamplesLink) {
      handleShowExamples();
      return;
    }

    setPendingAction({
      type: 'navigate',
      href,
      linkText,
      formState
    });
  }, [handleShowExamples]);

  const handleAction = useCallback((intent: string, payload?: string, formState?: FormFieldState[]) => {
    setPendingAction({
      type: 'action',
      intent,
      payload,
      formState
    });
  }, []);

  const handleConfirmAction = useCallback((instruction: string) => {
    if (!pendingAction) return;

    const trimmedInstruction = instruction.trim();
    const instructionSuffix = trimmedInstruction ? `\n\nACTION INSTRUCTION / USER INTENT: "${trimmedInstruction}"` : '';

    if (pendingAction.type === 'navigate') {
      const { href, linkText, formState } = pendingAction;
      const basePrompt = `User clicked "${linkText}" (href: ${href})`;
      const prompt = trimmedInstruction 
        ? `${basePrompt}.${instructionSuffix}`
        : basePrompt;

      const isExternal = /^https?:\/\//i.test(href || '') || /^[a-z0-9-]+\.[a-z]{2,}/i.test(href || '');

      if (isExternal) {
        const domain = (href || '').replace(/^https?:\/\//, '').split('/')[0];
        const sitename = domain.replace(/^www\./, '').split('.')[0];
        const capitalizedSitename = sitename.charAt(0).toUpperCase() + sitename.slice(1);
        const fallback: Breadcrumb = { sitename: capitalizedSitename, page: 'דף הבית' };
        generate(prompt, null, fallback, true, formState);
      } else {
        const currentSitename = activeTab.breadcrumb.sitename || 'Site';
        const page = parsePageFromHref(href || '');
        const fallback: Breadcrumb = { sitename: currentSitename, page };
        if (currentPage) {
          generate(prompt, currentPage.html, fallback, true, formState);
        } else {
          generate(prompt, null, fallback, true, formState);
        }
      }
    } else {
      const { intent, payload, formState } = pendingAction;
      if (currentPage) {
        const baseActionPrompt = payload ? `${intent}: ${payload}` : (intent || '');
        const actionPrompt = trimmedInstruction 
          ? `${baseActionPrompt}.${instructionSuffix}`
          : baseActionPrompt;
        generate(actionPrompt, currentPage.html, activeTab.breadcrumb, false, formState);
      }
    }

    setPendingAction(null);
    setActionInstruction('');
  }, [pendingAction, generate, currentPage, activeTab.breadcrumb]);

  const handleOmnibarNavigate = useCallback((type: 'create' | 'edit', prompt: string) => {
    if (type === 'create') {
      const fallback: Breadcrumb = { sitename: prompt, page: 'דף הבית' };
      generate(prompt, null, fallback, true);
    } else {
      if (!currentPage) return;
      const fallback: Breadcrumb = { sitename: activeTab.breadcrumb.sitename, page: prompt };
      generate(prompt, currentPage.html, fallback, false);
    }
  }, [generate, currentPage, activeTab.breadcrumb]);

  const handleBack = useCallback(() => {
    if (activeTab.currentIndex > 0) {
      updateTab(activeTabIndex, tab => {
        const newIndex = tab.currentIndex - 1;
        const page = tab.history[newIndex];
        return {
          ...tab,
          currentIndex: newIndex,
          navigationId: tab.navigationId + 1,
          generatedContent: page.html,
          breadcrumb: page.breadcrumb,
          tokenCount: page.tokenCount,
          groundingSources: page.groundingSources || [],
          searchEntryPointHtml: page.searchEntryPointHtml || '',
        };
      });
      // Update grounding to match the page
      const page = activeTab.history[activeTab.currentIndex - 1];
      if (page) setIsGrounded(page.isGrounded);
    }
  }, [activeTab, activeTabIndex, updateTab]);

  const handleForward = useCallback(() => {
    if (activeTab.currentIndex < activeTab.history.length - 1) {
      updateTab(activeTabIndex, tab => {
        const newIndex = tab.currentIndex + 1;
        const page = tab.history[newIndex];
        return {
          ...tab,
          currentIndex: newIndex,
          navigationId: tab.navigationId + 1,
          generatedContent: page.html,
          breadcrumb: page.breadcrumb,
          tokenCount: page.tokenCount,
          groundingSources: page.groundingSources || [],
          searchEntryPointHtml: page.searchEntryPointHtml || '',
        };
      });
      const page = activeTab.history[activeTab.currentIndex + 1];
      if (page) setIsGrounded(page.isGrounded);
    }
  }, [activeTab, activeTabIndex, updateTab]);

  const handleRefresh = useCallback(() => {
    if (currentPage) {
      generate(currentPage.prompt, currentPage.contextHtml, currentPage.breadcrumb, false);
    }
  }, [currentPage, generate]);

  const handleHome = useCallback(() => {
    // Abort any in-flight request
    const tabId = activeTab.id;
    const controller = abortControllersRef.current.get(tabId);
    if (controller) {
      controller.abort();
      abortControllersRef.current.delete(tabId);
    }

    updateTab(activeTabIndex, tab => ({
      ...tab,
      currentIndex: -1,
      loading: false,
      loadingMessage: '',
      generatedContent: '',
      breadcrumb: { sitename: '', page: '' },
      tokenCount: null,
      groundingSources: [],
      searchEntryPointHtml: '',
      showExamples: false,
    }));
  }, [activeTab, activeTabIndex, updateTab]);

  // ============================================================
  // TAB MANAGEMENT
  // ============================================================

  const handleNewTab = useCallback(() => {
    const newTab = createTab();
    setTabs(prev => [...prev, newTab]);
    setActiveTabIndex(tabs.length); // new tab is at the end
  }, [tabs.length]);

  const handleCloseTab = useCallback((index: number) => {
    // Abort any in-flight request for the closing tab
    const closingTab = tabs[index];
    const controller = abortControllersRef.current.get(closingTab.id);
    if (controller) {
      controller.abort();
      abortControllersRef.current.delete(closingTab.id);
    }

    if (tabs.length === 1) {
      // Last tab — replace with a fresh one
      const newTab = createTab();
      setTabs([newTab]);
      setActiveTabIndex(0);
    } else {
      setTabs(prev => prev.filter((_, i) => i !== index));
      if (activeTabIndex >= index && activeTabIndex > 0) {
        setActiveTabIndex(prev => prev - 1);
      }
    }
  }, [tabs, activeTabIndex]);

  const handleSwitchTab = useCallback((index: number) => {
    setActiveTabIndex(index);
  }, []);

  const isNewTab = activeTab.currentIndex === -1 && !activeTab.loading;
  const displayContent = activeTab.loading ? activeTab.generatedContent : (currentPage?.html || '');

  return (
    <OuterFrame
      tokenCount={activeTab.tokenCount}
      isLoading={activeTab.loading}
    >
      <BrowserShell
        tokenCount={activeTab.tokenCount}
        breadcrumb={activeTab.breadcrumb}
        isLoading={activeTab.loading}
        loadingMessage={activeTab.loadingMessage}
        onNavigate={handleOmnibarNavigate}
        onBack={handleBack}
        onForward={handleForward}
        onRefresh={handleRefresh}
        onStop={handleStop}
        onHome={handleHome}
        canGoBack={activeTab.currentIndex > 0}
        canGoForward={activeTab.currentIndex < activeTab.history.length - 1}
        groundingSources={activeTab.groundingSources}
        searchEntryPointHtml={activeTab.searchEntryPointHtml}
        tabs={tabs}
        activeTabIndex={activeTabIndex}
        onNewTab={handleNewTab}
        onCloseTab={handleCloseTab}
        onSwitchTab={handleSwitchTab}
        isGrounded={isGrounded}
        onToggleGrounding={() => setIsGrounded(prev => !prev)}
        onShowExamples={handleShowExamples}
      >
        {isNewTab ? (
          <NewTab 
            onCreatePage={handleCreate} 
            initialViewMode={activeTab.showExamples ? 'examples' : 'search'}
            onViewModeChange={(mode) => {
              updateTab(activeTabIndex, tab => ({ ...tab, showExamples: mode === 'examples' }));
            }}
          />
        ) : (
          <Sandbox
            htmlContent={displayContent}
            onNavigate={handleLinkClick}
            onAction={handleAction}
          />
        )}
      </BrowserShell>

      {/* Dynamic Action Steer Modal */}
      {pendingAction && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/75 backdrop-blur-sm p-4 animate-fade-in" dir="rtl">
          <div 
            className="w-full max-w-lg bg-[#1f2025] border border-[#2d2f34] rounded-2xl shadow-2xl p-6 text-right relative flex flex-col gap-5 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header info */}
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-cyan-400 text-2xl">
                  {pendingAction.type === 'navigate' ? 'touch_app' : 'bolt'}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <span className="text-[10px] font-bold text-cyan-400 tracking-wider uppercase block mb-0.5">סייען פעולות חכם</span>
                <h3 className="text-lg font-bold text-white mb-1">
                  {pendingAction.type === 'navigate' 
                    ? 'הנחיית ניווט ואינטראקציה' 
                    : 'הוראה לביצוע פעולה'
                  }
                </h3>
                <p className="text-xs text-[#9aa0a6] leading-relaxed">
                  שלבו הנחיה מותאמת אישית כדי לכוון את מודל ה-AI (למשל, "מחק את הטיוטה", "סווג כחשוב מאוד") בעקבות פעולה זו.
                </p>
              </div>
            </div>

            {/* Target information */}
            <div className="p-3 bg-black/45 rounded-xl border border-[#2d2f34] flex flex-col gap-1.5 text-xs">
              <span className="text-[#9aa0a6] font-medium">פעולה שזוהתה:</span>
              <div className="flex items-center gap-2 text-white">
                <span className="material-symbols-outlined text-sm text-cyan-500 font-bold">
                  {pendingAction.type === 'navigate' ? 'link' : 'terminal'}
                </span>
                <span className="font-mono bg-[#2a2b30] px-1.5 py-0.5 rounded text-[11px] truncate block text-left flex-1" dir="ltr">
                  {pendingAction.type === 'navigate'
                    ? `Click "${pendingAction.linkText}" ➔ ${pendingAction.href}`
                    : `Action "${pendingAction.intent}" ${pendingAction.payload ? `➔ ${pendingAction.payload}` : ''}`
                  }
                </span>
              </div>
              {pendingAction.formState && pendingAction.formState.length > 0 && (
                <div className="mt-2 pt-2 border-t border-[#2d2f34]/60">
                  <span className="text-[#9aa0a6] font-medium block mb-1">נתוני הטופס שיישלחו:</span>
                  <div className="max-h-24 overflow-y-auto space-y-1">
                    {pendingAction.formState.map((field, idx) => (
                      <div key={idx} className="flex items-center justify-between text-[11px] bg-white/5 opacity-80 p-1 rounded font-mono" dir="ltr">
                        <span className="text-emerald-400 truncate max-w-[150px]">{field.name}:</span>
                        <span className="text-slate-300 truncate max-w-[200px]">{field.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Steer instruction textarea input */}
            <div className="flex flex-col gap-2">
              <label htmlFor="action-steer-input" className="text-sm font-semibold text-white">
                הנחיה חופשית להמשך (אופציונלי):
              </label>
              <textarea
                id="action-steer-input"
                rows={3}
                autoFocus
                value={actionInstruction}
                onChange={(e) => setActionInstruction(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleConfirmAction(actionInstruction);
                  }
                }}
                className="w-full text-sm bg-[#16171b] border border-[#2d2f34] focus:border-cyan-500 focus:ring-1 focus:ring-cyan-500 rounded-xl p-3 text-white outline-none resize-none placeholder-[#5f6368] transition-all font-sans"
                placeholder={pendingAction.type === 'navigate'
                  ? 'למשל: "העבר את האימייל לארכיון בדף הבא", "מלא אוטומטית שמות של חברי צוות", "הצג את הגרסה החדשה ביותר"...'
                  : 'למשל: "מחק את הטיוטה מיד", "רענן את הנתונים תוך כדי מחיקה", "הצג הודעת אישור מיוחדת"...'
                }
              />
              <span className="text-[11px] text-[#5f6368] self-end">לחצו על Enter לשליחה מהירה</span>
            </div>

            {/* Trigger actions footer */}
            <div className="flex flex-col sm:flex-row gap-2.5 mt-2 justify-end">
              <button
                type="button"
                onClick={() => handleConfirmAction(actionInstruction)}
                className="px-4 py-2.5 text-sm font-bold bg-cyan-500 text-black hover:bg-cyan-400 rounded-xl shadow-lg hover:shadow-cyan-500/15 cursor-pointer flex items-center justify-center gap-1.5 transition-all text-center"
              >
                <span className="material-symbols-outlined text-[18px]">lightning_button</span>
                <span>שלב הנחיה וביצוע</span>
              </button>
              
              <button
                type="button"
                onClick={() => handleConfirmAction('')}
                className="px-4 py-2.5 text-sm font-semibold bg-[#2a2b30] hover:bg-[#32343a] text-white rounded-xl border border-[#3c4043] cursor-pointer flex items-center justify-center gap-1 transition-all"
              >
                <span>המשך כרגיל</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setPendingAction(null);
                  setActionInstruction('');
                }}
                className="px-3 py-2.5 text-sm font-semibold bg-transparent hover:bg-white/5 text-[#9aa0a6] hover:text-white rounded-xl cursor-pointer transition-all"
              >
                ביטול
              </button>
            </div>
          </div>
        </div>
      )}
    </OuterFrame>
  );
};

export default App;