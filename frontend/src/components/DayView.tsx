import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Bell, MapPin, Plus, Repeat } from 'lucide-react';
import { DAYS_ORDER, ScheduleItem } from '../types';
import {
  formatDateISO,
  formatDateVN,
  getDayLabel,
  getWeekDates,
  isSameDay,
  itemOccursOnDate,
  layoutDayEvents,
  minutesToTime,
} from '../lib/date';
import { CategoryIcon } from './UserAvatar';

const HOUR_HEIGHT = 56;
const HOURS = Array.from({ length: 24 }, (_, i) => i);

interface DayViewProps {
  selectedDate: Date;
  onChangeDate: (date: Date) => void;
  items: ScheduleItem[];
  onSelectSlot: (date: Date, startTime: string, endTime: string) => void;
  onSelectItem: (item: ScheduleItem) => void;
}

export function DayView({
  selectedDate,
  onChangeDate,
  items,
  onSelectSlot,
  onSelectItem,
}: DayViewProps) {
  const [now, setNow] = useState(() => new Date());
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 6.5 * HOUR_HEIGHT;
    }
  }, []);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);

  const weekDates = getWeekDates(selectedDate);
  const isToday = isSameDay(selectedDate, now);
  const dayAllItems = items.filter((i) => itemOccursOnDate(i, selectedDate));
  const allDayItems = dayAllItems.filter((i) => i.isAllDay);
  const dayItems = dayAllItems.filter((i) => !i.isAllDay);
  const laidOut = layoutDayEvents(dayItems);

  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowTop = (nowMinutes / 60) * HOUR_HEIGHT;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
      {/* Quick 7-day strip (ideal for tapping on mobile) */}
      <div className="grid grid-cols-7 gap-1 p-2.5 border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white">
        {weekDates.map((d, idx) => {
          const active = isSameDay(d, selectedDate);
          const todayMatch = isSameDay(d, now);
          const hasEvents = items.some((i) => itemOccursOnDate(i, d));
          return (
            <button
              key={formatDateISO(d)}
              type="button"
              onClick={() => onChangeDate(d)}
              className={`flex flex-col items-center py-2 rounded-xl transition cursor-pointer ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : todayMatch
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <span
                className={`text-[10px] font-semibold ${
                  active ? 'text-indigo-100' : 'text-slate-400'
                }`}
              >
                {DAYS_ORDER[idx].short}
              </span>
              <span className="text-sm font-bold mt-0.5">
                {String(d.getDate()).padStart(2, '0')}
              </span>
              <span
                className={`w-1.5 h-1.5 rounded-full mt-1 ${
                  hasEvents
                    ? active
                      ? 'bg-white'
                      : 'bg-indigo-500'
                    : 'bg-transparent'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Selected Day Header */}
      <div className="px-4 py-2.5 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
        <div>
          <p className="text-sm font-bold text-slate-900">
            {getDayLabel(selectedDate.getDay())}, {formatDateVN(selectedDate)}
          </p>
          <p className="text-xs text-slate-500">
            {dayAllItems.length === 0
              ? 'Chưa có lịch nào trong ngày này'
              : `${dayAllItems.length} lịch đã lên kế hoạch`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectSlot(selectedDate, '08:00', '10:00')}
          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Thêm
        </button>
      </div>

      {/* All-Day Banner for Mobile Day View */}
      {allDayItems.length > 0 && (
        <div className="px-3 py-2 border-b border-slate-200 bg-slate-50/70 flex flex-wrap gap-1.5">
          {allDayItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectItem(item)}
              style={{ backgroundColor: item.color }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold text-white shadow-2xs cursor-pointer"
            >
              <CategoryIcon category={item.category} className="w-3 h-3" />
              <span>{item.title}</span>
              <span className="text-[10px] opacity-85">· Cả ngày</span>
            </button>
          ))}
        </div>
      )}

      {/* 00:00 - 23:59 Single-Day Timeline */}
      <div
        ref={scrollRef}
        className="overflow-y-auto max-h-[calc(100vh-290px)]"
      >
        <div
          className="grid grid-cols-[58px_1fr] relative"
          style={{ height: `${HOURS.length * HOUR_HEIGHT}px` }}
        >
          {/* Hours Column */}
          <div className="bg-slate-50/60 border-r border-slate-200/70">
            {HOURS.map((h) => (
              <div
                key={h}
                style={{ height: `${HOUR_HEIGHT}px` }}
                className="border-b border-slate-100 pr-2 pt-1 text-right text-[11px] font-semibold text-slate-400 select-none relative"
              >
                {String(h).padStart(2, '0')}:00
                {h === 23 && (
                  <span className="absolute right-2 bottom-0.5 text-[10px] text-slate-300">
                    23:59
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* Events Column */}
          <div className="relative">
            {HOURS.map((h) => {
              const isNight = h < 6 || h >= 22;
              return (
                <div
                  key={h}
                  style={{ height: `${HOUR_HEIGHT}px` }}
                  onClick={() => {
                    const start = minutesToTime(h * 60);
                    const end = minutesToTime(
                      Math.min((h + 2) * 60, 23 * 60 + 59),
                    );
                    onSelectSlot(selectedDate, start, end);
                  }}
                  className={`border-b border-slate-100 cursor-pointer transition-colors ${
                    isNight
                      ? 'bg-slate-50/50 hover:bg-indigo-50/40'
                      : 'hover:bg-slate-50/90'
                  }`}
                />
              );
            })}

            {isToday && (
              <div
                style={{ top: `${nowTop}px` }}
                className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 -ml-1.5 shadow-xs" />
                <div className="flex-1 h-[2px] bg-rose-500/85" />
              </div>
            )}

            {laidOut.map(({ item, col, totalCols, hasOverlap }) => {
              const clampedStart = Math.max(item.startMinutes, 0);
              const clampedEnd = Math.min(item.endMinutes, 24 * 60);
              if (clampedEnd <= clampedStart) return null;

              const top = (clampedStart / 60) * HOUR_HEIGHT;
              const height = Math.max(
                ((clampedEnd - clampedStart) / 60) * HOUR_HEIGHT - 4,
                34,
              );
              const widthPct = 100 / totalCols;
              const leftPct = col * widthPct;

              return (
                <div
                  key={item.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectItem(item);
                  }}
                  style={{
                    top: `${top + 2}px`,
                    height: `${height}px`,
                    left: `calc(${leftPct}% + 6px)`,
                    width: `calc(${widthPct}% - 12px)`,
                    backgroundColor: `${item.color}16`,
                    borderLeftColor: item.color,
                  }}
                  className="absolute z-10 rounded-xl border-l-4 px-3 py-1.5 overflow-hidden cursor-pointer shadow-xs active:scale-[0.99] transition"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span style={{ color: item.color }} className="shrink-0">
                        <CategoryIcon
                          category={item.category}
                          className="w-3.5 h-3.5"
                        />
                      </span>
                      <p
                        className="text-xs font-bold truncate"
                        style={{ color: item.color }}
                      >
                        {item.title}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {hasOverlap && (
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                      )}
                      {item.reminderMinutes != null && (
                        <Bell className="w-3 h-3 text-indigo-400" />
                      )}
                      {item.isRecurring && (
                        <Repeat className="w-3 h-3 text-slate-400" />
                      )}
                    </div>
                  </div>
                  <p className="text-[11px] font-semibold text-slate-600 mt-0.5">
                    {item.startTime} – {item.endTime}
                    {item.location ? ` · ${item.location}` : ''}
                  </p>
                  {height >= 64 && item.instructor && (
                    <p className="text-[11px] text-slate-500 truncate mt-0.5 flex items-center gap-1">
                      <MapPin className="w-3 h-3 shrink-0" />
                      {item.instructor}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
