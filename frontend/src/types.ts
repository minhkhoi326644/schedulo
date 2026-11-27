export type ScheduleCategory = 'STUDY' | 'WORK' | 'EXAM' | 'PERSONAL' | 'OTHER';
export type RecurrenceType = 'NONE' | 'WEEKLY' | 'YEARLY';

export interface User {
  id: string;
  fullName: string;
  email: string;
  role: string;
  avatarColor: string;
  avatarPreset?: string;
  createdAt?: string;
}

export interface ScheduleItem {
  id: string;
  userId: string;
  title: string;
  category: ScheduleCategory;
  color: string;
  location: string;
  instructor: string;
  notes: string;
  isRecurring: boolean;
  recurrenceType?: RecurrenceType;
  isAllDay?: boolean;
  dayOfWeek: number; // 0 = CN, 1 = T2 ... 6 = T7
  date?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  startMinutes: number;
  endMinutes: number;
  reminderMinutes?: number | null;
  reminderTime?: string | null;
}

export interface SchedulePayload {
  title: string;
  category: ScheduleCategory;
  color: string;
  location?: string;
  instructor?: string;
  notes?: string;
  isRecurring: boolean;
  recurrenceType?: RecurrenceType;
  isAllDay?: boolean;
  dayOfWeek?: number;
  date?: string;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  allowConflict?: boolean;
  reminderMinutes?: number | null;
  reminderTime?: string | null;
}

export const REMINDER_OPTIONS: Array<{ value: string; label: string }> = [
  { value: 'none', label: 'Không nhắc' },
  { value: '0', label: 'Đúng giờ bắt đầu' },
  { value: '5', label: 'Trước 5 phút' },
  { value: '15', label: 'Trước 15 phút' },
  { value: '30', label: 'Trước 30 phút' },
  { value: '60', label: 'Trước 1 giờ' },
];

export const CATEGORY_META: Record<
  ScheduleCategory,
  { label: string; defaultColor: string; badgeBg: string; badgeText: string }
> = {
  STUDY: {
    label: 'Học tập',
    defaultColor: '#4f46e5',
    badgeBg: 'bg-indigo-100',
    badgeText: 'text-indigo-700',
  },
  WORK: {
    label: 'Công việc',
    defaultColor: '#0ea5e9',
    badgeBg: 'bg-sky-100',
    badgeText: 'text-sky-700',
  },
  EXAM: {
    label: 'Thi cử / Deadline',
    defaultColor: '#ef4444',
    badgeBg: 'bg-rose-100',
    badgeText: 'text-rose-700',
  },
  PERSONAL: {
    label: 'Cá nhân',
    defaultColor: '#10b981',
    badgeBg: 'bg-emerald-100',
    badgeText: 'text-emerald-700',
  },
  OTHER: {
    label: 'Khác',
    defaultColor: '#8b5cf6',
    badgeBg: 'bg-violet-100',
    badgeText: 'text-violet-700',
  },
};

export const COLOR_PALETTE = [
  '#4f46e5',
  '#0ea5e9',
  '#10b981',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#ec4899',
  '#14b8a6',
];

export const DAYS_ORDER = [
  { dayOfWeek: 1, short: 'T2', full: 'Thứ 2' },
  { dayOfWeek: 2, short: 'T3', full: 'Thứ 3' },
  { dayOfWeek: 3, short: 'T4', full: 'Thứ 4' },
  { dayOfWeek: 4, short: 'T5', full: 'Thứ 5' },
  { dayOfWeek: 5, short: 'T6', full: 'Thứ 6' },
  { dayOfWeek: 6, short: 'T7', full: 'Thứ 7' },
  { dayOfWeek: 0, short: 'CN', full: 'Chủ nhật' },
];
