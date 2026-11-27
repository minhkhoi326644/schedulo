import React, { useCallback, useEffect, useRef, useState } from 'react';

let openSheetCount = 0;
let savedScrollY = 0;

function lockBodyScroll() {
  if (openSheetCount === 0) {
    savedScrollY = window.scrollY;
    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehaviorY = 'none';
  }
  openSheetCount += 1;
}

function unlockBodyScroll() {
  openSheetCount = Math.max(0, openSheetCount - 1);
  if (openSheetCount === 0) {
    document.body.style.overflow = '';
    document.body.style.overscrollBehaviorY = '';
    window.scrollTo(0, savedScrollY);
  }
}

interface BottomSheetProps {
  open: boolean;
  onRequestClose: () => void;
  maxWidthClass?: string;
  zIndexClass?: string;
  children: React.ReactNode;
}

export function BottomSheet({
  open,
  onRequestClose,
  maxWidthClass = 'md:max-w-lg',
  zIndexClass = 'z-50',
  children,
}: BottomSheetProps) {
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);

  const sheetRef = useRef<HTMLDivElement>(null);
  const touchStartRef = useRef<{ y: number; time: number } | null>(null);
  const historyPushedRef = useRef(false);
  const closedByPopstateRef = useRef(false);
  const onRequestCloseRef = useRef(onRequestClose);
  onRequestCloseRef.current = onRequestClose;

  // Body scroll lock
  useEffect(() => {
    if (!open) return;
    lockBodyScroll();
    return () => {
      unlockBodyScroll();
    };
  }, [open]);

  // Escape key handler
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onRequestCloseRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // VisualViewport height tracking (so virtual keyboard on mobile never hides sticky footer)
  useEffect(() => {
    if (!open || typeof window === 'undefined' || !window.visualViewport) return;
    const vv = window.visualViewport;
    const update = () => setViewportHeight(vv.height);
    update();
    vv.addEventListener('resize', update);
    return () => {
      vv.removeEventListener('resize', update);
      setViewportHeight(null);
    };
  }, [open]);

  // OS / Browser Back button closes sheet instead of leaving the app
  useEffect(() => {
    if (!open || typeof window === 'undefined') return;
    const sheetId = `sheet-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    closedByPopstateRef.current = false;
    window.history.pushState({ temporaSheet: sheetId }, '');
    historyPushedRef.current = true;

    const onPopState = () => {
      closedByPopstateRef.current = true;
      historyPushedRef.current = false;
      onRequestCloseRef.current();
    };

    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
      if (historyPushedRef.current && !closedByPopstateRef.current) {
        historyPushedRef.current = false;
        window.history.back();
      }
    };
  }, [open]);

  // Reset drag state when open changes
  useEffect(() => {
    if (!open) {
      setDragY(0);
      setIsDragging(false);
      touchStartRef.current = null;
    }
  }, [open]);

  const canStartDrag = useCallback((target: EventTarget | null): boolean => {
    if (!sheetRef.current) return true;
    // Allow drag if scrollable container inside sheet is at scrollTop === 0
    let el = target as HTMLElement | null;
    while (el && el !== sheetRef.current) {
      if (el.scrollHeight > el.clientHeight && el.scrollTop > 0) {
        return false;
      }
      el = el.parentElement;
    }
    return true;
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!canStartDrag(e.target)) return;
    const t = e.touches[0];
    touchStartRef.current = { y: t.clientY, time: Date.now() };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!touchStartRef.current) return;
    const dy = e.touches[0].clientY - touchStartRef.current.y;
    if (dy > 0) {
      setIsDragging(true);
      setDragY(dy);
    } else if (isDragging) {
      setDragY(0);
    }
  };

  const handleTouchEnd = () => {
    if (!touchStartRef.current) return;
    const elapsed = Math.max(1, Date.now() - touchStartRef.current.time);
    const velocity = dragY / elapsed; // px per ms
    touchStartRef.current = null;

    if (dragY > 100 || (dragY > 36 && velocity > 0.55)) {
      setDragY(0);
      setIsDragging(false);
      onRequestClose();
    } else {
      setDragY(0);
      setIsDragging(false);
    }
  };

  if (!open) return null;

  const maxHStyle =
    viewportHeight !== null
      ? { maxHeight: `${Math.floor(viewportHeight * 0.92)}px` }
      : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onRequestClose();
        }
      }}
      className={`fixed inset-0 ${zIndexClass} flex items-end md:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 md:p-4`}
    >
      <div
        ref={sheetRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          ...maxHStyle,
          transform: dragY > 0 ? `translateY(${dragY}px)` : undefined,
          transition: isDragging ? 'none' : 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className={`bg-white w-full ${maxWidthClass} rounded-t-3xl md:rounded-2xl shadow-2xl border-t md:border border-slate-200 overflow-hidden max-h-[92dvh] flex flex-col overscroll-contain animate-sheet-up`}
      >
        {/* Mobile Drag Handle */}
        <div className="md:hidden flex justify-center pt-2.5 pb-1.5 bg-slate-50/70 shrink-0 cursor-grab active:cursor-grabbing">
          <div className="w-10 h-1.5 rounded-full bg-slate-300" />
        </div>
        {children}
      </div>
    </div>
  );
}
