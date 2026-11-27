import React, { useEffect, useState } from 'react';
import { Check, Lock, User as UserIcon, X } from 'lucide-react';
import { COLOR_PALETTE } from '../types';
import { useAuth } from '../context/AuthContext';
import { ApiError, authApi } from '../lib/api';
import {
  AVATAR_GRADIENTS,
  AVATAR_PRESETS,
  IMAGE_AVATARS,
  UserAvatar,
} from './UserAvatar';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  onSaved: () => void;
}

export function ProfileModal({ open, onClose, onSaved }: ProfileModalProps) {
  const { user, refreshUser } = useAuth();
  const [tab, setTab] = useState<'profile' | 'password'>('profile');

  // Profile fields
  const [fullName, setFullName] = useState('');
  const [avatarColor, setAvatarColor] = useState('#4f46e5');
  const [avatarPreset, setAvatarPreset] = useState('img-astronaut');

  // Password fields
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!open || !user) return;
    setTab('profile');
    setFullName(user.fullName);
    setAvatarColor(user.avatarColor || '#4f46e5');
    setAvatarPreset(user.avatarPreset || 'img-astronaut');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmNewPassword('');
    setError('');
    setSuccess('');
  }, [open, user]);

  if (!open || !user) return null;

  const isImageAvatar = IMAGE_AVATARS.some((a) => a.id === avatarPreset);

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      setError('Vui lòng nhập họ tên');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await authApi.updateProfile({
        fullName: fullName.trim(),
        avatarColor,
        avatarPreset,
      });
      await refreshUser();
      onSaved();
      onClose();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Không thể cập nhật hồ sơ',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (newPassword.length < 6) {
      setError('Mật khẩu mới phải có ít nhất 6 ký tự');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setError('Mật khẩu nhập lại không khớp');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      setSuccess(res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Không thể đổi mật khẩu',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl border-t sm:border border-slate-200 overflow-hidden max-h-[92dvh] flex flex-col animate-sheet-up">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">
            Tài khoản cá nhân
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => {
                setTab('profile');
                setError('');
                setSuccess('');
              }}
              className={`py-1.5 text-xs font-bold rounded-lg transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                tab === 'profile'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" />
              Hồ sơ & Avatar
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('password');
                setError('');
                setSuccess('');
              }}
              className={`py-1.5 text-xs font-bold rounded-lg transition cursor-pointer inline-flex items-center justify-center gap-1.5 ${
                tab === 'password'
                  ? 'bg-white text-indigo-700 shadow-xs'
                  : 'text-slate-600'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              Đổi mật khẩu
            </button>
          </div>
        </div>

        {tab === 'profile' ? (
          <form
            onSubmit={handleProfileSubmit}
            className="p-6 space-y-5 overflow-y-auto flex-1"
          >
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {error}
              </div>
            )}

            {/* Live Preview */}
            <div className="flex flex-col items-center gap-2 py-1">
              <UserAvatar
                fullName={fullName || user.fullName}
                color={avatarColor}
                preset={avatarPreset}
                size="lg"
              />
              <p className="text-sm font-bold text-slate-900">
                {fullName || user.fullName}
              </p>
              <p className="text-xs text-slate-500">{user.email}</p>
            </div>

            {/* Display Name */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Tên hiển thị
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* 3D & Art Image Avatars */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Avatar 3D & Nghệ thuật
              </label>
              <div className="grid grid-cols-5 gap-2.5">
                {IMAGE_AVATARS.map((a) => {
                  const active = avatarPreset === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setAvatarPreset(a.id)}
                      title={a.label}
                      className={`flex flex-col items-center gap-1 p-1.5 rounded-xl border transition cursor-pointer ${
                        active
                          ? 'border-indigo-600 bg-indigo-50/70 shadow-xs'
                          : 'border-slate-200 hover:border-indigo-300'
                      }`}
                    >
                      <img
                        src={a.src}
                        alt={a.label}
                        className="w-11 h-11 rounded-full object-cover shadow-2xs"
                      />
                      <span className="text-[10px] font-semibold text-slate-600 truncate w-full text-center">
                        {a.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Icon / Initials Presets */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">
                Hoặc chọn biểu tượng tối giản
              </label>
              <div className="grid grid-cols-3 gap-2">
                {AVATAR_PRESETS.map((p) => {
                  const active = avatarPreset === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setAvatarPreset(p.id)}
                      className={`flex items-center gap-2 px-2.5 py-2 rounded-xl border text-xs font-medium transition cursor-pointer ${
                        active
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 shadow-xs'
                          : 'border-slate-200 hover:border-slate-300 text-slate-600'
                      }`}
                    >
                      {'Icon' in p ? (
                        <p.Icon className="w-4 h-4 shrink-0" />
                      ) : (
                        <span className="w-4 h-4 rounded-full bg-slate-200 text-[10px] font-bold flex items-center justify-center shrink-0">
                          Aa
                        </span>
                      )}
                      <span className="truncate">{p.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {!isImageAvatar && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Màu nền Avatar
                </label>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {COLOR_PALETTE.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAvatarColor(c)}
                      style={{ background: AVATAR_GRADIENTS[c] || c }}
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-white transition cursor-pointer ${
                        avatarColor === c
                          ? 'ring-2 ring-offset-2 ring-slate-900 scale-110'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                    >
                      {avatarColor === c && <Check className="w-4 h-4" />}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white shadow-xs transition cursor-pointer"
              >
                {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handlePasswordSubmit} className="p-6 space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
                {error}
              </div>
            )}
            {success && (
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                {success}
              </div>
            )}

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Mật khẩu hiện tại
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Mật khẩu mới
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Nhập lại mật khẩu mới
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl text-sm font-medium bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white shadow-xs transition cursor-pointer"
              >
                {submitting ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
