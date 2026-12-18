-- =====================================================================
-- PC MAINTENANCE SYSTEM — Skema Database Supabase (PostgreSQL)
-- Jalankan SELURUH file ini di: Supabase Dashboard > SQL Editor > New query > Run
-- Aman dijalankan ulang (idempotent) pada sebagian besar bagian.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- 1. TABEL
-- ---------------------------------------------------------------------

create table if not exists public.laboratories (
  id          text primary key,                       -- 'LAB1', 'LAB2'
  name        text not null,
  description text,
  created_at  timestamptz not null default now()
);

create table if not exists public.profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  email      text,
  full_name  text,
  role       text not null default 'teknisi' check (role in ('admin','teknisi')),
  created_at timestamptz not null default now()
);

create table if not exists public.computers (
  id              text primary key check (id ~ '^[A-Z0-9][A-Z0-9_-]*$'),   -- LAB1-PC-001
  name            text not null,
  lab_id          text not null references public.laboratories(id) on update cascade on delete restrict,
  desk_no         text,
  processor       text,
  ram             text,
  storage         text,
  os              text,
  condition       text not null default 'Belum Diperiksa'
                  check (condition in ('Baik','Perlu Maintenance','Rusak','Belum Diperiksa')),
  registered_date date not null default current_date,
  photo_url       text,
  notes           text,
  is_demo         boolean not null default false,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.maintenance_schedules (
  id            uuid primary key default gen_random_uuid(),
  computer_id   text not null unique references public.computers(id) on update cascade on delete cascade,
  lab_id        text not null references public.laboratories(id) on update cascade,
  last_date     date,
  interval_days integer not null default 90 check (interval_days between 1 and 3650),
  next_date     date not null,
  status        text not null default 'Terjadwal',   -- status tampilan dihitung aplikasi (zona waktu Asia/Jakarta)
  is_demo       boolean not null default false,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.maintenance_records (
  id               uuid primary key default gen_random_uuid(),
  computer_id      text not null references public.computers(id) on update cascade on delete cascade,
  lab_id           text not null references public.laboratories(id) on update cascade,
  maintenance_date date not null,
  maintenance_type text not null default 'Preventive' check (maintenance_type in ('Preventive','Korektif','Inspeksi')),
  components       text,
  result           text check (result in ('Baik','Perlu Maintenance','Rusak','Belum Diperiksa')),
  damage_found     text,
  action_taken     text,
  technician       text not null,
  notes            text,
  photo_url        text,
  is_demo          boolean not null default false,
  created_by       uuid default auth.uid(),
  created_at       timestamptz not null default now()
);

create table if not exists public.maintenance_checklists (
  id          uuid primary key default gen_random_uuid(),
  record_id   uuid not null references public.maintenance_records(id) on delete cascade,
  computer_id text not null references public.computers(id) on update cascade on delete cascade,
  lab_id      text not null references public.laboratories(id) on update cascade,
  items       jsonb not null,            -- {"casing":"Baik","kipas":"Rusak",...}
  is_demo     boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.temperature_logs (
  id             uuid primary key default gen_random_uuid(),
  computer_id    text not null references public.computers(id) on update cascade on delete cascade,
  lab_id         text not null references public.laboratories(id) on update cascade,
  record_id      uuid references public.maintenance_records(id) on delete set null,
  measured_at    date not null,
  temp_before    numeric(5,1),
  temp_after     numeric(5,1),
  test_condition text check (test_condition in ('Idle','Workload')),
  software       text,
  technician     text,
  notes          text,
  is_demo        boolean not null default false,
  created_at     timestamptz not null default now(),
  check (temp_before is not null or temp_after is not null)
);

create table if not exists public.damage_records (
  id          uuid primary key default gen_random_uuid(),
  computer_id text not null references public.computers(id) on update cascade on delete cascade,
  lab_id      text not null references public.laboratories(id) on update cascade,
  record_id   uuid references public.maintenance_records(id) on delete set null,
  component   text,
  description text,
  severity    text not null default 'Rusak' check (severity in ('Perlu perawatan','Rusak')),
  status      text not null default 'Terbuka' check (status in ('Terbuka','Selesai')),
  resolved_at date,
  is_demo     boolean not null default false,
  created_at  timestamptz not null default now()
);

create table if not exists public.notifications (
  id           uuid primary key default gen_random_uuid(),
  computer_id  text not null references public.computers(id) on update cascade on delete cascade,
  lab_id       text not null references public.laboratories(id) on update cascade,
  schedule_id  uuid references public.maintenance_schedules(id) on delete cascade,   -- identitas jadwal terkait
  notif_type   text not null check (notif_type in ('H-7','H-3','H0','TERLAMBAT','SELESAI')),
  message      text not null,
  due_date     date,
  is_read      boolean not null default false,
  is_done      boolean not null default false,        -- status penyelesaian
  schedule_key text not null unique,                  -- mencegah notifikasi ganda untuk jadwal yang sama
  is_demo      boolean not null default false,
  created_at   timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. INDEX
-- ---------------------------------------------------------------------
create index if not exists idx_computers_lab        on public.computers(lab_id);
create index if not exists idx_computers_condition  on public.computers(condition);
create index if not exists idx_sched_next           on public.maintenance_schedules(next_date);
create index if not exists idx_sched_lab            on public.maintenance_schedules(lab_id);
create index if not exists idx_records_pc_date      on public.maintenance_records(computer_id, maintenance_date desc);
create index if not exists idx_records_lab          on public.maintenance_records(lab_id);
create index if not exists idx_checklists_record    on public.maintenance_checklists(record_id);
create index if not exists idx_temps_pc_date        on public.temperature_logs(computer_id, measured_at desc);
create index if not exists idx_damage_pc_status     on public.damage_records(computer_id, status);
create index if not exists idx_notif_unread         on public.notifications(is_read, created_at desc);
create index if not exists idx_notif_lab            on public.notifications(lab_id);
create index if not exists idx_notif_schedule       on public.notifications(schedule_id);

-- ---------------------------------------------------------------------
-- 3. FUNGSI BANTU PERAN (dipakai RLS)
-- ---------------------------------------------------------------------
create or replace function public.app_role()
returns text language sql stable security definer set search_path = public as
$$ select role from public.profiles where id = auth.uid() $$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select role from public.profiles where id = auth.uid()) = 'admin', false) $$;

create or replace function public.is_staff()
returns boolean language sql stable security definer set search_path = public as
$$ select coalesce((select role from public.profiles where id = auth.uid()) in ('admin','teknisi'), false) $$;

-- ---------------------------------------------------------------------
-- 4. TRIGGER
-- ---------------------------------------------------------------------

-- 4a. Profil otomatis saat akun dibuat. Akun PERTAMA menjadi admin, berikutnya teknisi.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id, new.email,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)),
    case when exists (select 1 from public.profiles) then 'teknisi' else 'admin' end
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4b. updated_at otomatis
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

