-- BƯỚC 1: lớp học + hồ sơ người dùng + phân quyền
-- Chạy toàn bộ file này trong Supabase → SQL Editor.

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'student' check (role in ('student', 'teacher')),
  full_name text not null,
  student_code text unique,
  class_id uuid references public.classes(id) on delete set null,
  nickname text,
  created_at timestamptz not null default now()
);

create index if not exists profiles_class_idx on public.profiles(class_id);

-- Hàm kiểm tra giáo viên (security definer để tránh lặp vô hạn trong RLS)
create or replace function public.is_teacher()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'teacher');
$$;

alter table public.classes  enable row level security;
alter table public.profiles enable row level security;

-- classes: ai đã đăng nhập cũng xem được; chỉ giáo viên được sửa
drop policy if exists "classes_read"  on public.classes;
drop policy if exists "classes_write" on public.classes;
create policy "classes_read"  on public.classes for select to authenticated using (true);
create policy "classes_write" on public.classes for all    to authenticated
  using (public.is_teacher()) with check (public.is_teacher());

-- profiles: học sinh chỉ xem hồ sơ của mình; giáo viên xem tất cả
drop policy if exists "profiles_read_own"      on public.profiles;
drop policy if exists "profiles_read_teacher"  on public.profiles;
drop policy if exists "profiles_update_own"    on public.profiles;
drop policy if exists "profiles_write_teacher" on public.profiles;
create policy "profiles_read_own"      on public.profiles for select to authenticated using (id = auth.uid());
create policy "profiles_read_teacher"  on public.profiles for select to authenticated using (public.is_teacher());
create policy "profiles_update_own"    on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_write_teacher" on public.profiles for all to authenticated
  using (public.is_teacher()) with check (public.is_teacher());

-- Học sinh chỉ được tự sửa cột nickname (không tự đổi role, lớp, mã HS)
revoke update on public.profiles from authenticated;
grant  update (nickname) on public.profiles to authenticated;
-- Giáo viên ghi dữ liệu qua máy chủ (service role) nên không cần cấp thêm.

-- ===== TẠO TÀI KHOẢN GIÁO VIÊN ĐẦU TIÊN =====
-- 1) Supabase → Authentication → Users → Add user (nhập email + mật khẩu, tick "Auto confirm").
-- 2) Chạy lệnh dưới, thay email và họ tên:
--
-- insert into public.profiles (id, role, full_name)
-- select id, 'teacher', 'Họ và tên giáo viên' from auth.users where email = 'email-cua-ban@example.com';
