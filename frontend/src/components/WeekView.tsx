import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, MapPin, Repeat } from 'lucide-react';
import { DAYS_ORDER, ScheduleItem } from '../types';
import {
  formatDateISO,
  formatDateVN,
  isSameDay,
  itemOccursOnDate,
  layoutDayEvents,
  minutesToTime,
} from '../lib/date';
import { CategoryIcon } from './UserAvatar';

const START_HOUR = 0;
const END_HOUR = 24; // 00:00 -> 23:59
const HOUR_HEIGHT = 54; // px per hour
const HOURS = Array.from(
  { length: END_HOUR - START_HOUR },
  (_, i) => START_HOUR + i,
);

interface WeekViewProps {
  weekDates: Date[];
  items: ScheduleItem[];
  onSelectSlot: (date: Date, startTime: string, endTime: string) => void;
  onSelectItem: (item: ScheduleItem) => void;
  onDropItem: (
    item: ScheduleItem,
    targetDate: Date,
    newStartMinutes: number,
  ) => void;
}

export function WeekView({
  weekDates,
  items,
  onSelectSlot,
  onSelectItem,
  onDropItem,
}: WeekViewProps) {
  const [now, setNow] = useState(() => new Date());
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Scroll to 06:30 on first mount so daytime hours are immediately in view (while 00:00-23:59 is scrollable)
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 6.5 * HOUR_HEIGHT;
    }
  }, []);

  // Update live current time line every minute
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(interval);
  }, []);

  const totalHeight = HOURS.length * HOUR_HEIGHT;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const nowTop = (nowMinutes / 60) * HOUR_HEIGHT;

  const handleDragStart = (e: React.DragEvent, item: ScheduleItem) => {
    setDraggingId(item.id);
    e.dataTransfer.setData('text/plain', item.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDropOnCell = (
    e: React.DragEvent,
    targetDate: Date,
    hour: number,
  ) => {
    e.preventDefault();
    setDragOverKey(null);
    const id = e.dataTransfer.getData('text/plain');
    setDraggingId(null);
    const item = items.find((i) => i.id === id);
    if (!item) return;

    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const offsetY = e.clientY - rect.top;
    const minuteOffset = offsetY >= HOUR_HEIGHT / 2 ? 30 : 0;
    const newStartMinutes = hour * 60 + minuteOffset;
    onDropItem(item, targetDate, newStartMinutes);
  };

  const hasAnyAllDay = weekDates.some((d) =>
    items.some((item) => item.isAllDay && itemOccursOnDate(item, d)),
  );

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-col">
      {/* Header Row: Days of Week */}
      <div className="grid grid-cols-[64px_repeat(7,minmax(115px,1fr))] border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white overflow-x-auto">
        <div className="p-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider flex flex-col items-center justify-center">
          <span>24h</span>
          <span className="text-[9px] font-medium text-slate-300">00-23:59</span>
        </div>
        {weekDates.map((d, idx) => {
          const isToday = isSameDay(d, now);
          const dayMeta = DAYS_ORDER[idx];
          return (
            <div
              key={formatDateISO(d)}
              className={`py-2.5 px-2 text-center border-l border-slate-200/70 ${
                isToday ? 'bg-indigo-50/70' : ''
              }`}
            >
              <div
                className={`text-xs font-semibold ${
                  isToday ? 'text-indigo-600' : 'text-slate-500'
                }`}
              >
                {dayMeta.full}
              </div>
              <div
                className={`mt-1 inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                  isToday
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-700 bg-slate-100/80'
                }`}
              >
                {formatDateVN(d)}
              </div>
            </div>
          );
        })}
      </div>

      {/* All-Day Events Strip */}
      {hasAnyAllDay && (
        <div className="grid grid-cols-[64px_repeat(7,minmax(115px,1fr))] border-b border-slate-200 bg-slate-50/50 overflow-x-auto">
          <div className="px-1.5 py-2 text-[10px] font-bold text-slate-400 uppercase flex items-center justify-center text-center">
            Cả ngày
          </div>
          {weekDates.map((date) => {
            const iso = formatDateISO(date);
            const allDayItems = items.filter(
              (item) => item.isAllDay && itemOccursOnDate(item, date),
            );
            return (
              <div
                key={`allday-${iso}`}
                className="p-1.5 border-l border-slate-200/70 space-y-1 min-h-[34px]"
              >
                {allDayItems.map((item) => (
                  <button
                    key={`${item.id}-${iso}`}
                    type="button"
                    onClick={() => onSelectItem(item)}
                    style={{
                      backgroundColor: item.color,
                    }}
                    className="w-full text-left px-2 py-1 rounded-lg text-[11px] font-bold text-white truncate shadow-2xs hover:brightness-95 transition cursor-pointer flex items-center gap-1"
                    title={item.title}
                  >
                    <CategoryIcon
                      category={item.category}
                      className="w-3 h-3 shrink-0"
                    />
                    <span className="truncate">{item.title}</span>
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      )}

      {/* Scrollable 00:00 - 23:59 Time Grid */}
      <div
        ref={scrollRef}
        className="overflow-auto max-h-[calc(100vh-230px)]"
      >
        <div
          className="grid grid-cols-[64px_repeat(7,minmax(115px,1fr))] relative"
          style={{ height: `${totalHeight}px` }}
        >
          {/* Time Axis */}
          <div className="relative bg-slate-50/60">
            {HOURS.map((h) => (
              <div
                key={h}
                style={{ height: `${HOUR_HEIGHT}px` }}
                className="border-b border-slate-100 pr-2.5 pt-1 text-right text-[11px] font-semibold text-slate-400 select-none relative"
              >
                {String(h).padStart(2, '0')}:00
                {h === 23 && (
                  <span className="absolute right-2.5 bottom-0.5 text-[10px] font-semibold text-slate-300">
                    23:59
                  </span>
                )}
              </div>
            ))}
          </div>

          {/* 7 Day Columns */}
          {weekDates.map((date) => {
            const iso = formatDateISO(date);
            const isToday = isSameDay(date, now);
            const dayItems = items.filter(
              (item) => !item.isAllDay && itemOccursOnDate(item, date),
            );
            const laidOut = layoutDayEvents(dayItems);

            return (
              <div
                key={iso}
                className={`relative border-l border-slate-200/70 ${
                  isToday ? 'bg-indigo-50/20' : ''
                }`}
              >
                {/* Background Hour Cells */}
                {HOURS.map((h) => {
                  const cellKey = `${iso}-${h}`;
                  const isDragOver = dragOverKey === cellKey;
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
                        onSelectSlot(date, start, end);
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragOverKey !== cellKey) setDragOverKey(cellKey);
                      }}
                      onDragLeave={() => {
                        if (dragOverKey === cellKey) setDragOverKey(null);
                      }}
                      onDrop={(e) => handleDropOnCell(e, date, h)}
                      className={`border-b border-slate-100 transition-colors cursor-pointer ${
                        isDragOver
                          ? 'bg-indigo-100/80'
                          : isNight
                            ? 'bg-slate-50/50 hover:bg-indigo-50/40'
                            : 'hover:bg-slate-50/90'
                      }`}
                    />
                  );
                })}

                {/* Live Current Time Line */}
                {isToday && (
                  <div
                    style={{ top: `${nowTop}px` }}
                    className="absolute left-0 right-0 z-20 pointer-events-none flex items-center"
                  >
                    <span className="w-2 h-2 rounded-full bg-rose-500 -ml-1 shadow-xs" />
                    <div className="flex-1 h-[2px] bg-rose-500/85" />
                  </div>
                )}

                {/* Scheduled Event Blocks */}
                {laidOut.map(({ item, col, totalCols, hasOverlap }) => {
                  const clampedStart = Math.max(item.startMinutes, 0);
                  const clampedEnd = Math.min(item.endMinutes, 24 * 60);
                  if (clampedEnd <= clampedStart) return null;

                  const top = (clampedStart / 60) * HOUR_HEIGHT;
                  const height = Math.max(
                    ((clampedEnd - clampedStart) / 60) * HOUR_HEIGHT - 3,
                    28,
                  );
                  const widthPct = 100 / totalCols;
                  const leftPct = col * widthPct;

                  return (
                    <div
                      key={`${item.id}-${iso}`}
                      draggable
                      onDragStart={(e) => handleDragStart(e, item)}
                      onDragEnd={() => {
                        setDraggingId(null);
                        setDragOverKey(null);
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectItem(item);
                      }}
                      style={{
                        top: `${top + 1}px`,
                        height: `${height}px`,
                        left: `calc(${leftPct}% + 2px)`,
                        width: `calc(${widthPct}% - 4px)`,
                        backgroundColor: `${item.color}16`,
                        borderLeftColor: item.color,
                      }}
                      className={`absolute z-10 rounded-xl border-l-4 px-2 py-1.5 overflow-hidden cursor-grab active:cursor-grabbing shadow-xs hover:shadow-md hover:brightness-[0.98] transition ${
                        draggingId === item.id ? 'opacity-40' : 'opacity-100'
                      }`}
                      title={`${item.title} (${item.startTime} - ${item.endTime})`}
                    >
                      <div className="flex items-start justify-between gap-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <span style={{ color: item.color }} className="shrink-0">
                            <CategoryIcon
                              category={item.category}
                              className="w-3 h-3"
                            />
                          </span>
                          <p
                            className="text-xs font-bold leading-tight truncate"
                            style={{ color: item.color }}
                          >
                            {item.title}
                          </p>
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0">
                          {hasOverlap && (
                            <AlertTriangle
                              className="w-3 h-3 text-amber-500"
                              aria-label="Trùng lịch"
                            />
                          )}
                          {item.isRecurring && (
                            <Repeat className="w-2.5 h-2.5 text-slate-400" />
                          )}
                        </div>
                      </div>

                      <p className="text-[10px] font-semibold text-slate-600 mt-0.5">
                        {item.startTime} – {item.endTime}
                      </p>

                      {height >= 54 && item.location && (
                        <p className="text-[10px] text-slate-500 truncate flex items-center gap-0.5 mt-0.5">
                          <MapPin className="w-2.5 h-2.5 shrink-0" />
                          <span className="truncate">{item.location}</span>
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