drop trigger if exists trg_computers_updated on public.computers;
create trigger trg_computers_updated before update on public.computers
  for each row execute function public.set_updated_at();
drop trigger if exists trg_sched_updated on public.maintenance_schedules;
create trigger trg_sched_updated before update on public.maintenance_schedules
  for each row execute function public.set_updated_at();

-- 4c. Penjaga kolom: teknisi hanya boleh mengubah kolom tertentu.
--     (auth.uid() null = koneksi langsung / SQL Editor, tidak dibatasi)
create or replace function public.guard_computers_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then return new; end if;
  if (to_jsonb(new) - 'condition' - 'updated_at') is distinct from (to_jsonb(old) - 'condition' - 'updated_at') then
    raise exception 'Teknisi hanya boleh memperbarui kondisi komputer';
  end if;
  return new;
end $$;
drop trigger if exists trg_guard_computers on public.computers;
create trigger trg_guard_computers before update on public.computers
  for each row execute function public.guard_computers_update();

create or replace function public.guard_schedule_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then return new; end if;
  if new.interval_days is distinct from old.interval_days
     or new.computer_id is distinct from old.computer_id
     or new.lab_id is distinct from old.lab_id then
    raise exception 'Hanya administrator yang boleh mengubah interval maintenance';
  end if;
  return new;
