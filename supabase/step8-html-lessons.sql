-- BƯỚC 8: bài giảng điện tử tương tác (file HTML) + lưu tiến độ làm bài của học sinh
-- Dán toàn bộ vào Supabase → SQL Editor → Run. Chạy lại nhiều lần không sao.

create table if not exists public.html_lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  grade smallint not null check (grade between 1 and 12),
  topic text not null default '' check (char_length(topic) <= 200),
  description text not null default '' check (char_length(description) <= 1000),
  html text not null check (char_length(html) <= 3500000),
  size_bytes int not null default 0,
  published boolean not null default true,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists html_lessons_grade_idx on public.html_lessons(grade);

-- Tiến độ làm bài của từng học sinh trong từng bài giảng (các ô đã nhập, kết quả đã làm...)
create table if not exists public.html_lesson_state (
  lesson_id uuid not null references public.html_lessons(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (lesson_id, student_id)
);

alter table public.html_lessons      enable row level security;
alter table public.html_lesson_state enable row level security;

drop policy if exists "html_lessons_read"  on public.html_lessons;
create policy "html_lessons_read" on public.html_lessons for select to authenticated
  using (published or public.is_teacher());

drop policy if exists "html_state_own"     on public.html_lesson_state;
drop policy if exists "html_state_teacher" on public.html_lesson_state;
create policy "html_state_own" on public.html_lesson_state for select to authenticated using (student_id = auth.uid());
create policy "html_state_teacher" on public.html_lesson_state for select to authenticated using (public.is_teacher());

-- Người dùng KHÔNG đọc được cột html trực tiếp; chỉ máy chủ phát nội dung (trong khung cách ly) cho người đã đăng nhập.
revoke all on public.html_lessons from authenticated, anon;
grant select (id, title, grade, topic, description, published, size_bytes, created_by, created_at, updated_at)
  on public.html_lessons to authenticated;
grant select on public.html_lesson_state to authenticated;
grant all on public.html_lessons, public.html_lesson_state to service_role;

notify pgrst, 'reload schema';
