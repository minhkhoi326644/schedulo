import { ScheduleItem, SchedulePayload, User } from '../types';

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';
const TOKEN_KEY = 'schedulo_token';

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  statusCode: number;
  errorCode?: string;
  details?: { conflicts?: ScheduleItem[] };

  constructor(
    message: string,
    statusCode: number,
    errorCode?: string,
    details?: { conflicts?: ScheduleItem[] },
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.details = details;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  const json = await res.json().catch(() => null);

  if (!res.ok) {
    const rawMsg = json?.message;
    const msg = Array.isArray(rawMsg)
      ? rawMsg.join(', ')
      : rawMsg || 'Có lỗi xảy ra, vui lòng thử lại';
    throw new ApiError(msg, res.status, json?.errorCode, json?.details);
  }

  return (json?.data ?? json) as T;
}

export const authApi = {
  register(payload: { fullName: string; email: string; password: string }) {
    return request<{ user: User; accessToken: string }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  login(payload: { email: string; password: string }) {
    return request<{ user: User; accessToken: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  me() {
    return request<User>('/auth/me');
  },
  updateProfile(payload: {
    fullName?: string;
    avatarColor?: string;
    avatarPreset?: string;
  }) {
    return request<User>('/auth/me', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  forgotPassword(email: string) {
    return request<{ sent: boolean; message: string; devOtp?: string }>(
      '/auth/forgot-password',
      {
        method: 'POST',
        body: JSON.stringify({ email }),
      },
    );
  },
  resetPassword(payload: { email: string; otp: string; newPassword: string }) {
    return request<{ reset: boolean; message: string }>(
      '/auth/reset-password',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },
  changePassword(payload: { currentPassword: string; newPassword: string }) {
    return request<{ changed: boolean; message: string }>(
      '/auth/change-password',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },
};

export const scheduleApi = {
  list(params?: { category?: string; search?: string }) {
    const q = new URLSearchParams();
    if (params?.category) q.set('category', params.category);
    if (params?.search) q.set('search', params.search);
    const qs = q.toString();
    return request<ScheduleItem[]>(`/schedules${qs ? `?${qs}` : ''}`);
  },
  checkConflict(payload: {
    isRecurring: boolean;
    recurrenceType?: 'NONE' | 'WEEKLY' | 'YEARLY';
    isAllDay?: boolean;
    dayOfWeek?: number;
    date?: string;
    startDate?: string;
    endDate?: string;
    startTime?: string;
    endTime?: string;
    excludeId?: string;
  }) {
    return request<{ hasConflict: boolean; conflicts: ScheduleItem[] }>(
      '/schedules/check-conflict',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },
  create(payload: SchedulePayload) {
    return request<ScheduleItem>('/schedules', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  update(id: string, payload: Partial<SchedulePayload>) {
    return request<ScheduleItem>(`/schedules/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },
  remove(id: string) {
    return request<{ deleted: boolean; id: string }>(`/schedules/${id}`, {
      method: 'DELETE',
    });
  },
};

export const notificationApi = {
  getVapidKey() {
    return request<{ enabled: boolean; publicKey: string }>(
      '/notifications/vapid-public-key',
    );
  },
  status() {
    return request<{
      enabled: boolean;
      subscribed: boolean;
      deviceCount: number;
    }>('/notifications/status');
  },
  subscribe(payload: {
    endpoint: string;
    keys: { p256dh: string; auth: string };
    timezoneOffsetMinutes: number;
    userAgent: string;
  }) {
    return request<{ subscribed: boolean; deviceCount: number }>(
      '/notifications/subscribe',
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  },
  unsubscribe(endpoint: string) {
    return request<{ subscribed: boolean; deviceCount: number }>(
      '/notifications/unsubscribe',
      {
        method: 'POST',
        body: JSON.stringify({ endpoint }),
      },
    );
  },
  sendTest() {
    return request<{ sent: number; totalDevices: number }>(
      '/notifications/test',
      {
        method: 'POST',
      },
    );
  },
};
