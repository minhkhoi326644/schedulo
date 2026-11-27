import React, { useEffect, useState } from 'react';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import {
  CATEGORY_META,
  COLOR_PALETTE,
  DAYS_ORDER,
  RecurrenceType,
  REMINDER_OPTIONS,
  ScheduleCategory,
  ScheduleItem,
  SchedulePayload,
} from '../types';
import { ApiError, scheduleApi } from '../lib/api';
import { formatDateISO, formatDateVN, getDayLabel } from '../lib/date';
import { DateInputVN, TimeInput24 } from './DateTimeInputs';
import { CategoryIcon } from './UserAvatar';
import { BottomSheet } from './BottomSheet';

export interface ScheduleModalDefaults {
  isRecurring?: boolean;
  dayOfWeek?: number;
  date?: string;
  startTime?: string;
  endTime?: string;
}

const CATEGORY_FORM_COPY: Record<
  ScheduleCategory,
  {
    titleLabel: string;
    titlePlaceholder: string;
    locationLabel: string;
    locationPlaceholder: string;
    personLabel: string;
    personPlaceholder: string;
    notesPlaceholder: string;
  }
> = {
  STUDY: {
    titleLabel: 'Tên môn học *',
    titlePlaceholder: 'VD: Cấu trúc dữ liệu & Giải thuật',
    locationLabel: 'Phòng học',
    locationPlaceholder: 'VD: Phòng B1-204',
    personLabel: 'Giảng viên',
    personPlaceholder: 'VD: Thầy Minh',
    notesPlaceholder: 'Ghi chú bài tập, tài liệu cần mang...',
  },
  WORK: {
    titleLabel: 'Tên công việc / Cuộc họp *',
    titlePlaceholder: 'VD: Họp nhóm dự án, Review tiến độ',
    locationLabel: 'Địa điểm / Link họp',
    locationPlaceholder: 'VD: Văn phòng Tầng 3 / Google Meet',
    personLabel: 'Người phụ trách / Đối tác',
    personPlaceholder: 'VD: Anh Tuấn (PM)',
    notesPlaceholder: 'Nội dung cần chuẩn bị, agenda cuộc họp...',
  },
  EXAM: {
    titleLabel: 'Tên môn thi / Deadline *',
    titlePlaceholder: 'VD: Thi cuối kỳ Giải tích / Nộp báo cáo',
    locationLabel: 'Phòng thi / Nơi nộp',
    locationPlaceholder: 'VD: Giảng đường A1 / Hệ thống LMS',
    personLabel: 'Giảng viên / Giám thị',
    personPlaceholder: 'VD: Cô Lan',
    notesPlaceholder: 'Mang thẻ sinh viên, lưu ý quy định phòng thi...',
  },
  PERSONAL: {
    titleLabel: 'Tên hoạt động *',
    titlePlaceholder: 'VD: Tập gym, đi khám sức khỏe, gặp bạn bè',
    locationLabel: 'Địa điểm',
    locationPlaceholder: 'VD: Phòng tập / Quận 1',
    personLabel: 'Đi cùng / Liên hệ',
    personPlaceholder: 'VD: Gia đình, nhóm bạn',
    notesPlaceholder: 'Đồ cần mang, lời nhắc nhỏ...',
  },
  OTHER: {
    titleLabel: 'Tiêu đề sự kiện *',
    titlePlaceholder: 'VD: Sinh hoạt CLB, sự kiện ngoại khóa',
    locationLabel: 'Địa điểm',
    locationPlaceholder: 'VD: Hội trường lớn',
    personLabel: 'Người liên hệ',
    personPlaceholder: 'VD: Ban tổ chức',
    notesPlaceholder: 'Thông tin chi tiết bổ sung...',
  },
};

interface ScheduleModalProps {
  open: boolean;
  editingItem: ScheduleItem | null;
  defaults?: ScheduleModalDefaults;
  onClose: () => void;
  onSaved: () => void;
  onDeleted: () => void;
}

