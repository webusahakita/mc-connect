# Rencana & Desain SaaS Multi-Tenant, Multi-Vendor & Super-Admin Console (MC-Connect)

> **Status Keseluruhan:** `100%` — Seluruh Fase 1–5 Selesai & Terverifikasi *(19 dari 19 tugas selesai)*  
> **Tanggal Dibuat:** 2026-12-25  
> **Stack & Target Deployment:** Laravel 12 + React 19 TypeScript SPA + Shared Hosting (Hostinger hPanel)  
> **Referensi Terpadu:** Adaptasi dari `SAAS_MULTI_TENANT_DAN_SUPER_ADMIN_PLAN.md` (Rental) + [2026-11-25-multi-vendor-saas-design.md](file:///c:/Users/Nawakara/.gemini/antigravity-ide/scratch/mc-connect/docs/superpowers/specs/2026-11-25-multi-vendor-saas-design.md)

---

## 1. Latar Belakang, Tujuan & Batasan Desain

### 1.1 Tujuan (*Intent & Why*)
**MC-Connect** sudah memiliki fondasi operasional yang lengkap (Portal Publik, Admin SPA + Event Command Center, Stage Mode/Teleprompter, Vendor Cue, Soundboard, Music Bank, Wardrobe, AI Script, Invoice/SPK/Thermal QRIS, Cashflow, dan Audit Log) serta kolom awal multi-tenant di tabel `users_mc` (`tier_langganan`, `custom_domain`, relasi `clients.mc_id`).

Agar platform ini siap dijual sebagai **1 produk SaaS terpadu untuk semua vendor acara** (MC, MUA, Fotografer/Videografer, Dekorator, Wedding Organizer, Sound/Lighting, dll.) dengan model **1 klien = 1 domain** dan **aktivasi manual via WhatsApp**:
1. Setiap klien mendapatkan **1 domain unik** (subdomain `namaklien.domainkamu.com` atau custom domain `namaklien.com`) yang menampilkan branding, landing page, kalender anti-bentrok, dan form booking miliknya sendiri.
2. Pemilik SaaS memiliki **Super-Admin Web Console (`/super-admin`)** di domain utama untuk membuat/mengelola akun klien, mengatur domain, mengubah **harga & kuota paket secara dinamis**, mencatat pembayaran/MRR, memantau jatuh tempo H-3, dan memberikan bantuan support terkontrol.
3. Sistem menegakkan **masa aktif/trial** (penguncian penuh ke halaman perpanjangan saat kedaluwarsa) dan **pembatasan kuota/fitur per paket**.
4. Sistem menggabungkan konsep **Multi-Vendor** (`vendor_type`, `enabled_modules`, Anti-Bentrok berbasis kru/aset, dan tautan publik `/live/stage/{token}` & `/live/vendor/{token}`).
5. Calon pembeli bisa mencoba **Sandbox Demo 1-Klik** sebelum konsultasi & aktivasi manual via WhatsApp.

### 1.2 Keputusan Arsitektur: **1 Client = 1 Domain** (Single-DB vs Database-per-Tenant)
Kebutuhan **1 klien = 1 domain** **tidak mengharuskan** pemisahan database fisik (Database-per-Tenant). Di **Laravel 12** pada shared hosting, pendekatan **Single-DB Multi-Tenant + Host-Based Resolution (`1 Domain = 1 Baris users_mc`)** lebih disarankan karena:

| Aspek | Single-DB + Host Isolation *(Direkomendasikan)* | Database-per-Tenant *(Model Rental Node.js)* |
| :--- | :--- | :--- |
| **1 Client = 1 Domain** | Ya (`domain.com` / `sub.domainkamu.com` → 1 tenant unik) | Ya |
| **Buat Klien Baru** | Instan dari `/super-admin` (tanpa buat DB di hPanel) | Harus buat DB + user MySQL manual di hPanel dulu |
| **Batas Koneksi MySQL Hosting** | Aman (1 koneksi pool dipakai bersama) | Rawan kena limit `max_user_connections` |
| **Update Fitur / Skema** | 1× `php artisan migrate` | Harus jalankan migrasi ke semua DB klien |
| **Isolasi Data & File** | Scoping ketat `mc_id` + folder `storage/app/public/tenants/{id}/` + pengikatan session ke host | Terpisah per DB fisik |

> **Keputusan Arsitektur (Terkonfirmasi):** Menggunakan **Single-DB + Host-Based Isolation** (`1 klien = 1 domain`, 1 database bersama dengan isolasi ketat `mc_id`, session per host, dan folder upload `tenants/{slug}/`).

### 1.3 Goals, Non-Goals & Anti-Goals
- **Goals:**
  - Mendukung **1 klien = 1 domain** (subdomain atau custom domain) dengan resolusi otomatis host, branding, `manifest.json`, dan isolasi file media `tenants/{slug}/`.
  - Pendaftaran & aktivasi klien dilakukan **manual oleh Super-Admin** setelah konfirmasi via WhatsApp.
  - Menggabungkan fitur **Multi-Vendor** (preset profesi `vendor_type`, `enabled_modules`, Anti-Bentrok kru/aset, dan tautan publik live rundown `/live/stage/{token}` & `/live/vendor/{token}`).
  - Menyediakan **Super-Admin Console (`/super-admin`)** di domain utama untuk manajemen tenant, **ubah harga paket sendiri tanpa edit kode**, cek DNS, tagihan/MRR, jatuh tempo H-3, bantuan support opt-in, dan ekspor arsip.
  - Menegakkan **masa aktif/trial** dan **batas kuota/fitur** di backend maupun frontend.
  - Menyediakan **Sandbox Demo 1-Klik** dengan auto-reset harian jam 00:00.
- **Non-Goals:**
  - Bukan *Self-Service Public Registration* (calon klien tidak bisa membuat tenant produksi sendiri).
  - Bukan *Payment Gateway Langganan SaaS Otomatis* (pembayaran diverifikasi manual via WA lalu dicatat di `/super-admin`).
  - Bukan *Marketplace* lintas vendor atau sistem *escrow* bersama.
- **Anti-Goals:**
  - `/super-admin` dan `/api/super-admin/*` tidak boleh pernah bisa diakses dari domain klien.
  - Tidak boleh mengandalkan pembatasan UI saja tanpa middleware/guard kuota & fitur di backend.
  - Tidak boleh menampilkan menu khusus MC (seperti *Music Bank* atau *Wardrobe*) kepada tenant non-MC (MUA, Dekor, dll.) kecuali diaktifkan manual.
  - Tidak boleh merusak data, API, atau alur kerja tenant MC yang sudah berjalan.

---

## 2. Matriks Paket, Kuota & Harga Dinamis (`saas_plans`)

Harga awal mengikuti harga yang saat ini tertera di [keunggulan.html](file:///c:/Users/Nawakara/.gemini/antigravity-ide/scratch/mc-connect/public/keunggulan.html) (`/bisnis`), dan **disimpan di tabel `saas_plans`** agar **bisa diubah sendiri kapan saja dari `/super-admin`** (langsung memengaruhi halaman `/bisnis`, estimasi MRR, dan pesan WhatsApp otomatis).

| Parameter / Modul | `trial` *(setara Pro)* | `starter` | `professional` | `enterprise` |
| :--- | :---: | :---: | :---: | :---: |
| **Harga Default / Bulan** *(Editable di `/super-admin`)* | Rp 0 | **Rp 149.000** | **Rp 299.000** | **Rp 499.000** |
| **Custom Domain (`custom_domain`)** | Subdomain | Subdomain *(bisa override)* | Ya (1 Domain) | Ya (1 Domain) |
| **Maks. Kru / Resource Anti-Bentrok (`vendor_resources`)** | 3 | 1 (Solo) | 3 | Unlimited (`null`) |
| **Maks. Akun Staf/Talent per Workspace** | 1 | 1 | 1 | Unlimited (`null`) |
| **Kuota Token AI / Bulan (`token_ai_tersisa`)** | 10 | 0 | 50 | Unlimited (`null`) |
| **Landing Page, Kalender Anti-Bentrok & Booking Form** | Ya | Ya | Ya | Ya |
| **Live Stage Prompter, Vendor Cue & PWA Offline** | Ya | Ya | Ya | Ya |
| **Invoice QRIS, Expense Tracker & WA Direct** | Ya | Ya | Ya | Ya |
| **AI Co-Pilot Script Generator** | Ya | Tidak | Ya | Ya |
| **Event Command Center (ECC) & Cetak Multi-Dokumen (SPK/Thermal)** | Ya | Tidak | Ya | Ya |
| **One-Click Press Kit PDF & Riders Generator** | Ya | Tidak | Ya | Ya |
| **Modul Profesi Tambahan (`wardrobe`, `music_bank`, `soundboard`, dll.)** | Ya | Terbatas | Ya | Ya |
| **Tautan Publik `/live/stage/{token}` & `/live/vendor/{token}`** | Ya | Tidak *(bisa override)* | Ya | Ya |
| **Audit Log Keamanan & Kustomisasi Penuh** | Tidak | Tidak | Tidak | Ya |

> Semua parameter di atas dapat di-*override* per klien melalui kolom JSON `plan_overrides` di `/super-admin` (misal: memberi bonus custom domain atau menambah kuota kru/token AI untuk klien tertentu tanpa mengubah paket dasar).

---

## 3. Detail Pekerjaan

### A. Fondasi 1 Client = 1 Domain, Resolusi Host & Isolasi Media
*File terkait: `database/migrations/*_add_saas_columns_to_users_mc.php` (Baru), `app/Models/UserMC.php`, `app/Http/Middleware/ResolveTenantByHost.php` (Baru), `app/Http/Middleware/EnsureMcAuthenticated.php`, `app/Http/Controllers/PublicController.php`, `app/Http/Controllers/CmsApiController.php`, `app/Http/Controllers/ProfileApiController.php`, `bootstrap/app.php`*

1. **Perluasan Tabel `users_mc` (Idempoten & Backward-Compatible)**:
   - Menambahkan kolom SaaS & identitas domain: `slug` (`UNIQUE`), `subdomain` (`NULL UNIQUE`), `status` (`active` | `suspended`, default `'active'`), `trial_expires_at` (`DATETIME NULL`), `plan_overrides` (`JSON NULL`), `is_demo` (`BOOLEAN DEFAULT false`), `last_active_at` (`DATETIME NULL`), `owner_whatsapp` (`VARCHAR NULL`), `notes` (`TEXT NULL`), `allow_support_access` (`BOOLEAN DEFAULT false`), `business_name` (`VARCHAR NULL`).
   - Menambahkan kolom Multi-Vendor: `vendor_type` (`VARCHAR`, default `'mc'`), `enabled_modules` (`JSON NULL`).
   - Memastikan `custom_domain` memiliki constraint unik (normalisasi tanpa `http://`, path, atau awalan `www.`).
2. **Middleware `ResolveTenantByHost`**:
   - Urutan pencocokan host:
     1. Host utama SaaS (`SAAS_MAIN_HOSTS`, misal `domainkamu.com`, `www.domainkamu.com`, `localhost` default) → mode **Platform Utama** (halaman `/bisnis`, `/super-admin`, dll.).
     2. Pencocokan `custom_domain` di `users_mc`.
     3. Pencocokan `subdomain` dari `SAAS_BASE_DOMAIN` (misal `toko.domainkamu.com`).
   - Menyimpan tenant aktif pada `$request->attributes->set('tenant', $tenant)` sehingga semua endpoint publik (`/`, `/cms/public-bootstrap`, `/calendar/*`, `/book/request`, `/manifest.json`, `/invoices/*/print`) hanya melayani data milik domain tersebut.
3. **Pengikatan Session ke Host Tenant (`EnsureMcAuthenticated`)**:
   - Saat login di `/api/mc/login`, simpan `mc_tenant_id` (dan `mc_tenant_slug`) di session.
   - Tolak login atau akses API jika user mencoba memakai session dari domain tenant A pada domain tenant B.
   - Cookie session **tidak** di-share lintas subdomain (`SESSION_DOMAIN` dikosongkan / per host).
4. **Isolasi Upload Media per Tenant**:
   - File upload baru (galeri, foto profil, bukti cashflow, musik, soundboard, wardrobe) diarahkan ke `tenants/{slug}/...` sambil menjaga kompatibilitas path lama bagi data yang sudah ada.
5. **PWA `manifest.json` & Metadata Dinamis per Domain**:
   - `/manifest.json` mengembalikan nama bisnis/panggung, warna tema, dan `start_url` sesuai domain tenant aktif agar saat di-install di HP tampil sebagai aplikasi klien tersebut.

---

### B. Penegakan Masa Aktif / Trial & Halaman Penguncian Penuh
*File terkait: `app/Http/Middleware/EnsureTenantActive.php` (Baru), `routes/api.php`, `resources/js/context/TenantContext.tsx` (Baru), `resources/js/pages/TenantLocked.tsx` (Baru), `resources/js/pages/Dashboard.tsx`, `public/sw.js`*

1. **Middleware Status & Kedaluwarsa**:
   - Tenant terkunci jika `status === 'suspended'` atau (`trial_expires_at !== null && now()->gt($trial_expires_at)`).
   - Menambahkan endpoint publik `GET /api/tenant/status` (dikecualikan dari blokir) yang mengembalikan: `status`, `is_locked`, `lock_reason` (`TENANT_EXPIRED` / `TENANT_SUSPENDED`), `trial_expires_at`, `days_remaining`, `plan`, `vendor_type`, `enabled_modules`, `entitlements`, `usage`, dan nomor WA support SaaS.
   - Memperbarui `last_active_at` secara *throttled* (maks. 1× tiap beberapa menit agar tidak membebani DB).
2. **Layar Terkunci Penuh & Banner Pengingat**:
   - `TenantLocked.tsx` tampil penuh (baik di halaman publik maupun `/admin`, `/stage`, `/vendor`) saat status `expired` atau `suspended`, dilengkapi tombol WhatsApp otomatis berisi nama usaha, domain, dan status.
   - Banner peringatan di `Dashboard.tsx` saat sisa masa aktif ≤ 7 hari dengan tombol perpanjangan WA otomatis.
3. **Aturan Service Worker `network-only`**:
   - Mengecualikan `/api/tenant/status`, `/api/super-admin/*`, dan `/api/public/stage/*` dari cache offline agar status suspend/expired langsung berlaku tanpa tertahan cache lama.

---

### C. Mesin Paket, Kuota & Harga Dinamis (`saas_plans`)
*File terkait: `database/migrations/*_create_saas_plans_table.php` (Baru), `app/Models/SaasPlan.php` (Baru), `app/Services/PlanService.php` (Baru), `app/Http/Middleware/RequirePlanFeature.php` (Baru), `resources/js/context/TenantContext.tsx`, `resources/js/pages/Dashboard.tsx`, `public/keunggulan.html` / `/bisnis`*

1. **Tabel `saas_plans` (Editable di `/super-admin`)**:
   - Kolom: `code` (`trial`, `starter`, `professional`, `enterprise`), `name`, `tagline`, `price_monthly` (integer IDR), `price_annual` (integer IDR nullable), `features_json` (JSON matriks kuota & flag modul), `display_bullets` (JSON daftar poin di `/bisnis`), `is_featured` (bool), `sort_order`, `is_active`.
   - Seed awal langsung mengambil harga & nama dari `public/keunggulan.html` (**Rp 149.000**, **Rp 299.000**, **Rp 499.000**).
   - Halaman `/bisnis` (via API publik `GET /api/public/plans`) otomatis merender harga terbaru yang diubah di `/super-admin` (termasuk link WhatsApp otomatis dengan harga terbaru!).
2. **Resolver `PlanService::resolveEntitlements(UserMC $tenant)`**:
   - Menggabungkan `features_json` dari `saas_plans` dengan `plan_overrides` milik tenant.
3. **Guard Kuota & Modul di Backend**:
   - Guard kuota (`PLAN_LIMIT_REACHED`): saat tambah `vendor_resources`, akun staf, atau konsumsi token AI (`POST /api/events/{id}/ai/generate-script`).
   - Guard modul (`PLAN_FEATURE_LOCKED`): AI Script, ECC cetak lanjutan/SPK/Thermal, Wardrobe, Music Bank, Soundboard, Audit Log, dan tautan publik live stage.
4. **UI Gating & Indikator Kuota di Frontend**:
   - `TenantContext` menyediakan `hasFeature(key)`, `limits`, dan `usage`.
   - Menu/tab yang terkunci menampilkan badge `PRO` / `ENTERPRISE` dan kartu ajakan upgrade + tombol WA otomatis membawa nama usaha, domain, dan nama fitur tujuan.
   - Indikator kuota tampil di panel terkait (misal `2 / 3 Kru`, `12 / 50 Token AI`).

---

### D. Modul Multi-Vendor (Preset Profesi & Anti-Bentrok Kru/Aset)
*File terkait: `config/vendor_presets.php` (Baru), `database/migrations/*_create_vendor_resources_tables.php` (Baru), `app/Models/VendorResource.php` (Baru), `app/Http/Controllers/ResourceApiController.php` (Baru), `app/Http/Controllers/PublicController.php`, `resources/js/pages/Dashboard.tsx`*

1. **Preset Profesi (`config/vendor_presets.php`)**:
   - Mendukung: `mc`, `mua`, `photographer`, `decor`, `wo`, `sound_lighting`, `general`.
   - Setiap profesi menentukan label tampilan dinamis & `enabled_modules` default (misal `mc` mengaktifkan `wardrobe`, `music_bank`, `soundboard`, `ai_script`; `mua` fokus ke `lookbook`/`skin_notes`; `photographer` ke `shotlist`/`delivery_links`; `decor` ke `moodboard`/`setup_checklist`; `wo` ke `vendor_contacts`).
   - Navigasi dan copywriting di `Dashboard.tsx` otomatis menyesuaikan `vendor_type` & `enabled_modules`.
2. **Engine Anti-Bentrok Kru & Aset (`vendor_resources` & `event_resource_assignments`)**:
   - Tabel `vendor_resources`: `id`, `mc_id`, `name`, `role`, `resource_type` (`person` | `equipment` | `set`), `is_active`.
   - Tabel pivot `event_resource_assignments`: `id`, `event_id`, `resource_id`, `notes`.
   - **Logika `checkAvailability`**:
     - Jika tenant punya **1 resource aktif** (solo vendor): bentrok jika ada overlap jam di tanggal yang sama.
     - Jika tenant punya **N resource aktif**: cek spesifik `resource_id` bentrok hanya jika resource itu sudah dipakai; cek publik bentrok hanya jika **seluruh** resource aktif sudah terpakai (kapasitas sisa = 0).

---

### E. Public Shareable Stage Command & Vendor Cue (`/live/*`)
*File terkait: `database/migrations/*_add_stage_share_to_events.php` (Baru), `app/Http/Controllers/StageShareController.php` (Baru), `routes/web.php`, `routes/api.php`, `resources/js/pages/StageMode.tsx`, `resources/js/pages/VendorCue.tsx`*

1. **Token Berbagi per Acara**:
   - Tambah `stage_share_token` (nullable unique, min. 32 karakter) dan `stage_share_enabled` (bool, default `false`) pada tabel `events`.
   - Pemilik tenant bisa **Generate / Revoke** link berbagi dari Event Command Center.
2. **Akses Tanpa Login untuk Vendor Eksternal**:
   - Route publik: `GET /live/stage/{token}` (tampilan read-only rundown & progress) dan `GET /live/vendor/{token}` (tampilan cue & acknowledgement), plus API polling `/api/public/stage/{token}/*` dengan *rate limiting*.
   - Route terproteksi lama `/stage` dan `/vendor` tetap berjalan seperti biasa untuk pemilik tenant.

---

### F. Super-Admin Web Console (`/super-admin`) — Manual Provisioning & Harga Dinamis
*File terkait: `database/migrations/*_create_saas_super_admins_and_payments.php` (Baru), `app/Http/Middleware/EnsureSaasMainHost.php` (Baru), `app/Http/Middleware/EnsureSuperAdminAuthenticated.php` (Baru), `app/Http/Controllers/SuperAdminApiController.php` (Baru), `resources/js/pages/SuperAdmin.tsx` (Baru), `routes/web.php`, `routes/api.php`*

1. **Isolasi Host & Autentikasi Terpisah**:
   - Seluruh `/super-admin` & `/api/super-admin/*` **hanya aktif di domain utama (`SAAS_MAIN_HOSTS`)**; otomatis mengembalikan `404` jika diakses dari domain klien.
   - Login terpisah menggunakan kredensial `.env` (`SUPER_ADMIN_EMAIL`, `SUPER_ADMIN_PASSWORD_HASH`) dengan session key terpisah (`saas_super_admin_id`) & *rate limit* ketat.
2. **Manajemen Tenant (Provisioning Manual)**:
   - `GET /api/super-admin/tenants`: daftar semua klien, domain, `vendor_type`, paket, status, `trial_expires_at`, `last_active_at`, dan ringkasan pemakaian kuota.
   - `POST /api/super-admin/tenants`: buat klien baru secara instan (tanpa buat DB di hPanel), pilih `vendor_type`, paket awal, durasi trial/langganan, domain (`subdomain` / `custom_domain`), buat 1 `vendor_resource` default, dan kembalikan info login awal untuk dikirim ke klien via WA.
   - `PATCH /api/super-admin/tenants/{id}`: ubah status (`active`/`suspended`), perpanjang masa aktif, ubah domain, paket, `vendor_type`, `enabled_modules`, `plan_overrides`, dan `notes`.
   - `POST /api/super-admin/tenants/{id}/check-dns`: verifikasi DNS (`dns_get_record` A/CNAME) untuk `custom_domain`.
3. **Editor Harga & Paket Dinamis**:
   - `GET /api/super-admin/plans` & `PATCH /api/super-admin/plans/{code}`: ubah harga bulanan/tahunan, nama tampilan, tagline, poin fitur di `/bisnis`, dan matriks limit/fitur langsung dari `/super-admin`.
4. **Mode "Buka Admin Bantuan" (*Impersonate* Terkontrol & Opt-in)**:
   - Di Pengaturan tenant, toggle opt-in *"Izinkan Bantuan Support SaaS"* (default **OFF**).
   - `POST /api/super-admin/tenants/{id}/support-ticket`: membuat tiket sekali pakai (berlaku 45 detik, langsung hangus setelah dipakai) hanya jika toggle opt-in aktif.
   - Sesi bantuan dibatasi maks. 30 menit, menampilkan banner *"Mode Bantuan Support"*, dan mencatat seluruh aksi di `audit_logs` klien.

---

### G. Tagihan Langganan, MRR, Jatuh Tempo H-3 & Offboarding
*File terkait: `app/Models/TenantPayment.php` (Baru), `app/Http/Controllers/SuperAdminApiController.php`, `resources/js/pages/SuperAdmin.tsx`*

1. **Tabel `tenant_payments`**:
   - Kolom: `id`, `mc_id`, `plan_code`, `billing_cycle` (`monthly` | `annual`), `amount`, `paid_at`, `period_start`, `period_end`, `payment_method`, `notes`.
2. **Kartu MRR & Pengingat H-3**:
   - Ringkasan di atas tabel `/super-admin`: Total Klien Aktif, Klien Trial, Estimasi MRR (mengikuti `price_monthly` dari `saas_plans`), dan daftar **Jatuh Tempo ≤ 3 Hari** dengan tombol kirim pengingat WhatsApp ke `owner_whatsapp`.
   - Mencatat pembayaran baru otomatis memperpanjang `trial_expires_at` (`+1 bulan` / `+1 tahun`) dan mengubah status kembali `active`.
3. **Ekspor Arsip & Offboarding Aman**:
   - `GET /api/super-admin/tenants/{id}/export`: mengunduh paket arsip data tenant (JSON data klien, event, invoice, rundown, cashflow, resource + daftar file di `tenants/{slug}/`).
   - Tombol **"Arsipkan & Nonaktifkan"** mewajibkan konfirmasi `slug` tanpa menghapus data secara permanen.

---

### H. Sandbox Demo 1-Klik & Auto-Reset Harian
*File terkait: `app/Console/Commands/ResetDemoTenant.php` (Baru), `routes/console.php`, `public/login.html`, `public/keunggulan.html`*

1. **Command `php artisan saas:reset-demo`**:
   - Idempoten; hanya membersihkan & mengisi ulang data transaksi simulasi pada tenant dengan `is_demo = true` (klien, event aktif, rundown, invoice QRIS, cashflow, dan kru/aset contoh).
   - Dijadwalkan otomatis harian jam `00:00` di `routes/console.php` + tombol manual **"Reset Demo"** di `/super-admin`.
2. **Tombol 1-Klik Masuk Demo**:
   - Tombol **"Coba Akun Demo"** di `/bisnis` mengarah ke domain demo, dan di `/login` tenant demo tampil tombol **1-Klik Masuk Demo** tanpa mengetik password.

---

### I. Konfigurasi `.env`, Setup Hosting & Suite Test Otomatis

| Variabel `.env` | Contoh / Keterangan |
| :--- | :--- |
| `SAAS_MULTI_TENANT_ENABLED` | `true` |
| `SAAS_BASE_DOMAIN` | `domainkamu.com` (basis subdomain `klien.domainkamu.com`) |
| `SAAS_MAIN_HOSTS` | `domainkamu.com,www.domainkamu.com` (host tempat `/bisnis` & `/super-admin` aktif) |
| `SUPER_ADMIN_EMAIL` | Email login pemilik SaaS (terpisah dari tabel `users_mc`) |
| `SUPER_ADMIN_PASSWORD_HASH` | Hash bcrypt password pemilik SaaS |
| `SAAS_SUPPORT_WHATSAPP` | Nomor WA sales/support untuk tombol perpanjangan & upgrade otomatis |
| `SESSION_DOMAIN` | Dikosongkan agar cookie session terisolasi per domain/subdomain |

**Test Otomatis (`tests/Feature/SaasFoundationTest.php`):**
- Resolusi `subdomain` & `custom_domain` (1 klien = 1 domain).
- Penolakan session lintas domain tenant.
- Blokir `TENANT_EXPIRED` / `TENANT_SUSPENDED` dan pengecualian `/api/tenant/status`.
- Guard kuota & modul + `plan_overrides` + perubahan harga di `saas_plans`.
- Anti-Bentrok kru/aset solo vs multi-resource.
- Akses publik `/live/stage/{token}` & `/live/vendor/{token}` (valid vs revoked).
- Isolasi penuh `/api/super-admin/*` dari domain klien.

---

### J. Fase 5 — Penyempurnaan Siap Jual Massal (Detail Pekerjaan)
*Status: Selesai (100%)*

1. **Copywriting Dinamis Multi-Vendor di Landing Page Klien (`resources/js/pages/Landing.tsx`)**:
   - Mengganti teks yang masih hardcoded ke **MC** (*"Master of Ceremony"*, *"Buat Web MC"*, *"Portal MC"*, *"Web MC Profesional"*) agar otomatis menyesuaikan `tenantData.tenant.vendor_label` / `owner_label` untuk tenant non-MC (`mua`, `photographer`, `decor`, `wo`, `sound_lighting`, `general`).
   - Memastikan tenant `mc` tetap menampilkan copywriting MC yang familiar.
2. **Isolasi Folder Upload untuk Semua Modul Media (`app/Http/Controllers/CmsApiController.php`)**:
   - Mengarahkan seluruh upload file baru (galeri, bukti pengeluaran/cashflow, musik, soundboard, wardrobe) ke prefix `tenants/{slug}/...` menggunakan helper `$mc->uploadPrefix(...)`.
   - Menjaga kompatibilitas mundur bagi file lama yang sudah tersimpan di path sebelumnya (tidak memutus link gambar/audio existing).
3. **Dropdown / Checklist "Pilih Kru/Aset Bertugas" di Event Command Center (`resources/js/pages/Dashboard.tsx` & `resources/js/components/SaasWorkspacePanel.tsx`)**:
   - Menghubungkan UI detail event dengan endpoint `GET /api/resources` dan `POST /api/events/{id}/resources` yang sudah aktif di backend.
   - Menambahkan tombol edit inline (`PUT /api/resources/{id}`) pada daftar kru/aset dan tampilan kru yang sedang bertugas pada event terpilih.
4. **Tombol "Coba Akun Demo (1-Klik)" di `/bisnis` & `/login` (`public/keunggulan.html` & `public/login.html`)**:
   - Menambahkan tombol CTA **"Coba Akun Demo (1-Klik)"** di halaman `/bisnis` dan halaman `/login` yang memanggil `POST /api/mc/demo-login` lalu langsung mengarahkan calon pembeli ke `/admin` Sandbox Demo tanpa perlu mengetik email/password.
   - Menampilkan badge jelas di `/login` jika sedang berada di mode demo.
5. **Auto-Update Service Worker & Polish Aksesibilitas (`resources/views/spa.blade.php`, `resources/js/pages/SuperAdmin.tsx`, `public/keunggulan.html`)**:
   - Menambahkan pendaftaran/update Service Worker dengan `{ updateViaCache: 'none' }` dan pemanggilan `registration.update()` agar browser user lama otomatis mengambil `sw.js` terbaru tanpa perlu `Ctrl+Shift+R`.
   - Menambahkan `id`, `name`, dan `<label htmlFor>` pada input form di `/super-admin` & filter tabel di `/bisnis` untuk menghilangkan warning aksesibilitas di DevTools.

---

## 4. Action Planning (Tahapan Eksekusi Bertahap)

| Fase | Fokus Utama | Tugas Terkait | Output / Verifikasi Selesai |
| :--- | :--- | :--- | :--- |
| **Fase 1: Fondasi 1 Client = 1 Domain, Masa Aktif & Multi-Vendor Core** | Migrasi SaaS + `vendor_type`/`enabled_modules`, `ResolveTenantByHost`, pengikatan session, isolasi upload, `trial_expires_at`, `TenantLocked.tsx`, SW `network-only` | Tugas 2, 3, 7 | Subdomain & custom domain terpetakan 1-ke-1; session lintas domain ditolak; tenant expired langsung terkunci ke `TenantLocked.tsx` |
| **Fase 2: Harga Dinamis, Kuota Paket, Anti-Bentrok Kru & Live Share** | Tabel `saas_plans` + `PlanService` + sinkron harga `/bisnis`, `vendor_resources` anti-bentrok, `/live/stage/{token}` & `/live/vendor/{token}`, UI gating | Tugas 4, 5, 8, 9 | Ubah harga di DB/API langsung tampil di `/bisnis`; kuota/modul terkunci ditolak backend; multi-kru anti-bentrok & link live publik berjalan |
| **Fase 3: Super-Admin Console, Billing MRR & Support Opt-in** | `/super-admin` di domain utama, CRUD tenant manual, editor harga `saas_plans`, cek DNS, `tenant_payments`/MRR/H-3, support ticket opt-in, ekspor arsip | Tugas 6, 10, 11 | Pemilik SaaS bisa buat klien baru, atur domain, ubah harga, pantau MRR/H-3, dan ekspor arsip tanpa CLI/edit kode |
| **Fase 4: Sandbox Demo, Onboarding & QA Final** | Artisan reset demo harian + 1-klik login, checklist onboarding 5 menit, `SaasFoundationTest`, build & verifikasi browser | Tugas 12, 13, 14 | Demo reset otomatis tiap malam; seluruh test otomatis SaaS, `npm run build`, dan checklist browser lulus |
| **Fase 5: Penyempurnaan Siap Jual Massal** | Copywriting dinamis multi-vendor, isolasi upload semua modul media, assignment kru di ECC, tombol 1-klik Demo di `/bisnis` & `/login`, auto-update SW & aksesibilitas | Tugas 15, 16, 17, 18, 19 | Semua tenant non-MC 100% sesuai profesi, semua upload terisolasi per `slug`, kru mudah dipilih per event, demo 1-klik aktif, 0 warning SW/a11y utama |

---

## 5. Daftar Pekerjaan & Persentase Progres

| No | Tugas | Status | Progres |
|----|-------|--------|---------|
| 1 | Susun dokumen rencana terpadu SaaS, Multi-Vendor, harga dinamis & Super-Admin `.md` | Selesai | 100% |
| 2 | Backend: Migrasi kolom SaaS & Multi-Vendor di `users_mc`, `ResolveTenantByHost`, pengikatan session per domain, isolasi upload `tenants/{slug}/`, & `manifest.json` dinamis | Selesai | 100% |
| 3 | Backend: Middleware masa aktif/trial (`EnsureTenantActive`), endpoint `GET /api/tenant/status`, & SW `network-only` (`public/sw.js`) | Selesai | 100% |
| 4 | Backend: Tabel & seeder `saas_plans` (harga awal dari `/bisnis`), `PlanService`, `plan_overrides`, guard kuota/modul, & API publik `GET /api/public/plans` | Selesai | 100% |
| 5 | Backend: `config/vendor_presets.php`, migrasi & CRUD `vendor_resources` + `event_resource_assignments`, update `checkAvailability`, & API `/live/stage/{token}` + `/live/vendor/{token}` | Selesai | 100% |
| 6 | Backend: API `/api/super-admin/*` (isolasi domain utama, auth terpisah, CRUD tenant manual, editor harga `saas_plans`, cek DNS, tiket bantuan opt-in) | Selesai | 100% |
| 7 | Frontend: `TenantContext`, halaman terkunci penuh `TenantLocked.tsx`, banner masa aktif ≤ 7 hari, & tombol WA kontekstual | Selesai | 100% |
| 8 | Frontend: Sinkronisasi harga dinamis `/bisnis` + UI gating badge `PRO` & navigasi dinamis `Dashboard.tsx` | Selesai | 100% |
| 9 | Frontend: Halaman `PublicLiveStage.tsx` (`/live/stage/*` & `/live/vendor/*`) + kontrol Generate/Revoke & Kru/Aset di `Dashboard.tsx` (`SaasWorkspacePanel.tsx`) | Selesai | 100% |
| 10 | Frontend: Halaman `SuperAdmin.tsx` (`/super-admin`) lengkap dengan monitoring, tambah klien manual, edit domain/paket/override, editor harga, & cek DNS | Selesai | 100% |
| 11 | Backend & Frontend: Tabel `tenant_payments`, pencatatan tagihan/MRR, daftar jatuh tempo H-3 + WA, & ekspor arsip/offboarding | Selesai | 100% |
| 12 | Backend & Frontend: Artisan `saas:reset-demo` (scheduler 00:00), endpoint `POST /api/mc/demo-login`, & toggle opt-in Bantuan Support di `Dashboard.tsx` | Selesai | 100% |
| 13 | Frontend: Checklist onboarding 5 menit pertama untuk tenant baru (`SaasWorkspacePanel.tsx`) | Selesai | 100% |
| 14 | Suite test otomatis (`SaasFoundationTest.php`), `npm run build`, `php artisan test`, & uji browser menyeluruh | Selesai (33/33 pass) | 100% |
| 15 | Fase 5: Copywriting dinamis multi-vendor di `Landing.tsx` (menyesuaikan `vendor_type`) | Selesai | 100% |
| 16 | Fase 5: Isolasi upload semua modul media di `CmsApiController.php` (`tenants/{slug}/...`) | Selesai | 100% |
| 17 | Fase 5: UI pilih/assign kru/aset bertugas di `SaasWorkspacePanel.tsx` & edit inline kru | Selesai | 100% |
| 18 | Fase 5: Tombol **"Coba Akun Demo (1-Klik)"** di `/bisnis` & `/login` (`POST /api/mc/demo-login`) | Selesai | 100% |
| 19 | Fase 5: Auto-update Service Worker (`updateViaCache: 'none'`) & aksesibilitas `id`/`name`/`htmlFor` | Selesai | 100% |

**Total Progres Keseluruhan: `100%`** *(Seluruh Fase 1–5 selesai, build & 33/33 test lulus)*

---

## 6. Alur Aktivasi Manual via WhatsApp

```mermaid
sequenceDiagram
    autonumber
    actor C as Calon Klien (MC / MUA / WO / Dekor / Foto)
    actor A as Admin Sales / Super-Admin
    participant S as MC-Connect SaaS (Domain Utama)

    C->>S: Buka /bisnis (lihat harga dinamis dari saas_plans) & coba Sandbox Demo
    C->>A: Klik tombol WA ("Saya tertarik Paket X...")
    A->>C: Konsultasi singkat / Live Demo 15 Menit & pilih jenis profesi + domain
    C->>A: Melakukan pembayaran
    A->>S: Login /super-admin → Tambah Klien (pilih vendor_type, paket, 1 domain) & catat pembayaran
    A->>C: Kirim URL domain klien + kredensial awal via WA
```

---

## 7. Checklist Uji Coba Langsung di Browser

### A. Super-Admin Web Console (`/super-admin`)
- [ ] Buka `/super-admin` dari **domain klien** → pastikan ditolak (`404` / tidak bisa diakses).
- [ ] Buka `/super-admin` dari **domain utama** → login dengan akun Super-Admin.
- [ ] Tambah klien baru (pilih profesi `mc` / `mua` / `wo`, paket, dan 1 domain) → pastikan klien langsung muncul di daftar dan bisa login di domainnya.
- [ ] Cek kolom **Aktivitas Terakhir**, **Domain**, **Profesi**, dan **Pemakaian Kuota** tampil akurat.
- [ ] Klik **Cek DNS** pada klien dengan `custom_domain` → status DNS tampil jelas.

### B. Editor Harga Dinamis (`saas_plans`)
- [ ] Ubah harga paket **Professional** di `/super-admin` (misal dari Rp 299.000 menjadi Rp 349.000).
- [ ] Buka halaman `/bisnis` → pastikan harga langsung berubah ke Rp 349.000 dan tombol WhatsApp otomatis membawa harga baru.
- [ ] Cek kartu **Estimasi MRR** di `/super-admin` ikut menyesuaikan harga paket terbaru.

### C. 1 Client = 1 Domain & Isolasi Session
- [ ] Buka domain klien A → pastikan landing page, bio, kalender, galeri, dan `manifest.json` hanya menampilkan data klien A.
- [ ] Login di domain klien A, lalu coba akses `/admin` di domain klien B → pastikan session tidak terbawa (wajib login ulang sebagai klien B).
- [ ] Upload 1 file di klien A → pastikan tersimpan di folder terisolasi `tenants/{slug_a}/...`.

### D. Masa Aktif / Trial, Penguncian Penuh & Pesan WA
- [ ] Set `trial_expires_at` ke **3 hari ke depan** → buka `/admin` klien, pastikan banner peringatan masa aktif muncul dengan tombol WA berisi nama usaha & domain.
- [ ] Set `trial_expires_at` ke **kemarin** (atau klik **Suspend**) → refresh halaman publik & `/admin` klien, pastikan langsung terkunci penuh ke `TenantLocked.tsx` dengan tombol WA.
- [ ] Klik **Perpanjang +30 Hari** / catat pembayaran di `/super-admin` → refresh domain klien, pastikan langsung terbuka normal.

### E. Pembatasan Kuota & Fitur per Paket
- [ ] Ubah paket klien ke **Starter** → cek menu AI Script / SPK / Thermal / Audit Log terkunci dengan badge `PRO` / `ENTERPRISE` dan tombol WA upgrade.
- [ ] Coba tambah kru ke-2 pada paket Starter (limit 1) → pastikan ditolak backend dengan pesan batas paket.
- [ ] Tambahkan `plan_overrides` (misal naikkan limit kru atau aktifkan `custom_domain`) dari `/super-admin` → pastikan limit di klien tersebut langsung berubah.

### F. Multi-Vendor Preset & Anti-Bentrok Kru/Aset
- [ ] Login sebagai klien dengan `vendor_type = mua` atau `decor` → pastikan menu khusus MC (*Music Bank*, *Wardrobe*) tersembunyi rapi dan label menyesuaikan profesi.
- [ ] Tambahkan 2 kru/aset pada 1 tenant → buat 1 event di tanggal & jam tertentu dengan Kru A → cek ketersediaan publik tetap **tersedia** (sisa Kru B), dan jika keduanya dipakai baru tampil **penuh/bentrok**.

### G. Public Live Stage & Vendor Cue (`/live/*`)
- [ ] Dari Event Command Center, klik **Generate Share Link** → buka `/live/stage/{token}` dan `/live/vendor/{token}` di jendela Incognito (tanpa login) → pastikan rundown tampil & ter-update.
- [ ] Klik **Revoke Link** → refresh halaman Incognito → pastikan akses langsung ditolak.

### H. Mode Bantuan Support Opt-in
- [ ] Klik **Buka Admin Bantuan** di `/super-admin` saat toggle di klien masih **OFF** → pastikan ditolak.
- [ ] Aktifkan toggle *"Izinkan Bantuan Support"* di klien → buka bantuan dari `/super-admin` → lakukan 1 aksi kecil → pastikan banner *"Mode Bantuan Support"* tampil dan aksi tercatat di Audit Log klien.

### I. Sandbox Demo 1-Klik, Tagihan MRR & Offboarding
- [ ] Dari `/bisnis`, klik **Coba Akun Demo** → masuk dengan 1 klik tanpa ketik password.
- [ ] Buat 1 event uji di demo → jalankan reset demo → pastikan data demo kembali rapi seperti semula.
- [ ] Catat 1 pembayaran di `/super-admin` → pastikan `trial_expires_at` otomatis bertambah, MRR terhitung, dan daftar jatuh tempo H-3 menampilkan tombol pengingat WA.
- [ ] Klik **Ekspor Arsip** pada klien uji → pastikan file arsip data + daftar media berhasil diunduh.

### J. Uji Penyempurnaan Fase 5 (Desktop & HP `390×844`)
- [ ] Buka domain klien dengan `vendor_type = mua` / `decor` / `wo` → pastikan footer, tombol portal, dan deskripsi di landing page menyesuaikan profesi (tidak lagi tertulis "Master of Ceremony" / "Portal MC").
- [ ] Upload 1 file galeri, bukti cashflow, atau musik pada klien A → pastikan file tersimpan di `tenants/{slug_a}/...` dan tetap tampil normal di browser.
- [ ] Di Event Command Center, buka detail event → centang/pilih kru bertugas → klik simpan → refresh halaman dan cek kru tetap terpilih.
- [ ] Dari halaman `/bisnis` dan `/login`, klik **Coba Akun Demo (1-Klik)** → langsung masuk ke `/admin` Sandbox Demo tanpa mengetik email/password (uji juga di HP `390×844`).
- [ ] Lakukan reload biasa (tanpa `Ctrl+Shift+R`) di `/` → pastikan aplikasi tidak pernah macet di layar loading.
- [ ] Cek tab Console/Issues DevTools di `/super-admin` & `/bisnis` → pastikan warning form input tanpa `id`/`name`/`<label>` sudah berkurang/bersih.
