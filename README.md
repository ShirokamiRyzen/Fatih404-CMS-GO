<p align="center">
  <img src="public/app-icon.png" alt="Fatih404 CMS Go" width="128" />
</p>

<h1 align="center">Fatih404 CMS Go</h1>

<p align="center">
  CMS Blog minimalis modern berkecepatan tinggi yang dibangun dengan <strong>Laravel for Go</strong>, <strong>MariaDB</strong>, <strong>Inertia v3 + React</strong>, <strong>Tailwind CSS v4</strong>, dan <strong>shadcn/ui</strong> — lengkap dengan dukungan <strong>MCP Server</strong> untuk menulis artikel menggunakan AI Agent.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Go-1.27-00ADD8?style=flat-square&logo=go&logoColor=white" alt="Go 1.27" />
  <img src="https://img.shields.io/badge/MariaDB-11-003545?style=flat-square&logo=mariadb&logoColor=white" alt="MariaDB" />
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React 19" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS v4" />
  <img src="https://img.shields.io/badge/MCP-Ready-18181b?style=flat-square" alt="MCP Ready" />
</p>

---

## Ringkasan Fitur

- **Multi-Role (Admin & Writer)**:
  - **Admin**: Akses penuh ke semua artikel, moderasi semua komentar, manajemen kategori, topik/hashtag, dan daftar akun.
  - **Writer**: Membuat & mengelola artikel miliknya sendiri serta memoderasi komentar di artikelnya.
- **Registrasi via CLI Interaktif**: Tidak ada halaman `/register` publik. Pembuatan akun dilakukan aman melalui terminal (`./app user:create` atau `go run . user:create`) dengan login menggunakan **Email atau Username**.
- **Rich Text Editor (TipTap) + Live Split Preview**:
  - Mendukung heading, formatting, quote, code block, alignment, link, upload gambar/GIF & video langsung, serta embed YouTube.
  - Mode **Write**, **Split** (editor + live preview berdampingan), dan **Preview**.
- **Profil Penulis & Kompresi Avatar 1:1**:
  - Upload foto profil opsional dengan modal **crop 1:1 interaktif** (drag & zoom) yang otomatis dikompresi ke **WebP (400×400)**.
  - Kolom **Bio / Kata-kata Motivasi** yang tampil di kartu **Tentang Penulis** di bagian bawah setiap artikel, serta avatar di samping nama penulis pada artikel & komentar.
- **Metrik Artikel & Slug Tanggal**:
  - Perkiraan waktu baca otomatis (`reading_time`), penghitung pembaca (`views`), serta format slug lengkap dengan tanggal publikasi (`judul-artikel-DD-MM-YYYY`).
- **Filter Blog & Komentar Interaktif**:
  - Filter artikel berdasarkan pencarian teks, **Kategori**, **Hashtag/Topic** (`#tag`), serta **Tahun, Bulan, dan Hari**.
  - Komentar mendukung akun login (`Admin`/`Writer`) maupun **Anonim** (wajib nama), auto-highlight link, dan auto-embed URL gambar, GIF, video, serta YouTube.
- **Dark Mode & Animasi Halus**: Toggle Light/Dark mode di header (tanpa FOUC) dan transisi halaman smooth menggunakan `motion`.
- **MCP Server & REST API v1**: Endpoint `POST /api/mcp` (JSON-RPC 2.0) dan `/api/v1/*` dengan Bearer Personal Access Token agar AI Agent (Antigravity, Claude, Cursor, dll.) dapat menulis, mengedit, dan memublikasikan artikel. Dokumentasi & generator token tersedia langsung di menu **Studio → API & MCP**.

---

## Menjalankan Secara Lokal (Development)

### Prasyarat
- **Go 1.27+**
- **Node.js 22+**
- **MariaDB** berjalan di `127.0.0.1:3306`

### Langkah Setup
1. Salin konfigurasi environment dan buat database `laravel` di MariaDB:
   ```bash
   cp .env.example .env
   ```
   Sesuaikan `DATABASE_URL` di `.env`:
   ```ini
   DATABASE_URL=mariadb://root@127.0.0.1/laravel
   ```
