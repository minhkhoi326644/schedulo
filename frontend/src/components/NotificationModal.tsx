import { useEffect, useState } from 'react';
import {
  Bell,
  BellOff,
  CheckCircle2,
  Download,
  Send,
  Smartphone,
  X,
} from 'lucide-react';
import { ApiError, notificationApi } from '../lib/api';
import {
  disableWebPush,
  enableWebPush,
  getCurrentPushSubscription,
  isIOSDevice,
  isPushSupported,
  isStandalonePWA,
} from '../lib/push';

interface NotificationModalProps {
  open: boolean;
  canInstallPWA: boolean;
  onInstallPWA: () => void;
  onClose: () => void;
  onStatusChange: (subscribed: boolean) => void;
}

export function NotificationModal({
  open,
  canInstallPWA,
  onInstallPWA,
  onClose,
  onStatusChange,
}: NotificationModalProps) {
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [deviceSubscribed, setDeviceSubscribed] = useState(false);
  const [deviceCount, setDeviceCount] = useState(0);
  const [message, setMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const supported = isPushSupported();
  const isIOS = isIOSDevice();
  const isStandalone = isStandalonePWA();

  const refreshStatus = async () => {
    try {
      const [localSub, serverStatus] = await Promise.all([
        getCurrentPushSubscription(),
        notificationApi.status(),
      ]);
      const isSub = Boolean(localSub);
      setDeviceSubscribed(isSub);
      setDeviceCount(serverStatus.deviceCount);
      onStatusChange(isSub || serverStatus.subscribed);
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (open) {
      setMessage(null);
      refreshStatus();
    }
  }, [open]);

  if (!open) return null;

  const handleTogglePush = async () => {
    setLoading(true);
    setMessage(null);
    try {
      if (deviceSubscribed) {
        const res = await disableWebPush();
        setDeviceSubscribed(false);
        setDeviceCount(res.deviceCount);
        onStatusChange(res.subscribed);
        setMessage({
          type: 'success',
          text: 'Đã tắt thông báo đẩy trên thiết bị này.',
        });
      } else {
        const res = await enableWebPush();
        setDeviceSubscribed(true);
        setDeviceCount(res.deviceCount);
        onStatusChange(true);
        setMessage({
          type: 'success',
          text: 'Đã bật thông báo đẩy thành công! Hãy bấm "Gửi thử" để kiểm tra.',
        });
      }
    } catch (err) {
      setMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Không thể thay đổi trạng thái thông báo.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSendTest = async () => {
    setTesting(true);
    setMessage(null);
    try {
      const res = await notificationApi.sendTest();
      setMessage({
        type: 'success',
        text: `Đã gửi thông báo thử tới ${res.sent}/${res.totalDevices} thiết bị!`,
      });
    } catch (err) {
      setMessage({
        type: 'error',
        text:
          err instanceof ApiError
            ? err.message
            : 'Gửi thông báo thử thất bại.',
      });
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
      <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl shadow-2xl border-t sm:border border-slate-200 overflow-hidden max-h-[90dvh] flex flex-col animate-sheet-up pb-safe">
        <div className="sm:hidden flex justify-center pt-2.5 pb-1 bg-slate-50/70">
          <div className="w-10 h-1 rounded-full bg-slate-300" />
        </div>
        <div className="flex items-center justify-between px-5 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </div>
            <h2 className="text-base font-bold text-slate-900">
              Thông báo & Ứng dụng Mobile
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {message && (
            <div
              className={`p-3 rounded-xl text-xs font-medium border ${
                message.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {message.text}
            </div>
          )}

          {/* Web Push Section */}
          <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/60 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  Thông báo đẩy (Web Push)
                  {deviceSubscribed && (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  )}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                  Nhận nhắc lịch tự động trước giờ học & làm việc ngay cả khi đã
                  đóng trình duyệt.
                </p>
              </div>
            </div>

            {deviceCount > 0 && (
              <p className="text-[11px] font-semibold text-indigo-600">
                Đang bật trên {deviceCount} thiết bị
              </p>
            )}

            {!supported ? (
              <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800">
                {isIOS && !isStandalone
                  ? 'Trên iPhone/iPad: Hãy mở bằng Safari → nhấn nút Chia sẻ → "Thêm vào Màn hình chính", sau đó mở app từ màn hình chính để bật thông báo đẩy.'
                  : 'Trình duyệt hiện tại chưa hỗ trợ Web Push Notification.'}
              </div>
            ) : (
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleTogglePush}
                  className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    deviceSubscribed
                      ? 'bg-rose-50 text-rose-600 hover:bg-rose-100 border border-rose-200'
                      : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-xs'
                  }`}
                >
                  {deviceSubscribed ? (
                    <>
                      <BellOff className="w-3.5 h-3.5" />
                      {loading ? 'Đang xử lý...' : 'Tắt trên máy này'}
                    </>
                  ) : (
                    <>
                      <Bell className="w-3.5 h-3.5" />
                      {loading ? 'Đang bật...' : 'Bật thông báo đẩy'}
                    </>
                  )}
                </button>

                {deviceSubscribed && (
                  <button
                    type="button"
                    disabled={testing}
                    onClick={handleSendTest}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-white border border-slate-200 text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {testing ? 'Đang gửi...' : 'Gửi thử'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Install PWA on Mobile Section */}
          <div className="p-4 rounded-2xl border border-indigo-100 bg-indigo-50/40 space-y-2.5">
            <div className="flex items-center gap-2 text-indigo-900">
              <Smartphone className="w-4 h-4 text-indigo-600" />
              <h3 className="text-sm font-bold">Cài đặt lên điện thoại (PWA)</h3>
            </div>
            {isStandalone ? (
              <p className="text-xs text-emerald-700 font-medium">
                Bạn đang dùng Tempora ở chế độ ứng dụng cài đặt!
              </p>
            ) : canInstallPWA ? (
              <>
                <p className="text-xs text-slate-600">
                  Cài Tempora ra màn hình chính để mở nhanh toàn màn hình như
                  ứng dụng gốc.
                </p>
                <button
                  type="button"
                  onClick={onInstallPWA}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shadow-xs transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Cài đặt Tempora ngay
                </button>
              </>
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed">
                <strong>Android (Chrome):</strong> Nhấn menu ⋮ →{' '}
                <em>Cài đặt ứng dụng</em>.
                <br />
                <strong>iPhone (Safari):</strong> Nhấn biểu tượng Chia sẻ →{' '}
                <em>Thêm vào Màn hình chính</em>.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