export function ScheduleModal({
  open,
  editingItem,
  defaults,
  onClose,
  onSaved,
  onDeleted,
}: ScheduleModalProps) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ScheduleCategory>('STUDY');
  const [color, setColor] = useState('#4f46e5');
  const [recurrenceType, setRecurrenceType] = useState<RecurrenceType>('WEEKLY');
  const [isAllDay, setIsAllDay] = useState(false);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [date, setDate] = useState(formatDateISO(new Date()));
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('07:30');
  const [endTime, setEndTime] = useState('09:30');
  const [location, setLocation] = useState('');
  const [instructor, setInstructor] = useState('');
  const [notes, setNotes] = useState('');
  const [reminderValue, setReminderValue] = useState('15');
  const [reminderTime, setReminderTime] = useState('08:00');
  const [allowConflict, setAllowConflict] = useState(false);

  const [conflicts, setConflicts] = useState<ScheduleItem[]>([]);
  const [checkingConflict, setCheckingConflict] = useState(false);
  const [hasTouchedTime, setHasTouchedTime] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    setConflicts([]);
    setAllowConflict(false);
    setHasTouchedTime(Boolean(editingItem || defaults));
    setIsDirty(false);

    if (editingItem) {
      setTitle(editingItem.title);
      setCategory(editingItem.category);
      setColor(editingItem.color);
      setRecurrenceType(
        editingItem.recurrenceType ??
          (editingItem.isRecurring ? 'WEEKLY' : 'NONE'),
      );
      setIsAllDay(Boolean(editingItem.isAllDay));
      setDayOfWeek(editingItem.dayOfWeek);
      setDate(editingItem.date || formatDateISO(new Date()));
      setStartDate(editingItem.startDate || '');
      setEndDate(editingItem.endDate || '');
      setStartTime(editingItem.startTime);
      setEndTime(editingItem.endTime);
      setLocation(editingItem.location || '');
      setInstructor(editingItem.instructor || '');
      setNotes(editingItem.notes || '');
      setReminderValue(
        editingItem.reminderMinutes === null ||
          editingItem.reminderMinutes === undefined
          ? 'none'
          : String(editingItem.reminderMinutes),
      );
      setReminderTime(editingItem.reminderTime || '08:00');
    } else {
      setTitle('');
      setCategory('STUDY');
      setColor('#4f46e5');
      setRecurrenceType(defaults?.isRecurring === false ? 'NONE' : 'WEEKLY');
      setIsAllDay(false);
      setDayOfWeek(defaults?.dayOfWeek ?? 1);
      setDate(defaults?.date ?? formatDateISO(new Date()));
      setStartDate('');
      setEndDate('');
      setStartTime(defaults?.startTime ?? '07:30');
      setEndTime(defaults?.endTime ?? '09:30');
      setLocation('');
      setInstructor('');
      setNotes('');
      setReminderValue('15');
      setReminderTime('08:00');
    }
  }, [open, editingItem, defaults]);

  useEffect(() => {
    if (!open || !hasTouchedTime) return;
    if (isAllDay) {
      setConflicts([]);
      return;
    }
    if (!startTime || !endTime || endTime <= startTime) {
      setConflicts([]);
      return;
    }
    if (recurrenceType !== 'WEEKLY' && !date) {
      setConflicts([]);
      return;
    }

    const timer = setTimeout(async () => {
      setCheckingConflict(true);
      try {
        const res = await scheduleApi.checkConflict({
          isRecurring: recurrenceType !== 'NONE',
          recurrenceType,
          isAllDay,
          dayOfWeek: recurrenceType === 'WEEKLY' ? dayOfWeek : undefined,
          date: recurrenceType !== 'WEEKLY' ? date : undefined,
          startDate:
            recurrenceType === 'WEEKLY' && startDate ? startDate : undefined,
          endDate: recurrenceType === 'WEEKLY' && endDate ? endDate : undefined,
          startTime,
          endTime,
          excludeId: editingItem?.id,
        });
        setConflicts(res.conflicts);
      } catch {
        setConflicts([]);
      } finally {
        setCheckingConflict(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [
    open,
    hasTouchedTime,
    recurrenceType,
    isAllDay,
    dayOfWeek,
    date,
    startDate,
    endDate,
    startTime,
    endTime,
    editingItem?.id,
  ]);

  const formCopy = CATEGORY_FORM_COPY[category];

  const handleRequestClose = () => {
    if (isDirty) {
      if (!window.confirm('Bạn có thay đổi chưa lưu. Bỏ thay đổi?')) {
        return;
      }
    }
    onClose();
  };

  const handleCategoryChange = (next: ScheduleCategory) => {
    setCategory(next);
    setIsDirty(true);
    if (!editingItem) {
      setColor(CATEGORY_META[next].defaultColor);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Vui lòng nhập tiêu đề sự kiện');
      return;
    }
    if (!isAllDay && endTime <= startTime) {
      setError('Giờ kết thúc phải lớn hơn giờ bắt đầu (00:00 – 23:59)');
      return;
    }

    const payload: SchedulePayload = {
      title: title.trim(),
      category,
      color,
      location: location.trim(),
      instructor: instructor.trim(),
      notes: notes.trim(),
      isRecurring: recurrenceType !== 'NONE',
      recurrenceType,
      isAllDay,
      dayOfWeek: recurrenceType === 'WEEKLY' ? dayOfWeek : undefined,
      date: recurrenceType !== 'WEEKLY' ? date : undefined,
      startDate:
        recurrenceType === 'WEEKLY' && startDate ? startDate : undefined,
      endDate: recurrenceType === 'WEEKLY' && endDate ? endDate : undefined,
      startTime: isAllDay ? '00:00' : startTime,
      endTime: isAllDay ? '23:59' : endTime,
      allowConflict: isAllDay ? true : allowConflict,
      reminderMinutes: reminderValue === 'none' ? null : Number(reminderValue),
      reminderTime: isAllDay && reminderValue !== 'none' ? reminderTime : undefined,
    };

    setSubmitting(true);
    try {
      if (editingItem) {
        await scheduleApi.update(editingItem.id, payload);
      } else {
        await scheduleApi.create(payload);
      }
      onSaved();
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.details?.conflicts) {
          setConflicts(err.details.conflicts);
        }
      } else {
        setError('Không thể lưu lịch. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingItem) return;
    if (!window.confirm(`Bạn có chắc muốn xóa "${editingItem.title}"?`)) return;
    setDeleting(true);
    try {
      await scheduleApi.remove(editingItem.id);
      onDeleted();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Không thể xóa lịch này.',
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <BottomSheet
      open={open}
      onRequestClose={handleRequestClose}
      maxWidthClass="md:max-w-lg"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-5 md:px-6 py-3 md:py-4 border-b border-slate-100 bg-slate-50/60 shrink-0">
        <div className="flex items-center gap-2.5">
          <span
            style={{ backgroundColor: `${color}18`, color }}
            className="w-8 h-8 rounded-xl flex items-center justify-center"
          >
            <CategoryIcon category={category} className="w-4 h-4" />
          </span>
          <h2 className="text-base font-bold text-slate-900">
            {editingItem ? 'Chỉnh sửa lịch' : 'Thêm lịch mới'}
          </h2>
        </div>
        <button
          type="button"
          onClick={handleRequestClose}
          aria-label="Đóng"
          className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 active:bg-slate-200 cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Form Body */}
      <form
        onSubmit={handleSubmit}
        onChange={() => setIsDirty(true)}
        className="p-5 md:p-6 space-y-4 overflow-y-auto overscroll-contain flex-1"
      >
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          {/* Conflict Warning Banner */}
          {conflicts.length > 0 && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-sm space-y-2">
              <div className="flex items-center gap-2 font-semibold text-amber-800">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>Phát hiện trùng lịch ({conflicts.length} sự kiện)</span>
              </div>
              <ul className="space-y-1 pl-6 list-disc text-xs text-amber-800">
                {conflicts.map((c) => (
                  <li key={c.id}>
                    <span className="font-medium">{c.title}</span> (
                    {c.startTime} – {c.endTime},{' '}
                    {c.isRecurring
                      ? getDayLabel(c.dayOfWeek)
                      : formatDateVN(c.date)}
                    )
                  </li>
                ))}
              </ul>
              <label className="flex items-center gap-2 pt-1 text-xs font-medium cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allowConflict}
                  onChange={(e) => setAllowConflict(e.target.checked)}
                  className="rounded border-amber-400 text-amber-600 focus:ring-amber-500"
                />
                <span>Vẫn lưu dù bị trùng khung giờ</span>
              </label>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              {formCopy.titleLabel}
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={formCopy.titlePlaceholder}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Phân loại
              </label>
              <select
                value={category}
                onChange={(e) =>
                  handleCategoryChange(e.target.value as ScheduleCategory)
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                {(Object.keys(CATEGORY_META) as ScheduleCategory[]).map(
                  (key) => (
                    <option key={key} value={key}>
                      {CATEGORY_META[key].label}
                    </option>
                  ),
                )}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Kiểu lịch
              </label>
              <div className="grid grid-cols-3 bg-slate-100 p-1 rounded-xl gap-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setRecurrenceType('WEEKLY');
                    setHasTouchedTime(true);
                  }}
                  className={`py-1.5 text-[11px] font-semibold rounded-lg transition cursor-pointer ${
                    recurrenceType === 'WEEKLY'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Lặp tuần
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecurrenceType('NONE');
                    setHasTouchedTime(true);
                  }}
                  className={`py-1.5 text-[11px] font-semibold rounded-lg transition cursor-pointer ${
                    recurrenceType === 'NONE'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Một ngày
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRecurrenceType('YEARLY');
                    if (!editingItem) setIsAllDay(true);
                    setHasTouchedTime(true);
                  }}
                  className={`py-1.5 text-[11px] font-semibold rounded-lg transition cursor-pointer ${
                    recurrenceType === 'YEARLY'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  Hàng năm
                </button>
              </div>
            </div>
          </div>

          {recurrenceType === 'WEEKLY' ? (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Thứ trong tuần
              </label>
              <div className="grid grid-cols-7 gap-1.5">
                {DAYS_ORDER.map((d) => (
                  <button
                    key={d.dayOfWeek}
                    type="button"
                    onClick={() => {
                      setDayOfWeek(d.dayOfWeek);
                      setHasTouchedTime(true);
                    }}
                    className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      dayOfWeek === d.dayOfWeek
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    {d.short}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {recurrenceType === 'YEARLY'
                  ? 'Ngày kỷ niệm / Sinh nhật (dd/mm/yyyy — lặp lại mỗi năm) *'
                  : 'Ngày diễn ra (dd/mm/yyyy) *'}
              </label>
              <DateInputVN
                value={date}
                onChange={(val) => {
                  setDate(val);
                  setHasTouchedTime(true);
                }}
                required
              />
            </div>
          )}

          {/* All-day toggle */}
          <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer select-none">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Sự kiện cả ngày
              </p>
              <p className="text-[11px] text-slate-500">
                Phù hợp cho sinh nhật, ngày lễ — không báo trùng giờ với lịch khác
              </p>
            </div>
            <input
              type="checkbox"
              checked={isAllDay}
              onChange={(e) => {
                setIsAllDay(e.target.checked);
                setHasTouchedTime(true);
              }}
              className="w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>

          {!isAllDay && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Giờ bắt đầu (00:00 – 23:59) *
                </label>
                <TimeInput24
                  value={startTime}
                  onChange={(val) => {
                    setStartTime(val);
                    setHasTouchedTime(true);
                  }}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Giờ kết thúc (00:00 – 23:59) *
                </label>
                <TimeInput24
                  value={endTime}
                  onChange={(val) => {
                    setEndTime(val);
                    setHasTouchedTime(true);
                  }}
                />
              </div>
            </div>
          )}

          {recurrenceType === 'WEEKLY' && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Từ ngày (dd/mm/yyyy)
                </label>
                <DateInputVN
                  value={startDate}
                  onChange={(val) => {
                    setStartDate(val);
                    setHasTouchedTime(true);
                  }}
                  compact
                  placeholder="dd/mm/yyyy"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  Đến ngày (dd/mm/yyyy)
                </label>
                <DateInputVN
                  value={endDate}
                  onChange={(val) => {
                    setEndDate(val);
                    setHasTouchedTime(true);
                  }}
                  compact
                  placeholder="dd/mm/yyyy"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {formCopy.locationLabel}
              </label>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder={formCopy.locationPlaceholder}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                {formCopy.personLabel}
              </label>
              <input
                type="text"
                value={instructor}
                onChange={(e) => setInstructor(e.target.value)}
                placeholder={formCopy.personPlaceholder}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Màu hiển thị
              </label>
              <div className="flex items-center gap-2 flex-wrap pt-1">
                {COLOR_PALETTE.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    style={{ backgroundColor: c }}
                    className={`w-6 h-6 rounded-full transition cursor-pointer ${
                      color === c
                        ? 'ring-2 ring-offset-2 ring-slate-900 scale-110'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nhắc lịch (Thông báo đẩy)
              </label>
              {isAllDay ? (
                <div className="space-y-2">
                  <select
                    value={reminderValue === 'none' ? 'none' : '0'}
                    onChange={(e) => setReminderValue(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="none">Không nhắc</option>
                    <option value="0">Nhắc vào giờ tùy chọn</option>
                  </select>
                  {reminderValue !== 'none' && (
                    <div>
                      <span className="block text-[11px] font-medium text-slate-500 mb-1">
                        Chọn giờ nhắc (00:00 – 23:59)
                      </span>
                      <TimeInput24
                        value={reminderTime}
                        onChange={setReminderTime}
                      />
                    </div>
                  )}
                </div>
              ) : (
                <select
                  value={reminderValue}
                  onChange={(e) => setReminderValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  {REMINDER_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Ghi chú
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder={formCopy.notesPlaceholder}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
            />
          </div>

          {/* Footer actions (sticky at bottom so mobile keyboard doesn't hide Save) */}
          <div className="sticky bottom-0 -mx-6 px-6 py-3.5 bg-white/95 backdrop-blur border-t border-slate-100 flex items-center justify-between pb-safe">
            {editingItem ? (
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                {deleting ? 'Đang xóa...' : 'Xóa lịch'}
              </button>
            ) : (
              <span className="text-xs text-slate-400">
                {checkingConflict ? 'Đang kiểm tra trùng lịch...' : ''}
              </span>
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleRequestClose}
                className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 active:bg-slate-200 transition cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting || (conflicts.length > 0 && !allowConflict)}
                className="min-h-[44px] px-5 py-2 rounded-xl text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 active:scale-95 disabled:opacity-50 text-white shadow-xs transition cursor-pointer"
              >
                {submitting
                  ? 'Đang lưu...'
                  : editingItem
                    ? 'Cập nhật'
                    : 'Lưu lịch'}
              </button>
            </div>
          </div>
        </form>
    </BottomSheet>
  );
}
