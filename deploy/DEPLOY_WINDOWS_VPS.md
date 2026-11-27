# Hướng dẫn Deploy Tempora lên VPS Windows

Tên miền mục tiêu: **`https://tempora.mkhoi207.io.vn`**

> Ở chế độ production, **NestJS tự phục vụ cả API (`/api/v1`) lẫn giao diện React (`frontend/dist`)** trên cùng 1 cổng (mặc định mẫu bên dưới là `4100` — bạn có thể đổi sang cổng trống bất kỳ trong `.env`). Bạn chỉ cần chạy **1 tiến trình Node.js** duy nhất qua PM2 và trỏ **IIS** (hoặc Caddy / Cloudflare Tunnel) vào cổng đó.

---

## Bước 1: Trỏ tên miền về VPS Windows

Vào trang quản lý DNS của domain `mkhoi207.io.vn` và tạo bản ghi:

| Type | Name | Content / Value | Proxy (nếu dùng Cloudflare) |
| :--- | :--- | :--- | :--- |
| `A` | `tempora` | `<IP_PUBLIC_CUA_VPS>` | DNS only (mây xám) nếu dùng Caddy SSL |

---

## Bước 2: Cài môi trường trên VPS Windows

Mở **PowerShell (Run as Administrator)** trên VPS:

1. Cài **Node.js 22 LTS** và **Git**:
   - Tải tại https://nodejs.org và https://git-scm.com (hoặc `winget install OpenJS.NodeJS.LTS Git.Git`).
2. Cài **PM2** (chạy ngầm và tự restart khi crash):
   ```powershell
   npm install -g pm2
   ```
3. Mở Firewall cổng `80` và `443` (nếu dùng Caddy trực tiếp):
   ```powershell
   New-NetFirewallRule -DisplayName "HTTP 80" -Direction Inbound -Protocol TCP -LocalPort 80 -Action Allow
   New-NetFirewallRule -DisplayName "HTTPS 443" -Direction Inbound -Protocol TCP -LocalPort 443 -Action Allow
   ```

---

## Bước 3: Tải code, cấu hình `.env` và Build

```powershell
cd C:\
git clone <URL_REPO_CUA_BAN> tempora
cd C:\tempora

# Cài dependencies Backend & Frontend
npm install
npm --prefix frontend install
```

Tạo file `C:\tempora\.env` (copy từ `.env.example` và điền thông tin thật, đổi `NODE_ENV=production`):

```env
PORT=4100
NODE_ENV=production
FRONTEND_URL=https://tempora.mkhoi207.io.vn

MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>/Schedulo?retryWrites=true&w=majority

JWT_ACCESS_SECRET=<chuoi_bi_mat_manh_32_ky_tu_tro_len>
JWT_ACCESS_EXPIRATION=7d

VAPID_SUBJECT=mailto:admin@mkhoi207.io.vn
VAPID_PUBLIC_KEY=<vapid_public_key>
VAPID_PRIVATE_KEY=<vapid_private_key>

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=tranleminhkhoi1510@gmail.com
SMTP_PASS=<app_password_16_ky_tu>
SMTP_FROM="Tempora <tranleminhkhoi1510@gmail.com>"
```

*(Nhớ vào MongoDB Atlas → **Network Access** → thêm IP của VPS Windows hoặc `0.0.0.0/0` để VPS kết nối được DB!)*

Build cả Backend + Frontend:

```powershell
npm run build:all
```

---

## Bước 4: Chạy ngầm bằng PM2

```powershell
pm2 start ecosystem.config.cjs
pm2 save
pm2 status
```

Kiểm tra nhanh trên VPS: mở `http://localhost:4100` — giao diện **Tempora** sẽ hiện ra ngay.

---

## Bước 5: Bật HTTPS cho `https://tempora.mkhoi207.io.vn`

> **Bắt buộc HTTPS** để cài đặt app PWA trên điện thoại và nhận thông báo đẩy Web Push.

### Cách A: Dùng **IIS** (nếu VPS Windows đang chạy sẵn IIS)

1. **Cài 2 extension chuẩn cho IIS** (chỉ cần cài 1 lần duy nhất trên VPS):
   - **URL Rewrite 2.1**: https://www.iis.net/downloads/microsoft/url-rewrite
   - **Application Request Routing (ARR) 3.0**: https://www.iis.net/downloads/microsoft/application-request-routing
2. **Bật Reverse Proxy trong IIS Manager**:
   - Mở **IIS Manager** → bấm vào **tên máy chủ (Server root)** ở cột trái → mở **Application Request Routing Cache** → cột phải chọn **Server Proxy Settings...** → tích **Enable proxy** → bấm **Apply**.
   - *(Tuỳ chọn nếu dùng `HTTP_X_FORWARDED_PROTO`)*: bấm vào Server root → **URL Rewrite** → **View Server Variables...** → **Add...** → nhập `HTTP_X_FORWARDED_PROTO`. *(Nếu không muốn cấu hình bước này, có thể xóa khối `<serverVariables>` trong `web.config`.)*
3. **Tạo Site `tempora` trên IIS**:
   - Tạo thư mục `C:\inetpub\wwwroot\tempora` và copy file `deploy\web.config` vào trong đó.
   - Trong IIS Manager → chuột phải **Sites** → **Add Website...**:
     - Site name: `tempora`
     - Physical path: `C:\inetpub\wwwroot\tempora`
     - Type: `http`, Port: `80`, Host name: `tempora.mkhoi207.io.vn`
4. **Cấp SSL HTTPS miễn phí tự động trên IIS bằng `win-acme`**:
   - Tải **win-acme** tại https://www.win-acme.com/ → giải nén → chạy `wacs.exe` (Run as Administrator).
   - Chọn `N` (Create certificate) → chọn site `tempora` (`tempora.mkhoi207.io.vn`) → `win-acme` sẽ tự xin chứng chỉ Let's Encrypt, tự gắn binding cổng `443` vào IIS và tự tạo Windows Scheduled Task gia hạn mỗi 60 ngày.
   - Sau khi có HTTPS, mở `C:\inetpub\wwwroot\tempora\web.config` và bỏ comment ở rule `Redirect to HTTPS`.

### Cách B: Dùng **Caddy** (nếu VPS không dùng IIS)
1. Tải `caddy.exe` cho Windows tại https://caddyserver.com/download và đặt vào `C:\caddy\caddy.exe`.
2. Copy file `deploy\Caddyfile` vào `C:\caddy\Caddyfile`.
3. Chạy Caddy (tự xin & gia hạn chứng chỉ SSL Let's Encrypt):
   ```powershell
   C:\caddy\caddy.exe run --config C:\caddy\Caddyfile
   ```
   *(Hoặc chạy Caddy bằng PM2: `pm2 start C:\caddy\caddy.exe --name caddy -- run --config C:\caddy\Caddyfile` rồi `pm2 save`.)*

### Cách B: Dùng **Cloudflare Tunnel** (không cần mở port 80/443 trên VPS)
1. Cài `cloudflared` trên VPS Windows.
2. Tạo Tunnel trên Cloudflare Zero Trust → Public Hostname: `tempora.mkhoi207.io.vn` → Service: `http://127.0.0.1:3000`.

---

## Cập nhật code sau này

Mỗi khi push code mới lên Git, trên VPS chỉ cần chạy:

```powershell
cd C:\tempora
git pull
npm install
npm --prefix frontend install
npm run build:all
pm2 restart tempora
```
