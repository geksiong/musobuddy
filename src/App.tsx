/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { WifiOff, RefreshCw } from 'lucide-react';
import { METRONOME_PRESETS } from 'musogrooves';
import { cn } from './lib/utils.ts';
import { useAudio } from './contexts/AudioContext.tsx';
import { useAccompaniment } from './contexts/AccompanimentContext.tsx';
import { useTheme } from './contexts/ThemeContext.tsx';
import { useScores } from './contexts/ScoreContext.tsx';
import { useController } from './contexts/ControllerContext.tsx';
import { ScoreFormat } from './components/Score/types.ts';
import { useMetronome } from './hooks/useMetronome.ts';
import { usePWA } from './hooks/usePWA.ts';

// Components
import TopNavigationBar, { ViewType } from './components/Navigation/TopNavigationBar.tsx';
import PracticeToolsDock from './components/Navigation/PracticeToolsDock.tsx';
import ScoreView from './components/Score/ScoreView.tsx';
import AboutModal from './components/AboutModal.tsx';
import LoadUrlModal from './components/Score/LoadUrlModal.tsx';
import ScoreErrorBoundary from './components/Score/ScoreErrorBoundary.tsx';
import { AccompanimentView, DroneView, MetronomeView, TranscribeMelodyModal, TunerView, preloadParts } from './components/lazyParts.ts';
import { registerServiceWorker } from './lib/serviceWorker.ts';
import { MountOnce, whenIdle } from './lib/lazyPart.tsx';
import { ControllerMappingModal } from './components/Score/ControllerMappingModal.tsx';

/** Makes sure that the metronome always has a beat pattern, whether or not its tab has been opened. */
function DefaultBeatPattern() {
  const { activePattern, setActivePattern } = useMetronome();
  useEffect(() => {
    if (!activePattern && METRONOME_PRESETS.length > 0) {
      setActivePattern(JSON.parse(JSON.stringify(METRONOME_PRESETS[0])));
    }
  }, [activePattern, setActivePattern]);
  return null;
}

/** A tab that loads when it is first opened, or once the page has settled. Then it stays, so that it keeps its state. */
function LazyView({ isOpen, isPreloaded, children }: { isOpen: boolean; isPreloaded: boolean; children: React.ReactNode }) {
  return (
    <MountOnce when={isOpen || isPreloaded}>
      <ScoreErrorBoundary fallbackTitle="Could not open this tab" onReset={() => window.location.reload()}>
        <React.Suspense fallback={<div className="flex-1 flex items-center justify-center p-20 animate-pulse text-xs font-semibold">Loading…</div>}>
          {children}
        </React.Suspense>
      </ScoreErrorBoundary>
    </MountOnce>
  );
}