2. Install dependensi frontend & generate `APP_KEY`:
   ```bash
   npm install
   go run . key:generate
   ```
3. Jalankan migrasi & buat akun admin pertama:
   ```bash
   go run . migrate
   go run . user:create
   ```
4. Jalankan server development (Go + Vite):
   ```bash
   npm run dev
   ```
   Akses blog di `http://127.0.0.1:8000` dan login Studio di `http://127.0.0.1:8000/login`.

---

## Cara Deploy di VPS Linux

Di bawah ini tersedia dua opsi deployment untuk VPS Linux (Ubuntu/Debian): **Docker (Host Mode)** dan **Non-Docker (`systemd`)**, masing-masing bisa dipasangkan dengan **Caddy** atau **Nginx** yang sudah terpasang di sistem host.

### Persiapan Database MariaDB di Host VPS
```bash
sudo apt update && sudo apt install -y mariadb-server
sudo mariadb -e "
CREATE DATABASE cms_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'cms_user'@'127.0.0.1' IDENTIFIED BY 'PASSWORD_KUAT_DISINI';
GRANT ALL PRIVILEGES ON cms_db.* TO 'cms_user'@'127.0.0.1';
FLUSH PRIVILEGES;
"
```

Siapkan file `.env` di direktori proyek VPS (misal `/var/www/cms/.env`):
```ini
APP_NAME="Fatih404 Blog"
APP_ENV=production
APP_KEY=base64:ISI_APP_KEY_DARI_KEY_GENERATE
APP_DEBUG=false
APP_URL=https://domainanda.com

DATABASE_URL=mariadb://cms_user:PASSWORD_KUAT_DISINI@127.0.0.1/cms_db
SESSION_DRIVER=database
CACHE_STORE=database
QUEUE_CONNECTION=database
FILESYSTEM_DISK=local
```

---

### Opsi 1: Deploy dengan Docker (Host Mode Network)

Konfigurasi [docker-compose.yml](docker-compose.yml) menggunakan `network_mode: host` sehingga container langsung terhubung ke MariaDB host (`127.0.0.1:3306`) dan mengekspos aplikasi di `127.0.0.1:8000` untuk reverse proxy (Caddy/Nginx). Upload media, log, dan `.env` ter-mount persisten ke host, serta BuildKit cache mempercepat rebuild dependensi.

1. Pastikan folder persisten tersedia di VPS:
   ```bash
   mkdir -p storage/app/public storage/app/private storage/logs
   ```
2. Build dan jalankan container:
   ```bash
   DOCKER_BUILDKIT=1 docker compose up -d --build
   ```
   *(Container otomatis menjalankan `./app migrate --force` sebelum menyalakan server.)*
3. Buat akun admin/writer pertama:
   ```bash
   docker compose exec app ./app user:create
   ```
4. Untuk update aplikasi setelah `git pull`:
   ```bash
   git pull origin main
   DOCKER_BUILDKIT=1 docker compose up -d --build
   ```

---

### Opsi 2: Deploy Non-Docker (Single Binary + `systemd`)

Karena Go dikompilasi menjadi satu binary statis, Anda tidak perlu menginstall Go atau Node.js di VPS.

1. **Build di komputer lokal** (contoh dari Windows PowerShell untuk Linux `amd64`):
   ```powershell
   npm run build
   $env:GOOS="linux"; $env:GOARCH="amd64"; $env:CGO_ENABLED="0"; go build -ldflags="-s -w" -o app .
   ```
2. **Upload ke VPS** (`/var/www/cms/`):
   - Binary `app`
   - Folder `public/` (berisi `app-icon.png`, `favicon.ico`, dan `public/build/`)
   - File `.env`
3. **Jalankan migrasi & buat akun admin**:
   ```bash
   cd /var/www/cms
   chmod +x app
   mkdir -p storage/app/public storage/app/private storage/logs
   ./app migrate --force
   ./app user:create
   ```
