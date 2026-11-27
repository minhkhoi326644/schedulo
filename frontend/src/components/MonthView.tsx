import { useEffect, useState } from 'react';
import { Clock, MapPin, Plus } from 'lucide-react';
import { DAYS_ORDER, ScheduleItem } from '../types';
import {
  formatDateISO,
  formatDateVN,
  getDayLabel,
  getMonthGridDates,
  isSameDay,
  itemOccursOnDate,
} from '../lib/date';
import { useIsMobile } from '../hooks/useMediaQuery';
import { CategoryIcon } from './UserAvatar';

interface MonthViewProps {
  anchorDate: Date;
  items: ScheduleItem[];
  onSelectDate: (date: Date) => void;
  onSelectItem: (item: ScheduleItem) => void;
}

export function MonthView({
  anchorDate,
  items,
  onSelectDate,
  onSelectItem,
}: MonthViewProps) {
  const isMobile = useIsMobile();
  const today = new Date();
  const anchorYear = anchorDate.getFullYear();
  const anchorMonth = anchorDate.getMonth();

  const [selectedMobileDate, setSelectedMobileDate] = useState<Date>(
    () => anchorDate,
  );

  // A1: Always sync selectedMobileDate when displayed month/year changes
  useEffect(() => {
    const now = new Date();
    if (now.getFullYear() === anchorYear && now.getMonth() === anchorMonth) {
      setSelectedMobileDate(
        new Date(now.getFullYear(), now.getMonth(), now.getDate()),
      );
      return;
    }

    setSelectedMobileDate((prev) => {
      if (
        prev.getFullYear() === anchorYear &&
        prev.getMonth() === anchorMonth
      ) {
        return prev;
      }
      const lastDayOfMonth = new Date(anchorYear, anchorMonth + 1, 0).getDate();
      const clampedDay = Math.min(prev.getDate(), lastDayOfMonth);
      return new Date(anchorYear, anchorMonth, clampedDay);
    });
  }, [anchorYear, anchorMonth]);

  const gridDates = getMonthGridDates(anchorYear, anchorMonth);

  const selectedDayItems = items
    .filter((item) => itemOccursOnDate(item, selectedMobileDate))
    .sort((a, b) => a.startMinutes - b.startMinutes);

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
        {/* Weekday Header (unified md: 768px breakpoint) */}
        <div className="grid grid-cols-7 border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white">
          {DAYS_ORDER.map((d) => (
            <div
              key={d.dayOfWeek}
              className="py-2 md:py-2.5 text-center text-[11px] md:text-xs font-bold text-slate-500"
            >
              <span className="md:hidden">{d.short}</span>
              <span className="hidden md:inline">{d.full}</span>
            </div>
          ))}
        </div>

        {/* 6x7 Calendar Cells */}
        <div className="grid grid-cols-7">
          {gridDates.map((date) => {
            const iso = formatDateISO(date);
            const inMonth = date.getMonth() === anchorMonth;
            const isToday = isSameDay(date, today);
            const isMobileSelected = isSameDay(date, selectedMobileDate);
            const dayItems = items
              .filter((item) => itemOccursOnDate(item, date))
              .sort((a, b) => a.startMinutes - b.startMinutes);

            return (
              <div
                key={iso}
                onClick={() => {
                  if (isMobile) {
                    setSelectedMobileDate(date);
                  } else {
                    onSelectDate(date);
                  }
                }}
                title={`Thêm sự kiện ngày ${formatDateVN(date)}`}
                className={`min-h-[56px] md:min-h-[118px] p-1.5 md:p-2 border-b border-r border-slate-100 transition cursor-pointer group active:bg-indigo-50/70 ${
                  inMonth
                    ? isToday
                      ? 'bg-indigo-50/35 md:hover:bg-indigo-50/60'
                      : 'bg-white md:hover:bg-slate-50/80'
                    : 'bg-slate-50/60 text-slate-400'
                } ${
                  isMobileSelected
                    ? 'ring-2 ring-inset ring-indigo-500/80 bg-indigo-50/50 md:ring-0 md:bg-white'
                    : ''
                }`}
              >
                <div className="flex items-center justify-center md:justify-between mb-1 md:mb-1.5">
                  <span
                    className={`w-7 h-7 md:w-auto md:h-auto md:px-2 md:py-0.5 rounded-full text-xs font-bold flex items-center justify-center ${
                      isToday
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : isMobileSelected
                          ? 'bg-indigo-100 text-indigo-700 md:bg-transparent md:text-slate-700'
                          : inMonth
                            ? 'text-slate-700'
                            : 'text-slate-400'
                    }`}
                  >
                    {String(date.getDate()).padStart(2, '0')}
                  </span>
                  <span className="hidden md:inline-flex opacity-0 group-hover:opacity-100 text-indigo-500 bg-indigo-50 p-0.5 rounded-md transition">
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                </div>

                {/* Mobile (< 768px): Clean colored event dots */}
                <div className="flex md:hidden items-center justify-center gap-1 min-h-[8px]">
                  {dayItems.slice(0, 4).map((item) => (
                    <span
                      key={`${item.id}-${iso}-dot`}
                      style={{ backgroundColor: item.color }}
                      className="w-1.5 h-1.5 rounded-full"
                    />
                  ))}
                </div>

                {/* Desktop (>= 768px): Full event pills */}
                <div className="hidden md:block space-y-1">
                  {dayItems.slice(0, 3).map((item) => (
                    <button
                      key={`${item.id}-${iso}`}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectItem(item);
                      }}
                      style={{
                        backgroundColor: `${item.color}16`,
                        borderLeftColor: item.color,
                        color: item.color,
                      }}
                      className="w-full text-left px-1.5 py-0.5 rounded-lg border-l-2 text-[11px] font-medium truncate hover:brightness-95 transition cursor-pointer flex items-center gap-1"
                    >
                      <CategoryIcon
                        category={item.category}
                        className="w-2.5 h-2.5 shrink-0"
                      />
                      <span className="font-bold shrink-0">
                        {item.isAllDay ? 'Cả ngày' : item.startTime}
                      </span>
                      <span className="truncate">{item.title}</span>
                    </button>
                  ))}
                  {dayItems.length > 3 && (
                    <div className="text-[10px] font-semibold text-indigo-600 pl-1">
                      +{dayItems.length - 3} lịch khác
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile Selected-Day Agenda Sheet below Month Grid (< 768px) */}
      <div className="md:hidden bg-white rounded-2xl border border-slate-200/90 shadow-sm p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="text-sm font-bold text-slate-900">
              {getDayLabel(selectedMobileDate.getDay())},{' '}
              {formatDateVN(selectedMobileDate)}
            </p>
            <p className="text-xs text-slate-500">
              {selectedDayItems.length === 0
                ? 'Không có sự kiện nào'
                : `${selectedDayItems.length} lịch trong ngày`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectDate(selectedMobileDate)}
            className="min-h-[44px] inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-indigo-50 active:bg-indigo-100 active:scale-95 text-indigo-700 text-xs font-bold transition cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm
          </button>
        </div>

        {selectedDayItems.length > 0 && (
          <div className="space-y-2">
            {selectedDayItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item)}
                className="w-full min-h-[56px] text-left p-3 rounded-xl border border-slate-100 active:scale-[0.98] active:bg-slate-100 transition flex items-center gap-3 bg-slate-50/60 cursor-pointer"
              >
                <div
                  style={{
                    backgroundColor: `${item.color}18`,
                    color: item.color,
                  }}
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                >
                  <CategoryIcon category={item.category} className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {item.title}
                  </p>
                  <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                    <Clock className="w-3 h-3 shrink-0" />
                    {item.isAllDay
                      ? 'Cả ngày'
                      : `${item.startTime} – ${item.endTime}`}
                  </p>
                  {item.location && (
                    <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                      <MapPin className="w-3 h-3 shrink-0" />
                      <span className="truncate">{item.location}</span>
                    </p>
                  )}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
