/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Polyfill Promise.withResolvers for browsers/WebViews lacking native support (required by pdfjs-dist)
if (typeof (Promise as any).withResolvers === 'undefined') {
  (Promise as any).withResolvers = function <T>() {
    let resolve!: (value: T | PromiseLike<T>) => void;
    let reject!: (reason?: any) => void;
    const promise = new Promise<T>((res, rej) => {
      resolve = res;
      reject = rej;
    });
    return { promise, resolve, reject };
  };
}

import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as pdfjs from 'pdfjs-dist';
import { ChevronLeft, ChevronRight, Bookmark as BookmarkIcon } from 'lucide-react';
import { cn } from '../../lib/utils.ts';
import { useTheme } from '../../contexts/ThemeContext.tsx';
import { useScores } from '../../contexts/ScoreContext.tsx';
import { usePdfAnnotations } from './usePdfAnnotations.ts';
import { AnnotationToolbar } from './AnnotationToolbar.tsx';
import { PdfAnnotationLayer } from './PdfAnnotationLayer.tsx';
import { AnnotationSidebar } from './AnnotationSidebar.tsx';
import { Annotation, AnnotationState } from './annotationTypes.ts';

// Set worker source using safe URL resolution
try {
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).href;
} catch {
  pdfjs.GlobalWorkerOptions.workerSrc = `${import.meta.env.BASE_URL}pdfjs/build/pdf.worker.min.mjs`;
}

// The app may be in a folder of the site, and the PDF worker needs full addresses.
const pdfjsFolder = (name: string) => new URL(`${import.meta.env.BASE_URL}pdfjs/${name}/`, window.location.href).href;

interface PdfRendererProps {
  url: string;
  viewMode: 'scroll' | 'single' | 'double';
  scoreTitle?: string;
  scoreId?: string;
  zoom?: number;
  headerHeight?: number;
  scoreViewHeight?: number;
  onHeaderContentChange?: (content: React.ReactNode | null) => void;
  onSidebarStateChange?: (state: { isOpen: boolean; toggle: () => void } | null) => void;
}

