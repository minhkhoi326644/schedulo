import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Bell,
  Calendar,
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  LayoutGrid,
  LogOut,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  UserCog,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useIsMobile } from '../hooks/useMediaQuery';
import { CATEGORY_META, ScheduleCategory, ScheduleItem } from '../types';
import { ApiError, notificationApi, scheduleApi } from '../lib/api';
import {
  formatDateISO,
  formatDateVN,
  formatMonthTitle,
  getDayLabel,
  getWeekDates,
  itemOccursOnDate,
  minutesToTime,
} from '../lib/date';
import { DayView } from './DayView';
import { WeekView } from './WeekView';
import { MonthView } from './MonthView';
import { MobileDayAgenda, MobileWeekAgenda } from './MobileViews';
import { ScheduleModal, ScheduleModalDefaults } from './ScheduleModal';
import { ProfileModal } from './ProfileModal';
import { NotificationModal } from './NotificationModal';
import { BrandLogo, CategoryIcon, UserAvatar } from './UserAvatar';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type ViewMode = 'day' | 'week' | 'month' | 'overview';

export function Dashboard() {
  const { user, logout } = useAuth();
  const isMobile = useIsMobile();
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'day' : 'week',
  );
  const [anchorDate, setAnchorDate] = useState(() => new Date());
  const [slideDir, setSlideDir] = useState<'next' | 'prev' | null>(null);
  const [slideKey, setSlideKey] = useState(0);
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);

  const [search, setSearch] = useState('');
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<
    ScheduleCategory | 'ALL'
  >('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [pushSubscribed, setPushSubscribed] = useState(false);
  const [deferredInstallPrompt, setDeferredInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);

  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [modalDefaults, setModalDefaults] = useState<
    ScheduleModalDefaults | undefined
  >(undefined);
  const [toast, setToast] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Touch swipe & pull-to-refresh tracking + per-tab scroll position map
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const tabScrollRef = useRef<Record<ViewMode, number>>({
    day: 0,
    week: 0,
    month: 0,
    overview: 0,
  });

  // A2: Never get stuck on mobile-only 'overview' tab when rotating/resizing to Desktop (>= 768px)
  useEffect(() => {
    if (!isMobile && viewMode === 'overview') {
      setViewMode('week');
    }
  }, [isMobile, viewMode]);

  const switchTab = (next: ViewMode) => {
    if (next === viewMode) return;
    tabScrollRef.current[viewMode] = window.scrollY;
    setViewMode(next);
    requestAnimationFrame(() => {
      window.scrollTo({ top: tabScrollRef.current[next] || 0 });
    });
  };

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    notificationApi
      .status()
      .then((res) => setPushSubscribed(res.subscribed))
      .catch(() => {});

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  const handleInstallPWA = async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    const result = await deferredInstallPrompt.userChoice;
    if (result?.outcome === 'accepted') {
      showToast('success', 'Đang cài đặt Tempora lên thiết bị của bạn!');
      setDeferredInstallPrompt(null);
    }
  };

  const fetchSchedules = useCallback(async () => {
    setLoading(true);
    try {
      const data = await scheduleApi.list({
        category: categoryFilter === 'ALL' ? undefined : categoryFilter,
        search: search.trim() || undefined,
      });
      setItems(data);
    } catch (err) {
      showToast(
        'error',
        err instanceof ApiError ? err.message : 'Không tải được thời khóa biểu',
      );
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, search]);

  useEffect(() => {
    const timer = setTimeout(fetchSchedules, 180);
    return () => clearTimeout(timer);
  }, [fetchSchedules]);

  const weekDates = useMemo(() => getWeekDates(anchorDate), [anchorDate]);

  const todayItems = useMemo(() => {
    const today = new Date();
    return items
      .filter((i) => itemOccursOnDate(i, today))
      .sort((a, b) => a.startMinutes - b.startMinutes);
  }, [items]);

  const weeklyStats = useMemo(() => {
    let totalSessions = 0;
    let totalMinutes = 0;
    for (const d of weekDates) {
      const dayEvents = items.filter((i) => itemOccursOnDate(i, d));
      totalSessions += dayEvents.length;
      for (const ev of dayEvents) {
        if (!ev.isAllDay) {
          totalMinutes += ev.endMinutes - ev.startMinutes;
        }
      }
    }
    return {
      totalSessions,
      totalHours: Math.round((totalMinutes / 60) * 10) / 10,
    };
  }, [items, weekDates]);

  const navigatePrev = () => {
    const next = new Date(anchorDate);
    if (viewMode === 'day') {
      next.setDate(next.getDate() - 1);
    } else if (viewMode === 'week') {
      next.setDate(next.getDate() - 7);
    } else if (viewMode === 'month') {
      next.setMonth(next.getMonth() - 1);
    }
    setSlideDir('prev');
    setSlideKey((k) => k + 1);
    setAnchorDate(next);
  };

  const navigateNext = () => {
    const next = new Date(anchorDate);
    if (viewMode === 'day') {
      next.setDate(next.getDate() + 1);
    } else if (viewMode === 'week') {
      next.setDate(next.getDate() + 7);
    } else if (viewMode === 'month') {
      next.setMonth(next.getMonth() + 1);
    }
    setSlideDir('next');
    setSlideKey((k) => k + 1);
    setAnchorDate(next);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (viewMode === 'overview') return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current || !isMobile || viewMode === 'overview') return;
    if (window.scrollY > 0) return;
    const dy = e.touches[0].clientY - touchStartRef.current.y;
    const dx = Math.abs(e.touches[0].clientX - touchStartRef.current.x);
    if (dy > 16 && dy > dx * 1.5) {
      setPullDistance(Math.min(dy * 0.45, 72));
    }
  };

  const handleTouchEnd = async (e: React.TouchEvent) => {
    if (!touchStartRef.current || viewMode === 'overview') {
      setPullDistance(0);
      return;
    }
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStartRef.current.x;
    const dy = t.clientY - touchStartRef.current.y;
    touchStartRef.current = null;

    // Pull-to-refresh on mobile Day/Week agenda
    if (pullDistance >= 52 && !refreshing) {
      setPullDistance(0);
      setRefreshing(true);
      try {
        await fetchSchedules();
      } finally {
        setRefreshing(false);
      }
      return;
    }
    setPullDistance(0);

    // Horizontal swipe threshold (avoid triggering during vertical scroll)
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) {
        navigateNext();
      } else {
        navigatePrev();
      }
    }
  };

  const openCreateModal = (defaults?: ScheduleModalDefaults) => {
    setEditingItem(null);
    setModalDefaults(defaults);
    setModalOpen(true);
  };

  const openEditModal = (item: ScheduleItem) => {
    setEditingItem(item);
    setModalDefaults(undefined);
    setModalOpen(true);
  };

  const handleDropItem = async (
    item: ScheduleItem,
    targetDate: Date,
    newStartMinutes: number,
  ) => {
    const duration = item.endMinutes - item.startMinutes;
    const maxStart = Math.max(0, 23 * 60 + 59 - duration);
    const clampedStart = Math.max(0, Math.min(newStartMinutes, maxStart));
    const clampedEnd = Math.min(clampedStart + duration, 23 * 60 + 59);

    const payload = item.isRecurring
      ? {
          isRecurring: true,
          dayOfWeek: targetDate.getDay(),
          startTime: minutesToTime(clampedStart),
          endTime: minutesToTime(clampedEnd),
        }
      : {
          isRecurring: false,
          date: formatDateISO(targetDate),
          startTime: minutesToTime(clampedStart),
          endTime: minutesToTime(clampedEnd),
        };

    try {
      await scheduleApi.update(item.id, payload);
      showToast('success', `Đã dời "${item.title}" sang ${payload.startTime}`);
      fetchSchedules();
    } catch (err) {
      if (err instanceof ApiError && err.errorCode === 'SCHEDULE_CONFLICT') {
        const confirmMove = window.confirm(
          `Khung giờ mới bị trùng lịch! Bạn vẫn muốn dời "${item.title}" sang ${payload.startTime}?`,
        );
        if (confirmMove) {
          await scheduleApi.update(item.id, { ...payload, allowConflict: true });
          showToast('success', `Đã dời "${item.title}" (có trùng lịch)`);
          fetchSchedules();
        }
      } else {
        showToast(
          'error',
          err instanceof ApiError ? err.message : 'Không thể dời lịch',
        );
      }
    }
  };

  const rangeLabel =
    viewMode === 'day'
      ? `${getDayLabel(anchorDate.getDay())}, ${formatDateVN(anchorDate)}`
      : viewMode === 'week'
        ? `${formatDateVN(weekDates[0])} – ${formatDateVN(weekDates[6])}`
        : formatMonthTitle(anchorDate);

  return (
    <div className="min-h-[100dvh] bg-gradient-to-br from-slate-50 via-indigo-50/25 to-sky-50/30 flex flex-col pb-24 md:pb-0">
      {/* Top Navbar */}
      <header className="bg-white/90 backdrop-blur-xl border-b border-slate-200/80 sticky top-0 z-30 pt-safe">
        <div className="max-w-[1440px] mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
          {/* Brand */}
          <div className="flex items-center gap-2.5 shrink-0">
            <BrandLogo size="sm" />
            <h1 className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-indigo-700 via-indigo-600 to-sky-600 bg-clip-text text-transparent leading-none">
              Tempora
            </h1>
          </div>

          {/* Desktop Search */}
          <div className="flex-1 max-w-sm hidden md:block">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm môn học, phòng, giảng viên..."
                className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-slate-100/80 border border-transparent focus:bg-white focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 focus:outline-none text-sm transition"
              />
            </div>
          </div>

          {/* Right actions */}
          <div className="flex items-center gap-1 sm:gap-2.5">
            {/* Mobile Search Toggle */}
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen((prev) => !prev);
                if (mobileSearchOpen) setSearch('');
              }}
              aria-label="Tìm kiếm"
              className={`md:hidden p-2 rounded-xl transition cursor-pointer ${
                mobileSearchOpen || search
                  ? 'bg-indigo-50 text-indigo-600'
                  : 'text-slate-500 active:bg-slate-100'
              }`}
            >
              {mobileSearchOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Search className="w-5 h-5" />
              )}
            </button>

            {deferredInstallPrompt && (
              <button
                type="button"
                onClick={handleInstallPWA}
                title="Cài đặt ứng dụng Tempora"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 sm:py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span className="hidden sm:inline">Cài app</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              title="Cài đặt thông báo đẩy & Mobile"
              className="relative p-2 rounded-xl text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition cursor-pointer"
            >
              <Bell className="w-5 h-5" />
              {pushSubscribed && (
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white absolute top-1.5 right-1.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => openCreateModal()}
              className="hidden md:inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-sm shadow-indigo-200 transition cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm lịch</span>
            </button>

            <div className="h-6 w-px bg-slate-200 hidden sm:block" />

            <div className="hidden md:flex items-center gap-1">
              <button
                type="button"
                onClick={() => setProfileOpen(true)}
                title="Đổi tên & Avatar"
                className="flex items-center gap-2 p-1 sm:pr-2.5 rounded-full hover:bg-slate-100 transition cursor-pointer"
              >
                <UserAvatar
                  fullName={user?.fullName}
                  color={user?.avatarColor}
                  preset={user?.avatarPreset}
                  size="sm"
                />
                <div className="hidden lg:block text-left leading-tight">
                  <p className="text-xs font-bold text-slate-800">
                    {user?.fullName}
                  </p>
                  <p className="text-[10px] text-slate-500">Đổi avatar</p>
                </div>
              </button>

              <button
                type="button"
                onClick={logout}
                title="Đăng xuất"
                className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Expandable Mobile Search Bar */}
        {mobileSearchOpen && (
          <div className="md:hidden px-3 pb-3 animate-sheet-up">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                autoFocus
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm môn học, phòng, giảng viên..."
                className="w-full pl-10 pr-3.5 py-2 rounded-xl bg-slate-100 border border-transparent focus:bg-white focus:border-indigo-400 focus:outline-none text-sm"
              />
            </div>
          </div>
        )}
      </header>

      {/* Mobile Horizontal Scrollable Category Chip Rail */}
      {viewMode !== 'overview' && (
        <div className="xl:hidden px-3 pt-2.5 pb-0.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setCategoryFilter('ALL')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition cursor-pointer inline-flex items-center gap-1.5 ${
              categoryFilter === 'ALL'
                ? 'bg-slate-900 text-white shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            Tất cả
          </button>
          {(Object.keys(CATEGORY_META) as ScheduleCategory[]).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition cursor-pointer inline-flex items-center gap-1.5 ${
                categoryFilter === cat
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              <span
                style={{
                  color:
                    categoryFilter === cat
                      ? '#ffffff'
                      : CATEGORY_META[cat].defaultColor,
                }}
              >
                <CategoryIcon category={cat} className="w-3 h-3" />
              </span>
              {CATEGORY_META[cat].label}
            </button>
          ))}
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-[1440px] w-full mx-auto px-3 sm:px-6 py-3 sm:py-5 flex-1 grid grid-cols-1 xl:grid-cols-[280px_1fr] gap-5">
        {/* Desktop Left Sidebar */}
        <aside className="hidden xl:block space-y-4">
          {/* Welcome + Stats Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs text-slate-400 font-medium">Xin chào,</p>
                <p className="text-sm font-bold text-slate-900 truncate max-w-[170px]">
                  {user?.fullName}
                </p>
              </div>
              <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700">
                {formatDateVN(new Date())}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="p-3 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 text-white shadow-xs">
                <p className="text-2xl font-extrabold leading-none">
                  {weeklyStats.totalSessions}
                </p>
                <p className="text-[11px] font-medium text-indigo-100 mt-1">
                  Buổi tuần này
                </p>
              </div>
              <div className="p-3 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-xs">
                <p className="text-2xl font-extrabold leading-none">
                  {weeklyStats.totalHours}h
                </p>
                <p className="text-[11px] font-medium text-sky-100 mt-1">
                  Tổng thời lượng
                </p>
              </div>
            </div>
          </div>

          {/* Category Filter */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2.5">
              Bộ lọc phân loại
            </h2>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setCategoryFilter('ALL')}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                  categoryFilter === 'ALL'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Sparkles className="w-3 h-3" />
                Tất cả
              </button>
              {(Object.keys(CATEGORY_META) as ScheduleCategory[]).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                    categoryFilter === cat
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  <span
                    style={{
                      color:
                        categoryFilter === cat
                          ? '#ffffff'
                          : CATEGORY_META[cat].defaultColor,
                    }}
                  >
                    <CategoryIcon category={cat} className="w-3 h-3" />
                  </span>
                  {CATEGORY_META[cat].label}
                </button>
              ))}
            </div>
          </div>

          {/* Today's Schedule */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Lịch hôm nay
              </h2>
              <span className="text-[11px] font-bold text-indigo-600">
                {todayItems.length} lịch
              </span>
            </div>

            {todayItems.length === 0 ? (
              <div className="py-6 text-center space-y-1">
                <p className="text-xs font-medium text-slate-400">
                  Hôm nay chưa có lịch nào.
                </p>
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="text-xs font-semibold text-indigo-600 hover:underline cursor-pointer"
                >
                  + Thêm lịch ngay
                </button>
              </div>
            ) : (
              <div className="space-y-2">
                {todayItems.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => openEditModal(item)}
                    className="w-full text-left p-2.5 rounded-xl border border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/30 transition cursor-pointer flex gap-2.5"
                  >
                    <div
                      style={{
                        backgroundColor: `${item.color}18`,
                        color: item.color,
                      }}
                      className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                    >
                      <CategoryIcon
                        category={item.category}
                        className="w-4 h-4"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-bold text-slate-800 truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 font-medium">
                        <Clock className="w-3 h-3 shrink-0 text-slate-400" />
                        {item.isAllDay
                          ? 'Cả ngày'
                          : `${item.startTime} – ${item.endTime}`}
                      </p>
                      {item.location && (
                        <p className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5 truncate">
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
        </aside>

        {/* Calendar / Mobile Overview Workspace */}
        <section
          className="space-y-3 md:space-y-4 min-w-0"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Pull-to-refresh indicator on Mobile */}
          {(pullDistance > 8 || refreshing) && (
            <div
              style={{
                height: refreshing ? 40 : Math.max(24, pullDistance),
              }}
              className="md:hidden flex items-center justify-center gap-2 text-xs font-semibold text-indigo-600 transition-all overflow-hidden"
            >
              <RefreshCw
                className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`}
              />
              <span>
                {refreshing
                  ? 'Đang làm mới lịch...'
                  : pullDistance >= 52
                    ? 'Thả để làm mới'
                    : 'Kéo xuống để làm mới'}
              </span>
            </div>
          )}
          {viewMode === 'overview' ? (
            /* Native Mobile Overview & Account Screen */
            <div className="space-y-4 animate-sheet-up">
              {/* User Hero Card */}
              <div className="bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-600 rounded-3xl p-5 text-white shadow-lg shadow-indigo-200/60">
                <div className="flex items-center gap-3.5">
                  <UserAvatar
                    fullName={user?.fullName}
                    color={user?.avatarColor}
                    preset={user?.avatarPreset}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-indigo-100">Xin chào,</p>
                    <p className="text-lg font-extrabold truncate leading-tight">
                      {user?.fullName}
                    </p>
                    <p className="text-[11px] text-indigo-100/80">
                      Hôm nay · {formatDateVN(new Date())}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 mt-4">
                  <div className="bg-white/15 backdrop-blur rounded-2xl p-3">
                    <p className="text-2xl font-extrabold leading-none">
                      {weeklyStats.totalSessions}
                    </p>
                    <p className="text-[11px] text-indigo-100 mt-1">
                      Buổi tuần này
                    </p>
                  </div>
                  <div className="bg-white/15 backdrop-blur rounded-2xl p-3">
                    <p className="text-2xl font-extrabold leading-none">
                      {weeklyStats.totalHours}h
                    </p>
                    <p className="text-[11px] text-indigo-100 mt-1">
                      Tổng thời lượng
                    </p>
                  </div>
                </div>
              </div>

              {/* Today's Agenda Card */}
              <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-sm">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-bold text-slate-900">
                    Lịch hôm nay
                  </h2>
                  <span className="text-xs font-bold text-indigo-600">
                    {todayItems.length} lịch
                  </span>
                </div>

                {todayItems.length === 0 ? (
                  <div className="py-6 text-center space-y-1.5">
                    <p className="text-xs text-slate-400">
                      Hôm nay bạn chưa có lịch nào.
                    </p>
                    <button
                      type="button"
                      onClick={() => openCreateModal()}
                      className="text-xs font-bold text-indigo-600 cursor-pointer"
                    >
                      + Thêm lịch ngay
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {todayItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openEditModal(item)}
                        className="w-full text-left p-3 rounded-xl bg-slate-50/70 border border-slate-100 active:scale-[0.99] transition flex items-center gap-3 cursor-pointer"
                      >
                        <div
                          style={{
                            backgroundColor: `${item.color}18`,
                            color: item.color,
                          }}
                          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        >
                          <CategoryIcon
                            category={item.category}
                            className="w-4 h-4"
                          />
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
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Settings Menu (App-like Settings List) */}
              <div className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-sm overflow-hidden">
                <button
                  type="button"
                  onClick={() => setProfileOpen(true)}
                  className="w-full px-4 py-3.5 flex items-center justify-between active:bg-slate-50 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                      <UserCog className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-slate-800">
                        Hồ sơ, Avatar & Đổi mật khẩu
                      </p>
                      <p className="text-xs text-slate-400">{user?.email}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={() => setNotifOpen(true)}
                  className="w-full px-4 py-3.5 flex items-center justify-between active:bg-slate-50 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <Bell className="w-4 h-4" />
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-bold text-slate-800">
                        Thông báo đẩy & Cài ứng dụng
                      </p>
                      <p className="text-xs text-slate-400">
                        {pushSubscribed
                          ? 'Đang bật thông báo đẩy'
                          : 'Chưa bật thông báo đẩy'}
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-slate-400" />
                </button>

                <button
                  type="button"
                  onClick={logout}
                  className="w-full px-4 py-3.5 flex items-center justify-between active:bg-rose-50 transition cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                      <LogOut className="w-4 h-4" />
                    </div>
                    <p className="text-sm font-bold text-rose-600">Đăng xuất</p>
                  </div>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Desktop Toolbar (hidden on mobile for Day & Week since MobileViews have native compact headers) */}
              <div
                className={`${
                  viewMode === 'month' ? 'flex' : 'hidden md:flex'
                } flex-wrap items-center justify-between gap-2`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    onClick={() => setAnchorDate(new Date())}
                    className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-indigo-300 hover:text-indigo-700 text-xs font-bold text-slate-700 shadow-2xs transition cursor-pointer shrink-0"
                  >
                    Hôm nay
                  </button>
                  <div className="flex items-center bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs shrink-0">
                    <button
                      type="button"
                      onClick={navigatePrev}
                      className="p-1.5 hover:bg-slate-50 text-slate-600 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={navigateNext}
                      className="p-1.5 hover:bg-slate-50 text-slate-600 border-l border-slate-200 cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <h2 className="text-sm sm:text-lg font-extrabold text-slate-900 ml-0.5 truncate">
                    {rangeLabel}
                  </h2>
                </div>

                <div className="hidden md:flex items-center gap-2">
                  <div className="flex bg-slate-200/70 p-1 rounded-xl">
                    <button
                      type="button"
                      onClick={() => setViewMode('day')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                        viewMode === 'day'
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <CalendarDays className="w-3.5 h-3.5" />
                      Ngày
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('week')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                        viewMode === 'week'
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <CalendarRange className="w-3.5 h-3.5" />
                      Tuần
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('month')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer inline-flex items-center gap-1.5 ${
                        viewMode === 'month'
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <Calendar className="w-3.5 h-3.5" />
                      Tháng
                    </button>
                  </div>
                </div>
              </div>

              {/* Calendar View */}
              {loading && items.length === 0 ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-3.5 animate-pulse"
                    >
                      <div className="w-12 h-10 rounded-xl bg-slate-200/80 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <div className="h-4 w-2/3 bg-slate-200/80 rounded-lg" />
                        <div className="h-3 w-1/3 bg-slate-100 rounded-lg" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div
                  key={`${viewMode}-${slideKey}`}
                  className={
                    slideDir === 'next'
                      ? 'animate-slide-next'
                      : slideDir === 'prev'
                        ? 'animate-slide-prev'
                        : undefined
                  }
                >
                  {viewMode === 'day' ? (
                <>
                  <div className="md:hidden">
                    <MobileDayAgenda
                      selectedDate={anchorDate}
                      onChangeDate={setAnchorDate}
                      items={items}
                      onSelectSlot={(date, startTime, endTime) =>
                        openCreateModal({
                          isRecurring: true,
                          dayOfWeek: date.getDay(),
                          date: formatDateISO(date),
                          startTime,
                          endTime,
                        })
                      }
                      onSelectItem={openEditModal}
                    />
                  </div>
                  <div className="hidden md:block">
                    <DayView
                      selectedDate={anchorDate}
                      onChangeDate={setAnchorDate}
                      items={items}
                      onSelectSlot={(date, startTime, endTime) =>
                        openCreateModal({
                          isRecurring: true,
                          dayOfWeek: date.getDay(),
                          date: formatDateISO(date),
                          startTime,
                          endTime,
                        })
                      }
                      onSelectItem={openEditModal}
                    />
                  </div>
                </>
              ) : viewMode === 'week' ? (
                <>
                  <div className="md:hidden">
                    <MobileWeekAgenda
                      weekDates={weekDates}
                      items={items}
                      onPrevWeek={navigatePrev}
                      onNextWeek={navigateNext}
                      onToday={() => setAnchorDate(new Date())}
                      onSelectDate={(date) =>
                        openCreateModal({
                          isRecurring: true,
                          dayOfWeek: date.getDay(),
                          date: formatDateISO(date),
                          startTime: '08:00',
                          endTime: '10:00',
                        })
                      }
                      onSelectItem={openEditModal}
                    />
                  </div>
                  <div className="hidden md:block">
                    <WeekView
                      weekDates={weekDates}
                      items={items}
                      onSelectSlot={(date, startTime, endTime) =>
                        openCreateModal({
                          isRecurring: true,
                          dayOfWeek: date.getDay(),
                          date: formatDateISO(date),
                          startTime,
                          endTime,
                        })
                      }
                      onSelectItem={openEditModal}
                      onDropItem={handleDropItem}
                    />
                  </div>
                </>
              ) : (
                <MonthView
                  anchorDate={anchorDate}
                  items={items}
                  onSelectDate={(date) =>
                    openCreateModal({
                      isRecurring: false,
                      dayOfWeek: date.getDay(),
                      date: formatDateISO(date),
                      startTime: '08:00',
                      endTime: '10:00',
                    })
                  }
                    onSelectItem={openEditModal}
                  />
                )}
                </div>
              )}
            </>
          )}
        </section>
      </main>

      {/* Native Mobile Bottom Tab Bar */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/92 backdrop-blur-xl border-t border-slate-200/90 px-2 pt-1.5 pb-safe flex items-center justify-around shadow-[0_-4px_20px_rgba(15,23,42,0.06)]">
        <button
          type="button"
          onClick={() => switchTab('day')}
          className={`min-w-[48px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-bold transition active:scale-95 cursor-pointer ${
            viewMode === 'day' ? 'text-indigo-600' : 'text-slate-400'
          }`}
        >
          <CalendarDays className="w-5 h-5" />
          <span>Ngày</span>
        </button>
        <button
          type="button"
          onClick={() => switchTab('week')}
          className={`min-w-[48px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-bold transition active:scale-95 cursor-pointer ${
            viewMode === 'week' ? 'text-indigo-600' : 'text-slate-400'
          }`}
        >
          <CalendarRange className="w-5 h-5" />
          <span>Tuần</span>
        </button>
        <button
          type="button"
          onClick={() => openCreateModal()}
          className="flex items-center justify-center w-13 h-13 -mt-6 rounded-2xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/35 ring-4 ring-white cursor-pointer active:scale-95 transition"
          aria-label="Thêm lịch mới"
        >
          <Plus className="w-6 h-6" />
        </button>
        <button
          type="button"
          onClick={() => switchTab('month')}
          className={`min-w-[48px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-bold transition active:scale-95 cursor-pointer ${
            viewMode === 'month' ? 'text-indigo-600' : 'text-slate-400'
          }`}
        >
          <Calendar className="w-5 h-5" />
          <span>Tháng</span>
        </button>
        <button
          type="button"
          onClick={() => switchTab('overview')}
          className={`min-w-[48px] min-h-[44px] flex flex-col items-center justify-center gap-0.5 px-2.5 py-1 rounded-xl text-[11px] font-bold transition active:scale-95 cursor-pointer ${
            viewMode === 'overview' ? 'text-indigo-600' : 'text-slate-400'
          }`}
        >
          <LayoutGrid className="w-5 h-5" />
          <span>Cá nhân</span>
        </button>
      </nav>

      {/* Modals */}
      <ScheduleModal
        open={modalOpen}
        editingItem={editingItem}
        defaults={modalDefaults}
        onClose={() => setModalOpen(false)}
        onSaved={() => {
          showToast(
            'success',
            editingItem ? 'Đã cập nhật lịch' : 'Đã thêm lịch mới vào TKB',
          );
          fetchSchedules();
        }}
        onDeleted={() => {
          showToast('success', 'Đã xóa lịch khỏi TKB');
          fetchSchedules();
        }}
      />

      <ProfileModal
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onSaved={() => showToast('success', 'Đã cập nhật hồ sơ & avatar!')}
      />

      <NotificationModal
        open={notifOpen}
        canInstallPWA={Boolean(deferredInstallPrompt)}
        onInstallPWA={handleInstallPWA}
        onClose={() => setNotifOpen(false)}
        onStatusChange={setPushSubscribed}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-24 md:bottom-5 right-4 left-4 md:left-auto z-50 px-4 py-2.5 rounded-2xl shadow-lg text-sm font-semibold text-white text-center md:text-left ${
            toast.type === 'success' ? 'bg-emerald-600' : 'bg-rose-600'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}
