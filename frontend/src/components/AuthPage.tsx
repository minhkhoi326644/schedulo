import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ApiError, authApi } from '../lib/api';
import { BrandLogo } from './UserAvatar';

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<AuthMode>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Forgot password states
  const [forgotStep, setForgotStep] = useState<'email' | 'otp'>('email');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');

  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setSuccessMsg('');
    setDevOtpHint('');
    if (next === 'forgot') {
      setForgotStep('email');
      setOtp('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (mode === 'register') {
      if (!fullName.trim()) {
        setError('Vui lòng nhập họ và tên');
        return;
      }
      if (password.length < 6) {
        setError('Mật khẩu phải có ít nhất 6 ký tự');
        return;
      }
      if (password !== confirmPassword) {
        setError('Mật khẩu nhập lại không khớp');
        return;
      }
    }

    if (mode === 'forgot') {
      setSubmitting(true);
      try {
        if (forgotStep === 'email') {
          const res = await authApi.forgotPassword(email.trim());
          setSuccessMsg(res.message);
          if (res.devOtp) {
            setDevOtpHint(res.devOtp);
          }
          setForgotStep('otp');
        } else {
          if (otp.trim().length !== 6) {
            setError('Mã OTP phải gồm đúng 6 chữ số');
            setSubmitting(false);
            return;
          }
          if (newPassword.length < 6) {
            setError('Mật khẩu mới phải có ít nhất 6 ký tự');
            setSubmitting(false);
            return;
          }
          if (newPassword !== confirmNewPassword) {
            setError('Mật khẩu nhập lại không khớp');
            setSubmitting(false);
            return;
          }
          const res = await authApi.resetPassword({
            email: email.trim(),
            otp: otp.trim(),
            newPassword,
          });
          setMode('login');
          setPassword('');
          setDevOtpHint('');
          setSuccessMsg(res.message);
        }
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : 'Không thể kết nối tới máy chủ. Vui lòng thử lại.',
        );
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(fullName.trim(), email.trim(), password);
      }
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Không thể kết nối tới máy chủ. Vui lòng thử lại.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-white md:bg-gradient-to-br md:from-indigo-50 md:via-white md:to-sky-100/70 flex flex-col md:flex-row items-stretch md:items-center justify-center md:p-4 pt-safe pb-safe">
      <div className="w-full md:max-w-4xl flex-1 md:flex-none grid grid-cols-1 md:grid-cols-2 bg-white md:rounded-3xl md:shadow-2xl md:shadow-indigo-200/50 md:border md:border-slate-200/80 overflow-hidden">
        {/* Desktop-only Left Branding Panel */}
        <div className="hidden md:flex bg-gradient-to-br from-indigo-600 via-violet-600 to-sky-600 text-white p-10 flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-16 -top-16 w-52 h-52 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -left-12 -bottom-12 w-44 h-44 rounded-full bg-sky-300/20 blur-2xl pointer-events-none" />

          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-8">
              <BrandLogo size="lg" />
              <h1 className="text-2xl font-extrabold tracking-tight">
                Tempora
              </h1>
            </div>

            <h2 className="text-2xl font-bold leading-snug mb-3.5">
              Sắp xếp lịch học & công việc khoa học mỗi ngày.
            </h2>
            <p className="text-indigo-100/90 text-sm leading-relaxed mb-8">
              Lên kế hoạch theo tuần và tháng trực quan, chủ động kiểm soát thời
              gian và không bỏ lỡ bất kỳ lịch trình quan trọng nào.
            </p>

            <ul className="space-y-3.5 text-sm text-indigo-50">
              <li className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4 text-white" />
                </div>
                <span>Quản lý thời khóa biểu tuần & lịch tháng linh hoạt</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-4 h-4 text-white" />
                </div>
                <span>Tự động cảnh báo khi khung giờ bị trùng lặp</span>
              </li>
              <li className="flex items-center gap-3">
                <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4 text-white" />
                </div>
                <span>Kéo thả đổi lịch nhanh, phân loại theo màu sắc</span>
              </li>
            </ul>
          </div>

          <p className="relative z-10 text-xs text-indigo-100/75 mt-8">
            © 2026 Tempora — Đồng hành cùng lịch trình của bạn
          </p>
        </div>

        {/* Right Form Panel (Full-bleed native mobile app auth screen on < md) */}
        <div className="px-6 py-8 sm:p-10 flex flex-col justify-center">
          {/* Compact Native Mobile App Header */}
          <div className="md:hidden flex flex-col items-center text-center mb-7">
            <BrandLogo size="lg" />
            <h1 className="text-2xl font-extrabold tracking-tight bg-gradient-to-r from-indigo-700 via-indigo-600 to-sky-600 bg-clip-text text-transparent mt-3">
              Tempora
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Sắp xếp lịch học & công việc khoa học mỗi ngày
            </p>
          </div>

          {mode !== 'forgot' ? (
            <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex-1 py-2 text-sm font-semibold rounded-lg transition cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-indigo-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Đăng ký
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => switchMode('login')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 mb-5 self-start cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Quay lại đăng nhập
            </button>
          )}

          <h3 className="text-xl font-extrabold text-slate-900 mb-1">
            {mode === 'login'
              ? 'Chào mừng trở lại!'
              : mode === 'register'
                ? 'Tạo tài khoản mới'
                : 'Khôi phục mật khẩu'}
          </h3>
          <p className="text-sm text-slate-500 mb-5">
            {mode === 'login'
              ? 'Đăng nhập để xem và chỉnh sửa thời khóa biểu của bạn.'
              : mode === 'register'
                ? 'Điền thông tin bên dưới để bắt đầu xếp lịch ngay.'
                : forgotStep === 'email'
                  ? 'Nhập email đã đăng ký để nhận mã xác nhận 6 số.'
                  : `Nhập mã OTP 6 số vừa gửi tới ${email} và đặt mật khẩu mới.`}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
              {successMsg}
              {devOtpHint && (
                <div className="mt-1.5 font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-lg inline-block">
                  Mã OTP (Dev): {devOtpHint}
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Họ và tên
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>
            )}

            {/* Email field */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  disabled={mode === 'forgot' && forgotStep === 'otp'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ban@example.com"
                  className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm disabled:bg-slate-50 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                />
              </div>
            </div>

            {mode !== 'forgot' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-slate-700">
                    Mật khẩu
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 hover:underline cursor-pointer"
                    >
                      Quên mật khẩu?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>
            )}

            {mode === 'register' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Nhập lại mật khẩu
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                  />
                </div>
              </div>
            )}

            {mode === 'forgot' && forgotStep === 'otp' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Mã xác nhận (6 chữ số)
                  </label>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otp}
                      onChange={(e) =>
                        setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="123456"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Mật khẩu mới
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Tối thiểu 6 ký tự"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">
                    Nhập lại mật khẩu mới
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 disabled:opacity-60 text-white font-semibold text-sm shadow-sm shadow-indigo-200 transition cursor-pointer mt-2"
            >
              {submitting
                ? 'Đang xử lý...'
                : mode === 'login'
                  ? 'Đăng nhập'
                  : mode === 'register'
                    ? 'Đăng ký tài khoản'
                    : forgotStep === 'email'
                      ? 'Gửi mã xác nhận (OTP)'
                      : 'Đặt lại mật khẩu'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