export default function PdfRenderer({ 
  url, 
  viewMode, 
  scoreTitle = 'PDF Score', 
  scoreId = 'pdf-score',
  zoom = 1,
  headerHeight = 112,
  scoreViewHeight = 0,
  onHeaderContentChange,
  onSidebarStateChange
}: PdfRendererProps) {
  const [numPages, setNumPages] = useState<number>(0);
  const [pdfProxy, setPdfProxy] = useState<pdfjs.PDFDocumentProxy | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const { resolvedTheme } = useTheme();
  const { 
    setCurrentPage: setGlobalCurrentPage, 
    setTotalPages: setGlobalTotalPages,
    registerPageJumper,
    registerScrollHandler 
  } = useScores();

  const toggleSidebar = useCallback(() => {
    setIsSidebarOpen(open => !open);
  }, []);

  useEffect(() => {
    if (onSidebarStateChange) {
      onSidebarStateChange({
        isOpen: isSidebarOpen,
        toggle: toggleSidebar
      });
    }
    return () => {
      if (onSidebarStateChange) {
        onSidebarStateChange(null);
      }
    };
  }, [onSidebarStateChange, isSidebarOpen, toggleSidebar]);

  const {
    annotations,
    bookmarks,
    toolState,
    setToolState,
    addAnnotation,
    updateAnnotation,
    updateSelectedAnnotation,
    removeAnnotation,
    clearAllAnnotations,
    toggleBookmark,
    removeBookmark,
    updateBookmarkTitle,
    isPageBookmarked,
    undo,
    redo,
    canUndo,
    canRedo,
    saveToFile,
    loadFromFile,
  } = usePdfAnnotations(scoreTitle, scoreId);

  // Mount AnnotationToolbar into sticky score header panel
  useEffect(() => {
    if (onHeaderContentChange) {
      onHeaderContentChange(
        <AnnotationToolbar
          toolState={toolState}
          setToolState={setToolState}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={undo}
          onRedo={redo}
          onSaveToFile={saveToFile}
          onLoadFromFile={loadFromFile}
          onClearAll={clearAllAnnotations}
          onUpdateSelectedAnnotation={updateSelectedAnnotation}
          scoreTitle={scoreTitle}
          onToggleSidebar={() => setIsSidebarOpen(open => !open)}
          isSidebarOpen={isSidebarOpen}
        />
      );
    }
    return () => {
      if (onHeaderContentChange) {
        onHeaderContentChange(null);
      }
    };
  }, [
    onHeaderContentChange,
    toolState,
    setToolState,
    canUndo,
    canRedo,
    undo,
    redo,
    saveToFile,
    loadFromFile,
    clearAllAnnotations,
    updateSelectedAnnotation,
    scoreTitle,
    isSidebarOpen,
  ]);

  useEffect(() => {
    let loadingTask: any = null;
    let isMounted = true;

    const loadPdf = async () => {
      if (!url) return;
      try {
        loadingTask = pdfjs.getDocument({
          url,
          cMapUrl: pdfjsFolder('cmaps'),
          cMapPacked: true,
          standardFontDataUrl: pdfjsFolder('standard_fonts'),
          wasmUrl: pdfjsFolder('wasm'),
          iccUrl: pdfjsFolder('iccs'),
          isEvalSupported: true,
        } as any);
        const pdf = await loadingTask.promise;
        if (isMounted) {
          setPdfProxy(pdf);
          setNumPages(pdf.numPages);
        }
      } catch (error: any) {
        if (isMounted && error?.name !== 'WorkerDestroyedException' && !error?.message?.includes('Worker was destroyed')) {
          console.error('Error loading PDF with WASM options:', error);
          // Fallback to basic getDocument call if advanced options fail
          try {
            loadingTask = pdfjs.getDocument({ url });
            const pdf = await loadingTask.promise;
            if (isMounted) {
              setPdfProxy(pdf);
              setNumPages(pdf.numPages);
            }
          } catch (fallbackError: any) {
            if (isMounted && fallbackError?.name !== 'WorkerDestroyedException') {
              console.error('Fallback Error loading PDF:', fallbackError);
            }
          }
        }
      }
    };
    loadPdf();
    return () => {
      isMounted = false;
      if (loadingTask) {
        loadingTask.destroy();
      }
    };
  }, [url]);

  useEffect(() => {
    if (viewMode !== 'single' && viewMode !== 'double') return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (activeEl && (
        activeEl.tagName === 'INPUT' || 
        activeEl.tagName === 'TEXTAREA' || 
        (activeEl as HTMLElement).isContentEditable
      )) {
        return;
      }

      if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        setCurrentPage(p => Math.max(1, p - 1));
      } else if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        if (viewMode === 'single') {
          setCurrentPage(p => Math.min(numPages, p + 1));
        } else if (viewMode === 'double') {
          const maxSpreads = Math.ceil(numPages / 2);
          setCurrentPage(p => Math.min(maxSpreads, p + 1));
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [viewMode, numPages]);

  const handleNavigateToPage = useCallback((page: number) => {
    if (viewMode === 'scroll') {
      const pageEl = document.getElementById(`pdf-page-${page}`);
      if (pageEl) {
        pageEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      setCurrentPage(Math.max(1, Math.min(numPages || 1, page)));
    } else if (viewMode === 'single') {
      setCurrentPage(Math.max(1, Math.min(numPages || 1, page)));
    } else if (viewMode === 'double') {
      const maxSpreads = Math.ceil((numPages || 1) / 2);
      const spread = Math.ceil(page / 2);
      setCurrentPage(Math.max(1, Math.min(maxSpreads, spread)));
    }
  }, [viewMode, numPages]);

  // Synchronize with global ScoreContext
  useEffect(() => {
    setGlobalCurrentPage(currentPage);
  }, [currentPage, setGlobalCurrentPage]);

  useEffect(() => {
    if (numPages > 0) {
      setGlobalTotalPages(numPages);
    }
  }, [numPages, setGlobalTotalPages]);

  useEffect(() => {
    registerPageJumper(handleNavigateToPage);

    const scrollHandler = (dir: 'up' | 'down' | 'home' | 'end') => {
      if (viewMode === 'single' || viewMode === 'double') {
        if (dir === 'up') setCurrentPage(p => Math.max(1, p - 1));
        else if (dir === 'down') setCurrentPage(p => Math.min(numPages || 1, p + 1));
        else if (dir === 'home') setCurrentPage(1);
        else if (dir === 'end') setCurrentPage(numPages || 1);
      } else {
        const scrollContainer = containerRef.current?.closest('.overflow-y-auto') as HTMLElement || window;
        if (dir === 'home') {
          scrollContainer.scrollTo({ top: 0, behavior: 'smooth' });
        } else if (dir === 'end') {
          scrollContainer.scrollTo({ top: 999999, behavior: 'smooth' });
        } else if (dir === 'up') {
          scrollContainer.scrollBy({ top: -450, behavior: 'smooth' });
        } else if (dir === 'down') {
          scrollContainer.scrollBy({ top: 450, behavior: 'smooth' });
        }
      }
    };
    registerScrollHandler(scrollHandler);

    const handleJumpEvent = (e: any) => {
      if (e.detail?.page) {
        handleNavigateToPage(e.detail.page);
      }
    };
    window.addEventListener('score:jump-page', handleJumpEvent);

    return () => {
      registerPageJumper(null);
      registerScrollHandler(null);
      window.removeEventListener('score:jump-page', handleJumpEvent);
    };
  }, [handleNavigateToPage, registerPageJumper, registerScrollHandler, viewMode, numPages]);

  if (!pdfProxy) {
    return (
      <div className="flex items-center justify-center p-20 animate-pulse text-[10px] uppercase font-black tracking-widest">
        Loading Document...
      </div>
    );
  }

  return (
    <div className={cn("flex w-full min-h-full relative transition-colors", resolvedTheme === 'dark' ? "bg-[#0c0c0e] text-white" : "bg-slate-100/80 text-slate-900")}>
      {/* Main Content Area: Sticky Sidebar + PDF Pages */}
      <div className="flex-1 flex w-full relative min-h-0">
        {/* Sticky Collapsible Index & Annotations Sidebar */}
        {isSidebarOpen && (
          <div 
            className="sticky z-20 self-start shrink-0 transition-all overflow-hidden"
            style={{
              top: `${headerHeight}px`,
              height: scoreViewHeight > 0 
                ? `${Math.max(200, scoreViewHeight - headerHeight)}px` 
                : `calc(100vh - ${headerHeight}px - 110px)`
            }}
          >
            <AnnotationSidebar
              isOpen={isSidebarOpen}
              onToggle={() => setIsSidebarOpen(!isSidebarOpen)}
              bookmarks={bookmarks}
              annotations={annotations}
              selectedAnnotationId={toolState.selectedAnnotationId}
              onNavigateToPage={handleNavigateToPage}
              onSelectAnnotation={(page, id) => {
                setToolState(s => ({ ...s, selectedAnnotationId: id }));
              }}
              onUpdateAnnotationLabel={(page, id, label) => {
                updateAnnotation(page, id, { label });
              }}
              onRemoveAnnotation={removeAnnotation}
              onToggleBookmark={toggleBookmark}
              onRemoveBookmark={removeBookmark}
              onUpdateBookmarkTitle={updateBookmarkTitle}
              numPages={numPages}
            />
          </div>
        )}

        {/* Pages Container */}
        <div 
          style={{ 
            transform: zoom !== 1 ? `scale(${zoom})` : undefined, 
            transformOrigin: 'top center' 
          }} 
          className="flex-1 flex flex-col items-center py-6 px-2 sm:px-6 min-w-0 pb-16"
        >
          {viewMode === 'scroll' && (
            <div className="flex flex-col items-center gap-8 py-4" ref={containerRef}>
              {Array.from({ length: numPages }, (_, i) => (
                <PdfPage
                  key={`${url}-${i + 1}`}
                  pdf={pdfProxy}
                  pageNum={i + 1}
                  annotations={annotations[i + 1] || []}
                  toolState={toolState}
                  isBookmarked={isPageBookmarked(i + 1)}
                  onToggleBookmark={toggleBookmark}
                  onAddAnnotation={addAnnotation}
                  onUpdateAnnotation={updateAnnotation}
                  onRemoveAnnotation={removeAnnotation}
                  onSelectAnnotation={(id) => setToolState(s => ({ ...s, selectedAnnotationId: id }))}
                />
              ))}
            </div>
          )}

          {viewMode === 'single' && (
            <div className="h-full flex flex-col items-center justify-center relative p-4">
              <PdfPage
                pdf={pdfProxy}
                pageNum={currentPage}
                annotations={annotations[currentPage] || []}
                toolState={toolState}
                isBookmarked={isPageBookmarked(currentPage)}
                onToggleBookmark={toggleBookmark}
                onAddAnnotation={addAnnotation}
                onUpdateAnnotation={updateAnnotation}
                onRemoveAnnotation={removeAnnotation}
                onSelectAnnotation={(id) => setToolState(s => ({ ...s, selectedAnnotationId: id }))}
              />
              <div className="absolute bottom-4 flex items-center gap-6 bg-black/60 backdrop-blur-md px-6 py-3 rounded-full border border-white/10 text-white z-20 shadow-2xl">
                <button 
                  disabled={currentPage <= 1} 
                  onClick={() => setCurrentPage(p => p - 1)}
                  className="disabled:opacity-20 hover:scale-110 active:scale-95 transition-transform"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <span className="text-[10px] font-black uppercase tracking-widest">{currentPage} / {numPages}</span>
                <button 
                  disabled={currentPage >= numPages} 
                  onClick={() => setCurrentPage(p => p + 1)}
                  className="disabled:opacity-20 hover:scale-110 active:scale-95 transition-transform"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>
            </div>
          )}

          {viewMode === 'double' && (
            (() => {
              const p1 = (currentPage - 1) * 2 + 1;
              const p2 = (currentPage - 1) * 2 + 2;
              return (
                <div className="h-full flex flex-col items-center justify-center relative p-4">
                  <div className="flex gap-4 items-start justify-center max-w-full">
                    {p1 <= numPages && (
                      <div className="w-1/2 flex justify-end">
                        <PdfPage
                          pdf={pdfProxy}
                          pageNum={p1}
                          annotations={annotations[p1] || []}
                          toolState={toolState}
                          isBookmarked={isPageBookmarked(p1)}
                          onToggleBookmark={toggleBookmark}
                          onAddAnnotation={addAnnotation}
                          onUpdateAnnotation={updateAnnotation}
                          onRemoveAnnotation={removeAnnotation}
                          onSelectAnnotation={(id) => setToolState(s => ({ ...s, selectedAnnotationId: id }))}
                        />
                      </div>
                    )}
                    {p2 <= numPages && (
                      <div className="w-1/2 flex justify-start">
                        <PdfPage
                          pdf={pdfProxy}
                          pageNum={p2}
                          annotations={annotations[p2] || []}
                          toolState={toolState}
                          isBookmarked={isPageBookmarked(p2)}
                          onToggleBookmark={toggleBookmark}
                          onAddAnnotation={addAnnotation}
                          onUpdateAnnotation={updateAnnotation}
                          onRemoveAnnotation={removeAnnotation}
                          onSelectAnnotation={(id) => setToolState(s => ({ ...s, selectedAnnotationId: id }))}
                        />
                      </div>
                    )}
                  </div>
                  <div className="absolute bottom-4 flex items-center gap-6 bg-black/60 backdrop-blur-md px-6 py-3 rounded-full border border-white/10 text-white z-20 shadow-2xl">
                    <button 
                      disabled={currentPage <= 1} 
                      onClick={() => setCurrentPage(p => p - 1)}
                      className="disabled:opacity-20 hover:scale-110 active:scale-95 transition-transform"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <span className="text-[10px] font-black uppercase tracking-widest">Pages {p1}-{Math.min(p2, numPages)} / {numPages}</span>
                    <button 
                      disabled={p2 >= numPages} 
                      onClick={() => setCurrentPage(p => p + 1)}
                      className="disabled:opacity-20 hover:scale-110 active:scale-95 transition-transform"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              );
            })()
          )}
        </div>
      </div>
    </div>
  );
}

interface PdfPageProps {
  key?: string;
  pdf: pdfjs.PDFDocumentProxy;
  pageNum: number;
  annotations: Annotation[];
  toolState: AnnotationState;
  isBookmarked?: boolean;
  onToggleBookmark?: (page: number) => void;
  onAddAnnotation: (page: number, annotation: Annotation) => void;
  onUpdateAnnotation: (page: number, id: string, updates: Partial<Annotation>) => void;
  onRemoveAnnotation: (page: number, id: string) => void;
  onSelectAnnotation: (id: string | null) => void;
}

function PdfPage({
  pdf,
  pageNum,
  annotations,
  toolState,
  isBookmarked = false,
  onToggleBookmark,
  onAddAnnotation,
  onUpdateAnnotation,
  onRemoveAnnotation,
  onSelectAnnotation,
}: PdfPageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<any>(null);
  const [loading, setLoading] = useState(true);
  const [isVisible, setIsVisible] = useState(pageNum === 1);
  const [dims, setDims] = useState<{ width: number; height: number }>({ width: 800, height: 1130 });

  // IntersectionObserver to lazy render pages as they scroll into view
  useEffect(() => {
    if (isVisible) return;

    const el = containerRef.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      {
        rootMargin: '800px 0px',
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;

    let active = true;

    const renderPage = async () => {
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore
          }
          renderTaskRef.current = null;
        }

        const page = await pdf.getPage(pageNum);
        if (!active) return;
        
        // Calculate base display scale so oversized PDFs (e.g. > 850pt) fit nicely in standard window view (~850px wide) at 100% zoom
        const unscaledViewport = page.getViewport({ scale: 1.0 });
        let baseScale = 1.35;
        if (unscaledViewport.width > 0) {
          if (unscaledViewport.width > 850) {
            baseScale = 850 / unscaledViewport.width;
          } else if (unscaledViewport.width < 500) {
            baseScale = 750 / unscaledViewport.width;
          }
        }

        const displayViewport = page.getViewport({ scale: baseScale });

        // Render canvas at high-DPI (at least 2.0x scale relative to display size) for ultra crisp rendering
        const dpr = typeof window !== 'undefined' ? (window.devicePixelRatio || 2) : 2;
        const canvasDprScale = Math.max(dpr, 2.0);
        const renderViewport = page.getViewport({ scale: baseScale * canvasDprScale });

        const canvas = canvasRef.current;
        if (!canvas || !active) return;

        const context = canvas.getContext('2d', { alpha: false });
        if (!context || !active) return;

        canvas.height = Math.floor(renderViewport.height);
        canvas.width = Math.floor(renderViewport.width);
        canvas.style.width = '100%';
        canvas.style.height = 'auto';

        setDims({ 
          width: Math.floor(displayViewport.width), 
          height: Math.floor(displayViewport.height) 
        });

        const renderContext: any = {
          canvasContext: context,
          viewport: renderViewport,
        };

        const renderTask = page.render(renderContext);
        renderTaskRef.current = renderTask;
        
        try {
          await renderTask.promise;
          if (active) {
            setLoading(false);
            renderTaskRef.current = null;
          }
        } catch (error: any) {
          if (error?.name !== 'RenderingCancelledException' && !error?.message?.includes('Worker was destroyed')) {
            console.error('Error rendering page:', error);
          }
        }
      } catch (error: any) {
        if (active && !error?.message?.includes('Worker was destroyed')) {
          console.error('Error fetching page:', error);
        }
      }
    };

    renderPage();
    
    return () => {
      active = false;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
        renderTaskRef.current = null;
      }
    };
  }, [pdf, pageNum, isVisible]);

  return (
    <div 
      ref={containerRef}
      id={`pdf-page-${pageNum}`}
      style={{
        width: dims.width ? `${dims.width}px` : '800px',
        maxWidth: '100%',
        aspectRatio: loading ? `${dims.width} / ${dims.height}` : undefined,
      }}
      className="relative rounded-2xl shadow-2xl overflow-hidden bg-white border border-white/10 group transition-all duration-300 min-h-[300px]"
    >
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white/5 backdrop-blur-sm animate-pulse z-10">
           <div className="w-8 h-8 rounded-full border-2 border-orange-500/20 border-t-orange-500 animate-spin" />
        </div>
      )}
      <canvas ref={canvasRef} className="max-w-full h-auto block" />
      <PdfAnnotationLayer
        pageNum={pageNum}
        pageWidth={dims.width}
        pageHeight={dims.height}
        annotations={annotations}
        toolState={toolState}
        onAddAnnotation={onAddAnnotation}
        onUpdateAnnotation={onUpdateAnnotation}
        onRemoveAnnotation={onRemoveAnnotation}
        onSelectAnnotation={onSelectAnnotation}
      />

      {/* Page Bookmark Toggle Icon - Rendered after annotation layer with z-30 to ensure clickability */}
      {onToggleBookmark && (
        <button
          type="button"
          onPointerDown={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onToggleBookmark(pageNum);
          }}
          className={cn(
            "absolute top-3 right-3 z-30 pointer-events-auto p-2 sm:p-2.5 rounded-xl transition-all shadow-xl backdrop-blur-md flex items-center gap-1.5 text-xs font-bold border cursor-pointer select-none",
            isBookmarked
              ? "bg-amber-500 text-white border-amber-400/50 shadow-amber-500/30 scale-105 opacity-100"
              : "bg-black/60 hover:bg-black/90 text-white/90 hover:text-white border-white/20 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus:opacity-100"
          )}
          title={isBookmarked ? "Remove Page Bookmark" : "Bookmark this Page"}
        >
          <BookmarkIcon className={cn("w-4 h-4", isBookmarked && "fill-white text-white")} />
          <span className="text-[10px] uppercase font-black tracking-wider hidden sm:inline">
            {isBookmarked ? "Bookmarked" : "Bookmark"}
          </span>
        </button>
      )}
    </div>
  );
}

