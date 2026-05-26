import React, { useRef, useCallback, useState, useEffect } from 'react';
import { AddressBar } from './AddressBar';
import { Breadcrumb, GroundingSource, Tab, TokenCount } from '../types';

const TokenProgressBar: React.FC<{ isLoading: boolean; tokenCount: TokenCount | null }> = ({ isLoading, tokenCount }) => {
  const [progress, setProgress] = useState(0);
  const [visible, setVisible] = useState(false);
  const [opacity, setOpacity] = useState(0);

  useEffect(() => {
    if (isLoading) {
      setVisible(true);
      setOpacity(1);
      
      const outputCount = tokenCount?.output ?? 0;
      if (outputCount === 0) {
        // Initial input analysis/prompt parsing stage
        setProgress(15);
      } else {
        // Asymptotic progression based on output length
        const targetPercent = 15 + 80 * (1 - Math.exp(-outputCount / 1800));
        setProgress(Math.round(targetPercent));
      }
    } else {
      if (visible) {
        setProgress(100);
        const fadeOutTimer = setTimeout(() => {
          setOpacity(0);
        }, 500);

        const resetTimer = setTimeout(() => {
          setVisible(false);
          setProgress(0);
        }, 900);

        return () => {
          clearTimeout(fadeOutTimer);
          clearTimeout(resetTimer);
        };
      }
    }
  }, [isLoading, tokenCount, visible]);

  if (!visible && progress === 0) return null;

  return (
    <div 
      className="absolute top-0 left-0 right-0 h-[3px] z-[999] pointer-events-none select-none"
      style={{ 
        opacity, 
        transition: 'opacity 350ms ease-in-out',
      }}
      dir="ltr"
    >
      <div 
        className="h-full bg-gradient-to-r from-[#22d3ee] via-[#34d399] to-[#3b82f6] shadow-[0_1px_6px_rgba(34,211,238,0.5)]"
        style={{ 
          width: `${progress}%`,
          transition: isLoading ? 'width 400ms cubic-bezier(0.1, 0.8, 0.25, 1)' : 'width 500ms ease-out'
        }}
      />
    </div>
  );
};

interface BrowserShellProps {
  children: React.ReactNode;
  tokenCount: TokenCount | null;
  breadcrumb: Breadcrumb;
  isLoading: boolean;
  loadingMessage: string;
  onNavigate: (type: 'create' | 'edit', prompt: string) => void;
  onBack: () => void;
  onForward: () => void;
  onRefresh: () => void;
  onStop: () => void;
  onHome: () => void;
  canGoBack: boolean;
  canGoForward: boolean;
  groundingSources: GroundingSource[];
  searchEntryPointHtml: string;
  tabs: Tab[];
  activeTabIndex: number;
  onNewTab: () => void;
  onCloseTab: (index: number) => void;
  onSwitchTab: (index: number) => void;
  isGrounded: boolean;
  onToggleGrounding: () => void;
  onShowExamples?: () => void;
}

export const BrowserShell: React.FC<BrowserShellProps> = ({
  children,
  tokenCount,
  breadcrumb,
  isLoading,
  loadingMessage,
  onNavigate,
  onBack,
  onForward,
  onRefresh,
  onStop,
  onHome,
  canGoBack,
  canGoForward,
  groundingSources,
  searchEntryPointHtml,
  tabs,
  activeTabIndex,
  onNewTab,
  onCloseTab,
  onSwitchTab,
  isGrounded,
  onToggleGrounding,
  onShowExamples,
}) => {
  const shellRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleChange = () => setIsFullscreen(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', handleChange);
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, []);

  const handleFullscreen = useCallback(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen();
    } else {
      shellRef.current?.requestFullscreen?.();
    }
  }, []);

  const getTabTitle = (tab: Tab, index: number) => {
    if (tab.loading) return 'יוצר...';
    const bc = tab.breadcrumb;
    return bc.page || bc.sitename || 'כרטיסייה חדשה';
  };

  return (
    <div className="browser-shell" ref={shellRef} dir="rtl">
      {/* Tab Bar */}
      <div className="tab-bar" style={{ flexDirection: 'row' }}>
        <div className="tab-list" role="tablist" style={{ flexDirection: 'row' }}>
          {tabs.map((tab, index) => (
            <div
              key={tab.id}
              className={`tab ${index === activeTabIndex ? 'active-tab' : ''}`}
              onClick={() => onSwitchTab(index)}
              role="tab"
              tabIndex={0}
              aria-selected={index === activeTabIndex}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSwitchTab(index);
                }
              }}
              style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}
            >
              {tab.loading && <div className="tab-spinner" aria-hidden="true" />}
              <span className="tab-title" style={{ textAlign: 'right' }}>
                {getTabTitle(tab, index)}
              </span>
              <button
                className="tab-close"
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(index);
                }}
                title="סגור כרטיסייה"
                aria-label="סגור כרטיסייה"
              >
                ×
              </button>
            </div>
          ))}
          <button className="tab-new" onClick={onNewTab} title="כרטיסייה חדשה" aria-label="כרטיסייה חדשה">
            <span>+</span>
          </button>
        </div>
        {/* Fullscreen button — right side of tab bar */}
        <button className="tab-bar-btn" onClick={handleFullscreen} title={isFullscreen ? 'צא ממסך מלא' : 'מסך מלא'} aria-label={isFullscreen ? 'צא ממסך מלא' : 'כנס למסך מלא'}>
          <span className="material-symbols-outlined">{isFullscreen ? 'close_fullscreen' : 'fullscreen'}</span>
        </button>
      </div>

      {/* Address Bar */}
      <AddressBar
        breadcrumb={breadcrumb}
        isLoading={isLoading}
        loadingMessage={loadingMessage}
        onNavigate={onNavigate}
        onBack={onBack}
        onForward={onForward}
        onRefresh={onRefresh}
        onStop={onStop}
        onHome={onHome}
        canGoBack={canGoBack}
        canGoForward={canGoForward}
        isGrounded={isGrounded}
        onToggleGrounding={onToggleGrounding}
        onShowExamples={onShowExamples}
      />

      {/* Viewport */}
      <div className="browser-viewport">
        <TokenProgressBar isLoading={isLoading} tokenCount={tokenCount} />
        {children}
      </div>

      {/* Grounding Attribution Row */}
      {(groundingSources.length > 0 || searchEntryPointHtml) && (
        <div className="grounding-row" style={{ flexDirection: 'row' }}>
          {/* Source Chips */}
          {groundingSources.length > 0 && (
            <div className="sources-container">
              <div className="sources-row" style={{ flexDirection: 'row' }}>
                {groundingSources.map((source, i) => (
                  <a
                    key={i}
                    className="source-chip"
                    href={source.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={source.title}
                    style={{ display: 'flex', flexDirection: 'row', alignItems: 'center' }}
                  >
                    <img
                      className="source-favicon"
                      src={`https://www.google.com/s2/favicons?sz=16&domain=${source.title}`}
                      alt=""
                    />
                    {source.title}
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Google Search Suggestions Widget */}
          {searchEntryPointHtml && (
            <iframe
              srcDoc={`<script>document.addEventListener('click',function(e){var a=e.target.closest('a');if(a&&a.href){e.preventDefault();window.open(a.href,'_blank');}});</script>${searchEntryPointHtml}`}
              className="search-widget-iframe"
              sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"
              title="הצעות חיפוש"
            />
          )}
        </div>
      )}
    </div>
  );
};