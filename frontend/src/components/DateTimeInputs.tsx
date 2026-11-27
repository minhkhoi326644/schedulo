import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, Clock, X } from 'lucide-react';
import {
  formatDateISO,
  formatDateVN,
  getMonthGridDates,
  isSameDay,
  parseDateVNToISO,
} from '../lib/date';
import { DAYS_ORDER } from '../types';
import { useIsMobile } from '../hooks/useMediaQuery';
import { BottomSheet } from './BottomSheet';

interface DateInputVNProps {
  value: string; // YYYY-MM-DD or ''
  onChange: (isoDate: string) => void;
  placeholder?: string;
  required?: boolean;
  compact?: boolean;
}

export function DateInputVN({
  value,
  onChange,
  placeholder = 'dd/mm/yyyy',
  required = false,
  compact = false,
}: DateInputVNProps) {
  const isMobile = useIsMobile();
  const [text, setText] = useState(() => formatDateVN(value));
  const [open, setOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState<{
    top: number;
    left: number;
  } | null>(null);

  const [viewMonth, setViewMonth] = useState(() => {
    if (value) {
      const [y, m] = value.split('-').map(Number);
      if (y && m) return new Date(y, m - 1, 1);
    }
    return new Date();
  });

  const triggerRef = useRef<HTMLDivElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setText(formatDateVN(value));
    if (value) {
      const [y, m] = value.split('-').map(Number);
      if (y && m) setViewMonth(new Date(y, m - 1, 1));
    }
  }, [value]);

  // Desktop Portal positioning: flip upward if near bottom of viewport
  useEffect(() => {
    if (!open || isMobile || !triggerRef.current) return;

    const updatePosition = () => {
      if (!triggerRef.current) return;
      const rect = triggerRef.current.getBoundingClientRect();
      const popupHeight = 290;
      const popupWidth = 264;
      const spaceBelow = window.innerHeight - rect.bottom;
      const top =
        spaceBelow < popupHeight && rect.top > popupHeight
          ? rect.top - popupHeight - 6
          : rect.bottom + 6;
      const left = Math.min(
        Math.max(8, rect.left),
        window.innerWidth - popupWidth - 8,
      );
      setPopoverStyle({ top, left });
    };

    updatePosition();
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        triggerRef.current &&
        !triggerRef.current.contains(target) &&
        popoverRef.current &&
        !popoverRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [open, isMobile]);

  const handleTextChange = (raw: string) => {
    setText(raw);
    if (!raw.trim()) {
      onChange('');
      return;
    }
    const iso = parseDateVNToISO(raw);
    if (iso) {
      onChange(iso);
    }
  };

  const handleBlur = () => {
    if (!text.trim()) {
      onChange('');
      return;
    }
    const iso = parseDateVNToISO(text);
    if (iso) {
      onChange(iso);
      setText(formatDateVN(iso));
    } else {
      setText(formatDateVN(value));
    }
  };

  const gridDates = getMonthGridDates(
    viewMonth.getFullYear(),
    viewMonth.getMonth(),
  );
  const selectedDate = value
    ? (() => {
        const [y, m, d] = value.split('-').map(Number);
        return new Date(y, m - 1, d);
      })()
    : null;
  const today = new Date();

  const renderCalendarGrid = (largeTouch: boolean) => (
    <>
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() =>
            setViewMonth(
              new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1),
            )
          }
          aria-label="Tháng trước"
          className={`${
            largeTouch ? 'min-w-[44px] min-h-[44px]' : 'p-1.5'
          } rounded-xl flex items-center justify-center hover:bg-slate-100 active:bg-slate-200 text-slate-600 cursor-pointer`}
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <span className="text-sm font-bold text-slate-800">
          Tháng {String(viewMonth.getMonth() + 1).padStart(2, '0')}/
          {viewMonth.getFullYear()}
        </span>
        <button
          type="button"
          onClick={() =>
            setViewMonth(
              new Date(viewMonth.getFullYear(), viewMonth.getMonth() + 1, 1),
            )
          }
          aria-label="Tháng sau"
          className={`${
            largeTouch ? 'min-w-[44px] min-h-[44px]' : 'p-1.5'
          } rounded-xl flex items-center justify-center hover:bg-slate-100 active:bg-slate-200 text-slate-600 cursor-pointer`}
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {DAYS_ORDER.map((d) => (
          <div
            key={d.dayOfWeek}
            className="text-center text-[11px] font-semibold text-slate-400 py-1"
          >
            {d.short}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {gridDates.map((d) => {
          const inMonth = d.getMonth() === viewMonth.getMonth();
          const isSelected = selectedDate && isSameDay(d, selectedDate);
          const isToday = isSameDay(d, today);
          return (
            <button
              key={formatDateISO(d)}
              type="button"
              onClick={() => {
                onChange(formatDateISO(d));
                setOpen(false);
              }}
              className={`${
                largeTouch ? 'min-h-[44px] text-sm' : 'h-8 text-xs'
              } rounded-xl font-medium transition active:scale-95 cursor-pointer ${
                isSelected
                  ? 'bg-indigo-600 text-white font-bold shadow-xs'
                  : isToday
                    ? 'bg-indigo-50 text-indigo-700 font-bold'
                    : inMonth
                      ? 'text-slate-700 hover:bg-slate-100 active:bg-slate-200'
                      : 'text-slate-300 hover:bg-slate-50'
              }`}
            >
              {d.getDate()}
            </button>
          );
        })}
      </div>
    </>
  );

  return (
    <div ref={triggerRef} className="relative">
      <div className="relative flex items-center">
        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          required={required}
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          onBlur={handleBlur}
          placeholder={placeholder}
          className={`w-full pr-11 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition ${
            compact
              ? 'px-3 py-2 text-base md:text-xs'
              : 'px-3.5 py-2.5 md:py-2 text-base md:text-sm'
          }`}
        />
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Mở lịch chọn ngày"
          className="absolute right-0.5 min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-indigo-600 active:bg-indigo-50 transition cursor-pointer"
          title="Chọn ngày"
        >
          <Calendar className={compact ? 'w-4 h-4 md:w-3.5 md:h-3.5' : 'w-4 h-4'} />
        </button>
      </div>

      {/* B2 Mobile: Nested Full-Width BottomSheet Picker (never clipped at 360x640) */}
      {isMobile ? (
        <BottomSheet
          open={open}
          onRequestClose={() => setOpen(false)}
          zIndexClass="z-[60]"
        >
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100 bg-slate-50/70">
            <h3 className="text-sm font-bold text-slate-900">Chọn ngày</h3>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Đóng chọn ngày"
              className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-400 active:bg-slate-200 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="p-4 pb-safe">{renderCalendarGrid(true)}</div>
        </BottomSheet>
      ) : (
        open &&
        popoverStyle &&
        createPortal(
          <div
            ref={popoverRef}
            style={{ top: popoverStyle.top, left: popoverStyle.left }}
            className="fixed z-[70] w-66 bg-white rounded-2xl shadow-2xl border border-slate-200 p-3"
          >
            {renderCalendarGrid(false)}
          </div>,
          document.body,
        )
      )}
    </div>
  );
}

interface TimeInput24Props {
  value: string; // HH:mm (00:00 - 23:59)
  onChange: (time: string) => void;
}

const HOURS_24 = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, '0'),
);
const MINUTES_60 = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, '0'),
);

export function TimeInput24({ value, onChange }: TimeInput24Props) {
  const [hh, mm] = (value || '00:00').split(':');
  const hour = HOURS_24.includes(hh) ? hh : '00';
  const minute = MINUTES_60.includes(mm) ? mm : '00';

  return (
    <div className="flex items-center gap-1.5 px-2.5 py-2 md:py-1.5 rounded-xl border border-slate-300 bg-white focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500 transition min-h-[44px] md:min-h-0">
      <Clock className="w-4 h-4 text-slate-400 shrink-0" />
      <select
        aria-label="Giờ (00-23)"
        value={hour}
        onChange={(e) => onChange(`${e.target.value}:${minute}`)}
        className="flex-1 bg-transparent text-base md:text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer text-center"
      >
        {HOURS_24.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
      <span className="text-slate-400 font-bold text-sm">:</span>
      <select
        aria-label="Phút (00-59)"
        value={minute}
        onChange={(e) => onChange(`${hour}:${e.target.value}`)}
        className="flex-1 bg-transparent text-base md:text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer text-center"
      >
        {MINUTES_60.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
    </div>
  );
}