export default function App() {
  const [currentView, setCurrentView] = useState<ViewType>('score');
  const { resolvedTheme } = useTheme();
  const { loadFiles, loadFromUrl, createScore, isDistractionFree, setIsDistractionFree, toggleDistractionFree } = useScores();
  const { isOffline, hasUpdate, updateApp } = usePWA();
  const { setIsControllerModalOpen, activeToast } = useController();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isLoadUrlOpen, setIsLoadUrlOpen] = useState(false);
  const [isTranscribeModalOpen, setIsTranscribeModalOpen] = useState(false);

  const [isPreloaded, setIsPreloaded] = useState(false);
  useEffect(() => whenIdle(() => {
    preloadParts().then(() => {
      setIsPreloaded(true);
      registerServiceWorker();
    });
  }), []);

  // Check URL query params for view or direct score loading
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const viewParam = params.get('view');
    if (viewParam && ['metronome', 'tuner', 'drone', 'score', 'accompaniment'].includes(viewParam)) {
      setCurrentView(viewParam as ViewType);
    }

    const scoreUrlParam = params.get('url') || params.get('scoreUrl') || params.get('score');
    if (scoreUrlParam) {
      loadFromUrl(scoreUrlParam).then(res => {
        if (res.success) {
          setCurrentView('score');
        }
      });
    }
  }, [loadFromUrl]);

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDistractionFree) {
        setIsDistractionFree(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDistractionFree, setIsDistractionFree]);

  const handleHeaderFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await loadFiles(e.target.files);
      setCurrentView('score');
      e.target.value = '';
    }
  };

  return (
    <div className={cn(
      "print-unclip flex h-screen overflow-hidden font-sans flex-col transition-colors duration-200 select-none",
      resolvedTheme === 'dark' ? "bg-[#121316] text-neutral-200" : "bg-[#F8F9FA] text-neutral-800"
    )}>
      <DefaultBeatPattern />

      {/* Hidden File Input for Global Score Uploads */}
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        multiple 
        accept=".abc,.erhu,.musojianpu,.jianpu,.txt,.pro,.chordpro,.chopro,.crd,.cho,.pdf,.xml,.musicxml,.mxl,.gp,.gp3,.gp4,.gp5,.gpx,.ptb,image/*,audio/*"
        onChange={handleHeaderFileChange}
      />

      {/* Top Navigation Bar (Zen 3-Zone Contract) */}
      {!isDistractionFree && (
        <TopNavigationBar
          currentView={currentView}
          onSelectView={(v) => setCurrentView(v)}
          onOpenTranscribeModal={() => setIsTranscribeModalOpen(true)}
          onOpenLoadUrlModal={() => setIsLoadUrlOpen(true)}
          onCreateScore={(format) => {
            createScore(format);
            setCurrentView('score');
          }}
          onTriggerFileUpload={() => fileInputRef.current?.click()}
          onOpenAboutModal={() => setIsAboutOpen(true)}
          onOpenControllerModal={() => setIsControllerModalOpen(true)}
          isDistractionFree={isDistractionFree}
          toggleDistractionFree={toggleDistractionFree}
        />
      )}

      {/* Offline Status Bar (Discreet) */}
      {isOffline && !isDistractionFree && (
        <div className="no-print bg-amber-500/10 border-b border-amber-500/20 text-amber-500 px-4 py-1 text-xs font-medium flex items-center justify-center gap-2 shrink-0">
          <WifiOff className="w-3.5 h-3.5" />
          <span>Offline Mode • Scores, Practice Tools & Tuner remain operational</span>
        </div>
      )}

      {/* Main Content Workspace */}
      <main className={cn(
        "print-unclip flex-1 relative flex flex-col min-h-0 overflow-hidden",
        isDistractionFree && "fixed inset-0 z-50 bg-inherit"
      )}>
        <div className={cn("print-unclip flex-1 flex flex-col min-h-0 overflow-y-auto custom-scrollbar", currentView !== 'score' && "hidden")}>
          <ScoreErrorBoundary fallbackTitle="Could not open this tab" onReset={() => window.location.reload()}>
            <ScoreView />
          </ScoreErrorBoundary>
        </div>
        <div className={cn("flex-1 flex flex-col min-h-0 overflow-y-auto custom-scrollbar", currentView !== 'accompaniment' && "hidden")}>
          <LazyView isOpen={currentView === 'accompaniment'} isPreloaded={isPreloaded}>
            <AccompanimentView />
          </LazyView>
        </div>
        <div className={cn("flex-1 flex flex-col min-h-0 overflow-y-auto custom-scrollbar", currentView !== 'metronome' && "hidden")}>
          <LazyView isOpen={currentView === 'metronome'} isPreloaded={isPreloaded}>
            <MetronomeView />
          </LazyView>
        </div>
        <div className={cn("flex-1 flex flex-col min-h-0 overflow-y-auto custom-scrollbar", currentView !== 'tuner' && "hidden")}>
          <LazyView isOpen={currentView === 'tuner'} isPreloaded={isPreloaded}>
            <TunerView />
          </LazyView>
        </div>
        <div className={cn("flex-1 flex flex-col min-h-0 overflow-y-auto custom-scrollbar", currentView !== 'drone' && "hidden")}>
          <LazyView isOpen={currentView === 'drone'} isPreloaded={isPreloaded}>
            <DroneView />
          </LazyView>
        </div>
      </main>

      {/* Practice Tools Compact Bottom Dock */}
      {!isDistractionFree && (
        <div className="no-print shrink-0">
          <PracticeToolsDock 
            currentView={currentView}
            onNavigate={(view) => setCurrentView(view)}
            fileInputRef={fileInputRef}
          />
        </div>
      )}

      {/* Controller & Hardware Mapping Modal */}
      <ControllerMappingModal />

      {/* About Modal */}
      <AboutModal isOpen={isAboutOpen} onClose={() => setIsAboutOpen(false)} />

      {/* Load Score from URL Modal */}
      <LoadUrlModal 
        isOpen={isLoadUrlOpen} 
        onClose={() => setIsLoadUrlOpen(false)} 
        onSuccess={() => setCurrentView('score')}
      />

      {/* Melody Transcriber Modal */}
      <MountOnce when={isTranscribeModalOpen}>
        <ScoreErrorBoundary onReset={() => window.location.reload()}>
          <React.Suspense fallback={null}>
            <TranscribeMelodyModal
              isOpen={isTranscribeModalOpen}
              onClose={() => setIsTranscribeModalOpen(false)}
            />
          </React.Suspense>
        </ScoreErrorBoundary>
      </MountOnce>

      {/* Live Controller / MIDI HUD Toast */}
      <AnimatePresence>
        {activeToast && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            transition={{ duration: 0.15 }}
            className="fixed bottom-16 left-1/2 -translate-x-1/2 z-50 pointer-events-none flex items-center gap-2 px-3.5 py-1.5 rounded-full shadow-xl backdrop-blur-xl border border-white/10 bg-[#16181D]/90 text-white text-xs font-medium"
          >
            <div className="w-1.5 h-1.5 rounded-full bg-[#E05A2B] animate-pulse" />
            <span className="font-semibold text-neutral-200">{activeToast.title}</span>
            {activeToast.subtitle && (
              <span className="text-neutral-400 font-normal">· {activeToast.subtitle}</span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Service Worker Update Toast Notification */}
      <AnimatePresence>
        {hasUpdate && (
          <motion.div
            initial={{ opacity: 0, y: 40, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.95 }}
            className="fixed bottom-16 right-4 z-50 p-3.5 rounded-xl border bg-[#16181D]/95 border-white/10 text-white shadow-2xl backdrop-blur-xl flex items-center gap-3 max-w-sm"
          >
            <div className="p-2 rounded-lg bg-[#E05A2B]/20 text-[#E05A2B] shrink-0">
              <RefreshCw className="w-4 h-4 animate-spin" />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-xs font-semibold text-neutral-200">Update Available</h4>
              <p className="text-[11px] text-neutral-400">A new version of MusoBuddy is ready.</p>
            </div>
            <button
              onClick={updateApp}
              className="px-3 py-1.5 rounded-lg bg-[#E05A2B] hover:bg-[#c8491c] text-white font-semibold text-xs transition-colors shrink-0 cursor-pointer"
            >
              Update
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