4. **Buat service `systemd`** di `/etc/systemd/system/cms.service`:
   ```ini
   [Unit]
   Description=Fatih404 CMS Go
   After=network.target mariadb.service

   [Service]
   Type=simple
   User=www-data
   Group=www-data
   WorkingDirectory=/var/www/cms
   ExecStart=/var/www/cms/app serve --host=127.0.0.1 --port=8000
   Restart=always
   RestartSec=3

   [Install]
   WantedBy=multi-user.target
   ```
5. **Aktifkan service**:
   ```bash
   sudo chown -R www-data:www-data /var/www/cms
   sudo systemctl daemon-reload
   sudo systemctl enable --now cms
   sudo systemctl status cms
   ```

---

### Konfigurasi Reverse Proxy (Host)

Baik menggunakan **Docker (Host Mode)** maupun **systemd**, aplikasi mendengarkan pada `127.0.0.1:8000`. Pilih salah satu reverse proxy di bawah ini:

#### A. Menggunakan Caddy (Otomatis HTTPS)
Install Caddy (`sudo apt install -y caddy`), lalu edit `/etc/caddy/Caddyfile`:
```caddyfile
domainanda.com {
    encode zstd gzip
    reverse_proxy 127.0.0.1:8000
}
```
Reload Caddy:
```bash
sudo systemctl reload caddy
```

#### B. Menggunakan Nginx + Certbot
Install Nginx & Certbot (`sudo apt install -y nginx certbot python3-certbot-nginx`), lalu buat `/etc/nginx/sites-available/cms`:
```nginx
server {
    listen 80;
    server_name domainanda.com;

    client_max_body_size 64M;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```
Aktifkan konfigurasi dan pasang SSL:
```bash
sudo ln -s /etc/nginx/sites-available/cms /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d domainanda.com
```

---

## Konfigurasi Penyimpanan & Direktori Upload

Di Laravel for Go, Anda **tidak perlu** membuat symlink (`storage:link` seperti di Laravel PHP). Disk `public` (`storage/app/public`) otomatis dilayani oleh server Go pada URL `/storage/...`.

Jika Anda ingin memindahkan lokasi penyimpanan gambar/video atau mengarahkannya ke object storage (S3 / R2 / MinIO), pilih salah satu cara berikut:

### 1. Ubah Folder di Host VPS lewat Docker (Tanpa Ubah Kode)
Edit bagian `volumes` di [docker-compose.yml](docker-compose.yml) dan arahkan ke direktori mana pun di host VPS (misal disk tambahan `/mnt/data/cms-uploads`):
```yaml
volumes:
  - /mnt/data/cms-uploads:/app/storage/app/public
```
Pastikan folder tersebut memiliki izin tulis untuk user container, lalu jalankan `docker compose up -d`.

### 2. Ubah Direktori Lokal lewat `.env` (Anti-Conflict saat `git pull`)
Atur variabel berikut di `.env` (jika dikosongkan, otomatis memakai default `storage/app/public` dan `/storage`):
```ini
PUBLIC_STORAGE_ROOT=/var/data/cms-media
PUBLIC_STORAGE_MOUNT=/storage
```
Untuk mengubah nama subfolder (`uploads/images`, `uploads/videos`, `uploads/avatars`), ubah langsung pada [handlers/media/media.go](handlers/media/media.go) dan [handlers/profile/profile.go](handlers/profile/profile.go).

### 3. Upload ke Object Storage (Amazon S3 / Cloudflare R2 / MinIO)
Isi kredensial S3-compatible di `.env`:
```ini
FILESYSTEM_DISK=s3
AWS_ACCESS_KEY_ID=your-key
AWS_SECRET_ACCESS_KEY=your-secret
AWS_DEFAULT_REGION=auto
AWS_BUCKET=your-bucket
AWS_ENDPOINT=https://objects.example.com
AWS_USE_PATH_STYLE_ENDPOINT=true
AWS_URL=https://cdn.example.com
```
Lalu di [handlers/media/media.go](handlers/media/media.go) dan [handlers/profile/profile.go](handlers/profile/profile.go), ganti `storage.Use("public")` menjadi `storage.From(r)` (mengikuti `FILESYSTEM_DISK`) atau `storage.Use("s3")`.

