import { useEffect, useRef, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import {
  formatDateISO,
  formatDateVN,
  getMonthGridDates,
  isSameDay,
  parseDateVNToISO,
} from '../lib/date';
import { DAYS_ORDER } from '../types';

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
  const [text, setText] = useState(() => formatDateVN(value));
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => {
    if (value) {
      const [y, m] = value.split('-').map(Number);
      if (y && m) return new Date(y, m - 1, 1);
    }
    return new Date();
  });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setText(formatDateVN(value));
    if (value) {
      const [y, m] = value.split('-').map(Number);
      if (y && m) setViewMonth(new Date(y, m - 1, 1));
    }
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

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

  return (
    <div ref={containerRef} className="relative">
      <div className="relative flex items-center">
        <input
          type="text"
          inputMode="numeric"
          required={required}
          value={text}
          onChange={(e) => handleTextChange(e.target.value)}
          onBlur={handleBlur}
          placeholder={placeholder}
          className={`w-full pr-9 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition ${
            compact ? 'px-3 py-1.5 text-xs' : 'px-3.5 py-2 text-sm'
          }`}
        />
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          className="absolute right-2 p-1 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
          title="Chọn ngày"
        >
          <Calendar className={compact ? 'w-3.5 h-3.5' : 'w-4 h-4'} />
        </button>
      </div>

      {open && (
        <div className="absolute left-0 mt-1.5 z-50 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 p-3">
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={() =>
                setViewMonth(
                  new Date(viewMonth.getFullYear(), viewMonth.getMonth() - 1, 1),
                )
              }
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-bold text-slate-800">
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
              className="p-1 rounded-lg hover:bg-slate-100 text-slate-600 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-7 gap-0.5 mb-1">
            {DAYS_ORDER.map((d) => (
              <div
                key={d.dayOfWeek}
                className="text-center text-[10px] font-semibold text-slate-400 py-1"
              >
                {d.short}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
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
                  className={`h-7 rounded-lg text-xs font-medium transition cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-600 text-white font-bold'
                      : isToday
                        ? 'bg-indigo-50 text-indigo-700 font-bold'
                        : inMonth
                          ? 'text-slate-700 hover:bg-slate-100'
                          : 'text-slate-300 hover:bg-slate-50'
                  }`}
                >
                  {d.getDate()}
                </button>
              );
            })}
          </div>
        </div>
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
    <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-slate-300 bg-white focus-within:ring-2 focus-within:ring-indigo-500 focus-within:border-indigo-500 transition">
      <Clock className="w-4 h-4 text-slate-400 shrink-0" />
      <select
        aria-label="Giờ (00-23)"
        value={hour}
        onChange={(e) => onChange(`${e.target.value}:${minute}`)}
        className="flex-1 bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer text-center"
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
        className="flex-1 bg-transparent text-sm font-semibold text-slate-800 focus:outline-none cursor-pointer text-center"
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
