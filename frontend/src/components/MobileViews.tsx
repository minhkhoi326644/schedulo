import { useState } from 'react';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  Clock,
  LayoutList,
  MapPin,
  Plus,
  Repeat,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { CATEGORY_META, DAYS_ORDER, ScheduleItem } from '../types';
import {
  formatDateISO,
  formatDateVN,
  getDayLabel,
  getWeekDates,
  isSameDay,
  itemOccursOnDate,
} from '../lib/date';
import { CategoryIcon } from './UserAvatar';
import { DayView } from './DayView';

interface MobileDayAgendaProps {
  selectedDate: Date;
  onChangeDate: (date: Date) => void;
  items: ScheduleItem[];
  onSelectSlot: (date: Date, startTime: string, endTime: string) => void;
  onSelectItem: (item: ScheduleItem) => void;
}

export function MobileDayAgenda({
  selectedDate,
  onChangeDate,
  items,
  onSelectSlot,
  onSelectItem,
}: MobileDayAgendaProps) {
  const [showTimelineGrid, setShowTimelineGrid] = useState(false);
  const now = new Date();
  const weekDates = getWeekDates(selectedDate);
  const isToday = isSameDay(selectedDate, now);

  const dayAllItems = items
    .filter((i) => itemOccursOnDate(i, selectedDate))
    .sort((a, b) => a.startMinutes - b.startMinutes);

  const allDayItems = dayAllItems.filter((i) => i.isAllDay);
  const timedItems = dayAllItems.filter((i) => !i.isAllDay);

  const nowMinutes = now.getHours() * 60 + now.getMinutes();

  const shiftWeek = (deltaDays: number) => {
    const next = new Date(selectedDate);
    next.setDate(next.getDate() + deltaDays);
    onChangeDate(next);
  };

  if (showTimelineGrid) {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold text-slate-500">
            Chế độ lưới 24 giờ
          </span>
          <button
            type="button"
            onClick={() => setShowTimelineGrid(false)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold cursor-pointer"
          >
            <LayoutList className="w-3.5 h-3.5" />
            Xem dạng thẻ
          </button>
        </div>
        <DayView
          selectedDate={selectedDate}
          onChangeDate={onChangeDate}
          items={items}
          onSelectSlot={onSelectSlot}
          onSelectItem={onSelectItem}
        />
      </div>
    );
  }

  return (
    <div className="space-y-3.5">
      {/* Compact Native Date Strip Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-3 space-y-2.5">
        <div className="flex items-center justify-between px-1">
          <div>
            <p className="text-base font-extrabold text-slate-900 leading-tight">
              {getDayLabel(selectedDate.getDay())},{' '}
              {formatDateVN(selectedDate)}
            </p>
            <p className="text-xs text-slate-500 mt-0.5">
              {dayAllItems.length === 0
                ? 'Ngày trống — thoải mái sắp xếp'
                : `${dayAllItems.length} lịch trình trong ngày`}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {!isToday && (
              <button
                type="button"
                onClick={() => onChangeDate(new Date())}
                className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold cursor-pointer"
              >
                Hôm nay
              </button>
            )}
            <button
              type="button"
              onClick={() => shiftWeek(-7)}
              aria-label="Tuần trước"
              className="p-1.5 rounded-full bg-slate-100 active:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => shiftWeek(7)}
              aria-label="Tuần sau"
              className="p-1.5 rounded-full bg-slate-100 active:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 7-day pill selector */}
        <div className="grid grid-cols-7 gap-1">
          {weekDates.map((d, idx) => {
            const active = isSameDay(d, selectedDate);
            const todayMatch = isSameDay(d, now);
            const count = items.filter((i) => itemOccursOnDate(i, d)).length;
            return (
              <button
                key={formatDateISO(d)}
                type="button"
                onClick={() => onChangeDate(d)}
                className={`flex flex-col items-center py-2 rounded-2xl transition cursor-pointer active:scale-95 ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-300'
                    : todayMatch
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 active:bg-slate-100'
                }`}
              >
                <span
                  className={`text-[10px] font-bold ${
                    active ? 'text-indigo-100' : 'text-slate-400'
                  }`}
                >
                  {DAYS_ORDER[idx].short}
                </span>
                <span className="text-sm font-extrabold mt-0.5">
                  {String(d.getDate()).padStart(2, '0')}
                </span>
                <span
                  className={`w-1.5 h-1.5 rounded-full mt-1 ${
                    count > 0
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
      </div>

      {/* All-day Event Pills */}
      {allDayItems.length > 0 && (
        <div className="space-y-2">
          {allDayItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectItem(item)}
              style={{ backgroundColor: item.color }}
              className="w-full text-left px-4 py-3 rounded-2xl text-white shadow-sm active:scale-[0.99] transition flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <CategoryIcon category={item.category} className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{item.title}</p>
                  <p className="text-[11px] text-white/85">
                    Cả ngày
                    {item.recurrenceType === 'YEARLY' ? ' · Lặp hàng năm' : ''}
                  </p>
                </div>
              </div>
              {item.reminderMinutes != null && (
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold shrink-0">
                  🔔 {item.reminderTime || '08:00'}
                </span>
              )}
            </button>
          ))}
        </div>
      )}

      {/* Timed Schedule Cards Feed */}
      {timedItems.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300/90 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6" />
          </div>
          <div>
            <p className="text-sm font-bold text-slate-800">
              Chưa có lịch theo giờ nào
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Thêm môn học, cuộc họp hoặc việc cần làm cho ngày{' '}
              {formatDateVN(selectedDate)}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onSelectSlot(selectedDate, '08:00', '10:00')}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-indigo-600 active:bg-indigo-700 text-white text-xs font-bold shadow-sm cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Thêm lịch cho ngày này
          </button>
        </div>
      ) : (
        <div className="space-y-2.5">
          {timedItems.map((item) => {
            const isOngoing =
              isToday &&
              nowMinutes >= item.startMinutes &&
              nowMinutes < item.endMinutes;
            const isPast = isToday && nowMinutes >= item.endMinutes;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectItem(item)}
                className={`w-full text-left bg-white rounded-2xl border p-3.5 shadow-2xs active:scale-[0.99] transition flex gap-3.5 cursor-pointer ${
                  isOngoing
                    ? 'border-indigo-400 ring-2 ring-indigo-100'
                    : 'border-slate-200/80'
                } ${isPast ? 'opacity-65' : ''}`}
              >
                {/* Left Time Column */}
                <div className="w-14 shrink-0 flex flex-col justify-between py-0.5 text-right border-r border-slate-100 pr-3">
                  <span className="text-sm font-extrabold text-slate-900 leading-none">
                    {item.startTime}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400 leading-none mt-2">
                    {item.endTime}
                  </span>
                </div>

                {/* Color Accent Bar */}
                <div
                  className="w-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: item.color }}
                />

                {/* Card Details */}
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-extrabold text-slate-900 leading-snug">
                      {item.title}
                    </p>
                    {isOngoing && (
                      <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[10px] font-bold shrink-0">
                        Đang diễn ra
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      style={{
                        backgroundColor: `${item.color}15`,
                        color: item.color,
                      }}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold"
                    >
                      <CategoryIcon
                        category={item.category}
                        className="w-3 h-3"
                      />
                      {CATEGORY_META[item.category].label}
                    </span>

                    {item.isRecurring && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-400">
                        <Repeat className="w-2.5 h-2.5" />
                        Lặp tuần
                      </span>
                    )}

                    {item.reminderMinutes != null && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-indigo-500">
                        <Bell className="w-2.5 h-2.5" />
                        {item.reminderMinutes === 0
                          ? 'Đúng giờ'
                          : `-${item.reminderMinutes}p`}
                      </span>
                    )}
                  </div>

                  {(item.location || item.instructor) && (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-0.5">
                      {item.location && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{item.location}</span>
                        </span>
                      )}
                      {item.instructor && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <UserIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          <span className="truncate">{item.instructor}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Subtle switch to 24h grid if desired */}
      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={() => setShowTimelineGrid(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold text-slate-500 active:bg-slate-200/70 transition cursor-pointer"
        >
          <Clock className="w-3.5 h-3.5" />
          Chuyển sang lưới 24 giờ
        </button>
      </div>
    </div>
  );
}

interface MobileWeekAgendaProps {
  weekDates: Date[];
  items: ScheduleItem[];
  onPrevWeek: () => void;
  onNextWeek: () => void;
  onToday: () => void;
  onSelectDate: (date: Date) => void;
  onSelectItem: (item: ScheduleItem) => void;
}

export function MobileWeekAgenda({
  weekDates,
  items,
  onPrevWeek,
  onNextWeek,
  onToday,
  onSelectDate,
  onSelectItem,
}: MobileWeekAgendaProps) {
  const today = new Date();

  return (
    <div className="space-y-3">
      {/* Compact Week Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 px-3.5 py-2.5 flex items-center justify-between shadow-2xs">
        <div>
          <p className="text-[11px] font-semibold text-slate-400">
            Lịch trình 7 ngày
          </p>
          <p className="text-sm font-extrabold text-slate-900">
            {formatDateVN(weekDates[0])} – {formatDateVN(weekDates[6])}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToday}
            className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-[11px] font-bold cursor-pointer"
          >
            Tuần này
          </button>
          <button
            type="button"
            onClick={onPrevWeek}
            className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onNextWeek}
            className="p-1.5 rounded-full bg-slate-100 text-slate-600 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Vertical 7-Day Grouped Agenda (Zero horizontal scrolling!) */}
      <div className="space-y-2.5">
        {weekDates.map((date, idx) => {
          const iso = formatDateISO(date);
          const isToday = isSameDay(date, today);
          const dayItems = items
            .filter((i) => itemOccursOnDate(i, date))
            .sort((a, b) => {
              if (a.isAllDay && !b.isAllDay) return -1;
              if (!a.isAllDay && b.isAllDay) return 1;
              return a.startMinutes - b.startMinutes;
            });

          return (
            <div
              key={iso}
              className={`bg-white rounded-2xl border overflow-hidden shadow-2xs ${
                isToday ? 'border-indigo-300 ring-1 ring-indigo-100' : 'border-slate-200/80'
              }`}
            >
              {/* Day Header */}
              <div
                className={`px-3.5 py-2.5 flex items-center justify-between ${
                  isToday ? 'bg-indigo-50/70' : 'bg-slate-50/60'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className={`text-xs font-extrabold ${
                      isToday ? 'text-indigo-700' : 'text-slate-800'
                    }`}
                  >
                    {DAYS_ORDER[idx].full}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">
                    {formatDateVN(date)}
                  </span>
                  {isToday && (
                    <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold">
                      Hôm nay
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => onSelectDate(date)}
                  className="p-1 rounded-lg text-indigo-600 active:bg-indigo-100 cursor-pointer"
                  aria-label={`Thêm lịch ${formatDateVN(date)}`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {/* Day Items */}
              {dayItems.length === 0 ? (
                <div className="px-3.5 py-2.5 text-xs text-slate-400">
                  Không có lịch
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {dayItems.map((item) => (
                    <button
                      key={`${item.id}-${iso}`}
                      type="button"
                      onClick={() => onSelectItem(item)}
                      className="w-full text-left px-3.5 py-2.5 active:bg-slate-50 transition flex items-center gap-3 cursor-pointer"
                    >
                      <div
                        className="w-1 h-9 rounded-full shrink-0"
                        style={{ backgroundColor: item.color }}
                      />
                      <div className="w-16 shrink-0">
                        {item.isAllDay ? (
                          <span
                            style={{ color: item.color }}
                            className="text-[11px] font-extrabold"
                          >
                            Cả ngày
                          </span>
                        ) : (
                          <>
                            <p className="text-xs font-extrabold text-slate-800 leading-tight">
                              {item.startTime}
                            </p>
                            <p className="text-[10px] font-medium text-slate-400">
                              {item.endTime}
                            </p>
                          </>
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {item.title}
                        </p>
                        {item.location && (
                          <p className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 shrink-0 text-slate-400" />
                            <span className="truncate">{item.location}</span>
                          </p>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