---

## Konfigurasi Mail Server Sendiri (SMTP)

Laravel for Go mendukung custom transport SMTP melalui [mails/smtp.go](mails/smtp.go) yang sudah didaftarkan di [bootstrap/app.go](bootstrap/app.go). Untuk mengirim email via mail server sendiri, atur di `.env`:

```ini
MAIL_MAILER=smtp
MAIL_HOST=mail.domainanda.com
MAIL_PORT=587
MAIL_USERNAME=noreply@domainanda.com
MAIL_PASSWORD=password_smtp_anda
MAIL_ENCRYPTION=tls
MAIL_FROM_ADDRESS=noreply@domainanda.com
```
*(Gunakan `MAIL_ENCRYPTION=ssl` untuk port `465`, `tls` untuk STARTTLS port `587`, atau `none` untuk plain SMTP lokal.)*

---

## CI/CD Auto-Deploy (GitHub Actions)

Repository ini sudah menyertakan dua workflow GitHub Actions untuk auto-deploy setiap kali ada commit baru di branch `main`:

- **Docker**: [`.github/workflows/deploy-docker.yml`](.github/workflows/deploy-docker.yml)
- **Systemd**: [`.github/workflows/deploy-systemd.yml`](.github/workflows/deploy-systemd.yml)

Kedua workflow tersebut **nonaktif secara default** (`vars.ENABLE_DOCKER_DEPLOY == 'true'` / `vars.ENABLE_SYSTEMD_DEPLOY == 'true'`) agar tidak gagal sebelum Anda selesai menyiapkan VPS.

### 1. Tambahkan Repository Secrets
Di GitHub repo → **Settings → Secrets and variables → Actions → Secrets**, tambahkan:

| Secret | Contoh Nilai | Keterangan |
| --- | --- | --- |
| `VPS_HOST` | `123.45.67.89` | IP atau domain VPS |
| `VPS_USER` | `root` atau `ubuntu` | User SSH VPS |
| `VPS_SSH_KEY` | `-----BEGIN OPENSSH PRIVATE KEY-----...` | Private key SSH |
| `VPS_PORT` | `22` | Opsional (default `22`) |
| `VPS_APP_DIR` | `/var/www/cms` | Direktori aplikasi di VPS |

### 2. Aktifkan Salah Satu Workflow
Di tab **Variables** (masih di **Secrets and variables → Actions**), tambahkan variable sesuai metode deploy pilihan Anda:

- Untuk **Docker**: `ENABLE_DOCKER_DEPLOY` = `true`
- Untuk **Systemd**: `ENABLE_SYSTEMD_DEPLOY` = `true` (opsional: `VPS_ARCH` = `amd64` / `arm64`, `SYSTEMD_SERVICE` = `cms`)

Anda juga tetap bisa memicu deploy secara manual kapan saja lewat tab **Actions → Run workflow**.

---

## Menghubungkan AI Agent (MCP & REST API)

1. Login ke Studio (`/login`) → buka menu **API & MCP** (`/studio/api-mcp`).
2. Buat token baru (`cms_...`).
3. Tambahkan konfigurasi berikut ke MCP client Anda (Antigravity, Claude Desktop, Cursor, dll.):
   ```json
   {
     "mcpServers": {
       "fatih404-cms": {
         "url": "https://domainanda.com/api/mcp",
         "headers": {
           "Authorization": "Bearer cms_YOUR_API_TOKEN"
         }
       }
     }
   }
   ```
   Tersedia 9 MCP tools (`list_posts`, `get_post`, `create_post`, `update_post`, `delete_post`, `list_categories`, `create_category`, `list_tags`, `list_comments`) serta REST API di `/api/v1/*`.