end $$;
drop trigger if exists trg_guard_schedule on public.maintenance_schedules;
create trigger trg_guard_schedule before update on public.maintenance_schedules
  for each row execute function public.guard_schedule_update();

create or replace function public.guard_profile_update()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or public.is_admin() then return new; end if;
  if new.role is distinct from old.role or new.id is distinct from old.id then
    raise exception 'Hanya administrator yang boleh mengubah peran pengguna';
  end if;
  return new;
end $$;
drop trigger if exists trg_guard_profile on public.profiles;
create trigger trg_guard_profile before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ---------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.laboratories          enable row level security;
alter table public.profiles              enable row level security;
alter table public.computers             enable row level security;
alter table public.maintenance_schedules enable row level security;
alter table public.maintenance_records   enable row level security;
alter table public.maintenance_checklists enable row level security;
alter table public.temperature_logs      enable row level security;
alter table public.damage_records        enable row level security;
alter table public.notifications         enable row level security;

-- Bersihkan kebijakan lama agar skrip bisa dijalankan ulang
do $$
declare p record;
begin
  for p in select schemaname, tablename, policyname from pg_policies
           where schemaname = 'public'
             and tablename in ('laboratories','profiles','computers','maintenance_schedules','maintenance_records',
                               'maintenance_checklists','temperature_logs','damage_records','notifications')
  loop
    execute format('drop policy if exists %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;
end $$;

-- profiles: lihat milik sendiri (admin: semua); ubah milik sendiri / admin; hapus admin
create policy profiles_select on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy profiles_update on public.profiles for update to authenticated using (id = auth.uid() or public.is_admin()) with check (id = auth.uid() or public.is_admin());
create policy profiles_delete on public.profiles for delete to authenticated using (public.is_admin());

-- laboratories & computers: semua staf membaca; hanya admin menulis
-- (teknisi boleh UPDATE computers, tetapi trigger guard hanya mengizinkan kolom "condition")
create policy labs_select on public.laboratories for select to authenticated using (public.is_staff());
create policy labs_insert on public.laboratories for insert to authenticated with check (public.is_admin());
create policy labs_update on public.laboratories for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy labs_delete on public.laboratories for delete to authenticated using (public.is_admin());

create policy pc_select on public.computers for select to authenticated using (public.is_staff());
create policy pc_insert on public.computers for insert to authenticated with check (public.is_admin());
create policy pc_update on public.computers for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy pc_delete on public.computers for delete to authenticated using (public.is_admin());

-- jadwal: staf membaca & memperbarui tanggal (trigger melindungi interval); admin membuat/menghapus
create policy sched_select on public.maintenance_schedules for select to authenticated using (public.is_staff());
create policy sched_insert on public.maintenance_schedules for insert to authenticated with check (public.is_admin());
create policy sched_update on public.maintenance_schedules for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy sched_delete on public.maintenance_schedules for delete to authenticated using (public.is_admin());

-- riwayat, checklist, temperatur: staf membaca & menambah; hanya admin mengubah/menghapus
create policy rec_select on public.maintenance_records for select to authenticated using (public.is_staff());
create policy rec_insert on public.maintenance_records for insert to authenticated with check (public.is_staff());
create policy rec_update on public.maintenance_records for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy rec_delete on public.maintenance_records for delete to authenticated using (public.is_admin());

create policy chk_select on public.maintenance_checklists for select to authenticated using (public.is_staff());
create policy chk_insert on public.maintenance_checklists for insert to authenticated with check (public.is_staff());
create policy chk_update on public.maintenance_checklists for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy chk_delete on public.maintenance_checklists for delete to authenticated using (public.is_admin());

create policy temp_select on public.temperature_logs for select to authenticated using (public.is_staff());
create policy temp_insert on public.temperature_logs for insert to authenticated with check (public.is_staff());
create policy temp_update on public.temperature_logs for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy temp_delete on public.temperature_logs for delete to authenticated using (public.is_admin());

-- kerusakan & notifikasi: staf membaca, menambah, memperbarui (status); admin menghapus
create policy dmg_select on public.damage_records for select to authenticated using (public.is_staff());
create policy dmg_insert on public.damage_records for insert to authenticated with check (public.is_staff());
create policy dmg_update on public.damage_records for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy dmg_delete on public.damage_records for delete to authenticated using (public.is_admin());

create policy ntf_select on public.notifications for select to authenticated using (public.is_staff());
create policy ntf_insert on public.notifications for insert to authenticated with check (public.is_staff());
create policy ntf_update on public.notifications for update to authenticated using (public.is_staff()) with check (public.is_staff());
create policy ntf_delete on public.notifications for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------
-- 6. STORAGE (foto komputer & dokumentasi) — bucket publik untuk BACA
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('pc-photos', 'pc-photos', true)
on conflict (id) do nothing;

drop policy if exists "pc_photos_read"   on storage.objects;
drop policy if exists "pc_photos_insert" on storage.objects;
drop policy if exists "pc_photos_update" on storage.objects;
drop policy if exists "pc_photos_delete" on storage.objects;

create policy "pc_photos_read"   on storage.objects for select using (bucket_id = 'pc-photos');
create policy "pc_photos_insert" on storage.objects for insert to authenticated with check (bucket_id = 'pc-photos' and public.is_staff());
create policy "pc_photos_update" on storage.objects for update to authenticated using (bucket_id = 'pc-photos' and public.is_admin());
create policy "pc_photos_delete" on storage.objects for delete to authenticated using (bucket_id = 'pc-photos' and public.is_admin());

-- ---------------------------------------------------------------------
-- 7. DATA AWAL: dua laboratorium
-- ---------------------------------------------------------------------
insert into public.laboratories (id, name, description) values
  ('LAB1', 'Laboratorium Komputer 1', 'Sekitar 40–45 unit komputer'),
  ('LAB2', 'Laboratorium Komputer 2', 'Sekitar 40–45 unit komputer')
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- 8. (OPSIONAL) Buat 45 komputer per lab sekaligus lewat SQL.
--    Alternatif: gunakan menu Pengaturan > "Buat komputer otomatis" di aplikasi.
--    Hapus tanda komentar jika ingin memakainya.
-- ---------------------------------------------------------------------
-- insert into public.computers (id, name, lab_id, desk_no)
-- select 'LAB1-PC-' || lpad(g::text, 3, '0'), 'PC Lab 1 - ' || lpad(g::text, 3, '0'), 'LAB1', g::text
-- from generate_series(1, 45) g on conflict (id) do nothing;
-- insert into public.computers (id, name, lab_id, desk_no)
-- select 'LAB2-PC-' || lpad(g::text, 3, '0'), 'PC Lab 2 - ' || lpad(g::text, 3, '0'), 'LAB2', g::text
-- from generate_series(1, 45) g on conflict (id) do nothing;
-- insert into public.maintenance_schedules (computer_id, lab_id, interval_days, next_date)
-- select id, lab_id, 90, current_date + 7 from public.computers
-- where id not in (select computer_id from public.maintenance_schedules);

-- ---------------------------------------------------------------------
-- 9. MENJADIKAN SESEORANG ADMIN (jika perlu), ganti email:
-- ---------------------------------------------------------------------
-- update public.profiles set role = 'admin' where email = 'email@anda.com';
