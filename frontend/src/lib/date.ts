import { ScheduleItem } from '../types';

export function formatDateISO(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Format Date or YYYY-MM-DD string to dd/mm/yyyy */
export function formatDateVN(input: Date | string | null | undefined): string {
  if (!input) return '';
  if (typeof input === 'string') {
    const parts = input.split('-');
    if (parts.length === 3) {
      return `${parts[2]}/${parts[1]}/${parts[0]}`;
    }
    return input;
  }
  const d = String(input.getDate()).padStart(2, '0');
  const m = String(input.getMonth() + 1).padStart(2, '0');
  const y = input.getFullYear();
  return `${d}/${m}/${y}`;
}

/** Parse dd/mm/yyyy string into YYYY-MM-DD, or return null if invalid */
export function parseDateVNToISO(vn: string): string | null {
  const match = vn.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(year, month - 1, day);
  if (
    dt.getFullYear() !== year ||
    dt.getMonth() !== month - 1 ||
    dt.getDate() !== day
  ) {
    return null;
  }
  return formatDateISO(dt);
}

export function getStartOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 = Sun, 1 = Mon ...
  const diff = day === 0 ? -6 : 1 - day; // Monday as first day of week
  d.setDate(d.getDate() + diff);
  return d;
}

export function getWeekDates(anchor: Date): Date[] {
  const monday = getStartOfWeek(anchor);
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d;
  });
}

export function getMonthGridDates(year: number, month: number): Date[] {
  const firstDay = new Date(year, month, 1);
  const start = getStartOfWeek(firstDay);
  return Array.from({ length: 42 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function itemOccursOnDate(item: ScheduleItem, date: Date): boolean {
  const iso = formatDateISO(date);
  const recType =
    item.recurrenceType ?? (item.isRecurring ? 'WEEKLY' : 'NONE');

  if (recType === 'NONE') {
    return item.date === iso;
  }
  if (recType === 'YEARLY') {
    if (!item.date) return false;
    return item.date.slice(5) === iso.slice(5);
  }
  if (item.dayOfWeek !== date.getDay()) return false;
  if (item.startDate && iso < item.startDate) return false;
  if (item.endDate && iso > item.endDate) return false;
  return true;
}

export function minutesToTime(mins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, mins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatShortDate(date: Date): string {
  return formatDateVN(date);
}

export function formatMonthTitle(date: Date): string {
  return `Tháng ${String(date.getMonth() + 1).padStart(2, '0')}/${date.getFullYear()}`;
}

export function getDayLabel(dayOfWeek: number): string {
  const labels = [
    'Chủ nhật',
    'Thứ 2',
    'Thứ 3',
    'Thứ 4',
    'Thứ 5',
    'Thứ 6',
    'Thứ 7',
  ];
  return labels[dayOfWeek] ?? '';
}

/**
 * Computes side-by-side column layout for overlapping events on the same day.
 */
export function layoutDayEvents(items: ScheduleItem[]) {
  const sorted = [...items].sort(
    (a, b) => a.startMinutes - b.startMinutes || b.endMinutes - a.endMinutes,
  );

  const positioned: Array<{
    item: ScheduleItem;
    col: number;
    totalCols: number;
    hasOverlap: boolean;
  }> = [];

  let i = 0;
  while (i < sorted.length) {
    const cluster: ScheduleItem[] = [sorted[i]];
    let clusterEnd = sorted[i].endMinutes;
    let j = i + 1;
    while (j < sorted.length && sorted[j].startMinutes < clusterEnd) {
      cluster.push(sorted[j]);
      clusterEnd = Math.max(clusterEnd, sorted[j].endMinutes);
      j++;
    }

    const colEnds: number[] = [];
    const clusterAssigned: Array<{ item: ScheduleItem; col: number }> = [];

    for (const ev of cluster) {
      let col = colEnds.findIndex((end) => end <= ev.startMinutes);
      if (col === -1) {
        col = colEnds.length;
        colEnds.push(ev.endMinutes);
      } else {
        colEnds[col] = ev.endMinutes;
      }
      clusterAssigned.push({ item: ev, col });
    }

    const totalCols = colEnds.length;
    for (const entry of clusterAssigned) {
      positioned.push({
        item: entry.item,
        col: entry.col,
        totalCols,
        hasOverlap: totalCols > 1,
      });
    }

    i = j;
  }

  return positioned;
}
