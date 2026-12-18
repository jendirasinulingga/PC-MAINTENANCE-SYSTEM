/* ==========================================================
   config.js — Konfigurasi aplikasi (dipisahkan dari kode utama)
   ----------------------------------------------------------
   PENTING:
   - Isi hanya URL proyek dan ANON / PUBLISHABLE key Supabase.
   - JANGAN PERNAH menaruh Service Role Key di file ini.
   - Jika SUPABASE_URL / SUPABASE_ANON_KEY dikosongkan,
     aplikasi berjalan dalam MODE DEMO (LocalStorage, data
     hanya ada di browser ini dan TIDAK tersinkron antarperangkat).
   ========================================================== */
window.APP_CONFIG = {
  // Contoh: 'https://abcdefghijkl.supabase.co'
  SUPABASE_URL: 'https://cxrabfbakqlgufoslkwh.supabase.co/rest/v1/',
  // Anon / publishable key (aman untuk frontend jika RLS aktif)
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImN4cmFiZmJha3FsZ3Vmb3Nsa3doIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1MjEzOTksImV4cCI6MjExMzA5NzM5OX0.kXmYjkp9Cd9kdmm5HwVPtmkw4Xf2xHp2fZxTvL-xcrc',

  // Opsional: alamat utama website untuk isi QR Code.
  // Contoh: 'https://username.github.io/pc-maintenance/'
  // Jika kosong, dipakai alamat halaman yang sedang dibuka.
  BASE_URL: '',

  TIMEZONE: 'Asia/Jakarta',
  DEFAULT_INTERVAL_DAYS: 90,        // interval preventive maintenance bawaan (hari)
  PHOTO_BUCKET: 'pc-photos',        // nama bucket Supabase Storage
  NOTIFY_CHECK_MINUTES: 30,         // seberapa sering jadwal dicek ulang saat website terbuka

  // Pendaftaran akun dari halaman login. Disarankan false:
  // buat akun lewat Supabase Dashboard > Authentication > Users.
  ALLOW_SIGNUP: false,

  // Sesuai spesifikasi, laporan untuk Administrator. Ubah ke true jika teknisi boleh melihat laporan.
  TECHNICIAN_CAN_VIEW_REPORTS: false
};
