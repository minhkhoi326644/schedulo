import { Plus } from 'lucide-react';
import { DAYS_ORDER, ScheduleItem } from '../types';
import {
  formatDateISO,
  formatDateVN,
  getMonthGridDates,
  isSameDay,
  itemOccursOnDate,
} from '../lib/date';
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
  const today = new Date();
  const gridDates = getMonthGridDates(
    anchorDate.getFullYear(),
    anchorDate.getMonth(),
  );
  const currentMonth = anchorDate.getMonth();

  return (
    <div className="bg-white rounded-2xl border border-slate-200/90 shadow-sm overflow-hidden">
      {/* Weekday Header */}
      <div className="grid grid-cols-7 border-b border-slate-200 bg-gradient-to-b from-slate-50 to-white">
        {DAYS_ORDER.map((d) => (
          <div
            key={d.dayOfWeek}
            className="py-2.5 text-center text-xs font-bold text-slate-500"
          >
            {d.full}
          </div>
        ))}
      </div>

      {/* 6x7 Calendar Cells */}
      <div className="grid grid-cols-7">
        {gridDates.map((date) => {
          const iso = formatDateISO(date);
          const inMonth = date.getMonth() === currentMonth;
          const isToday = isSameDay(date, today);
          const dayItems = items
            .filter((item) => itemOccursOnDate(item, date))
            .sort((a, b) => a.startMinutes - b.startMinutes);

          return (
            <div
              key={iso}
              onClick={() => onSelectDate(date)}
              title={`Thêm sự kiện ngày ${formatDateVN(date)}`}
              className={`min-h-[118px] p-2 border-b border-r border-slate-100 transition cursor-pointer group ${
                inMonth
                  ? isToday
                    ? 'bg-indigo-50/35 hover:bg-indigo-50/60'
                    : 'bg-white hover:bg-slate-50/80'
                  : 'bg-slate-50/60 text-slate-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1.5">
                <span
                  className={`px-2 py-0.5 rounded-full text-xs font-bold flex items-center justify-center ${
                    isToday
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : inMonth
                        ? 'text-slate-700'
                        : 'text-slate-400'
                  }`}
                >
                  {String(date.getDate()).padStart(2, '0')}
                </span>
                <span className="opacity-0 group-hover:opacity-100 text-indigo-500 bg-indigo-50 p-0.5 rounded-md transition">
                  <Plus className="w-3.5 h-3.5" />
                </span>
              </div>

              <div className="space-y-1">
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
  );
}
