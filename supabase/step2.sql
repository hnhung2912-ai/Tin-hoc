-- BƯỚC 2: giao bài, nộp bài, chấm bài, kho lưu file
-- Dán toàn bộ vào Supabase → SQL Editor → Run. Chạy lại nhiều lần không sao.

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  description text not null default '',
  class_id uuid not null references public.classes(id) on delete cascade,
  due_at timestamptz not null,
  allow_late boolean not null default false,
  allowed_types text[] not null default array['word','powerpoint','excel','pdf','image','video','link'],
  max_score numeric not null default 10,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists assignments_class_idx on public.assignments(class_id);

create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.assignments(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  file_path text,
  file_name text,
  file_size bigint,
  link_url text,
  submitted_at timestamptz not null default now(),
  is_late boolean not null default false,
  score numeric,
  feedback text,
  graded_at timestamptz,
  unique (assignment_id, student_id)
);
create index if not exists submissions_assignment_idx on public.submissions(assignment_id);

alter table public.assignments enable row level security;
alter table public.submissions enable row level security;

drop policy if exists "assignments_read_class"   on public.assignments;
drop policy if exists "assignments_read_teacher" on public.assignments;
create policy "assignments_read_class" on public.assignments for select to authenticated
  using (class_id = (select class_id from public.profiles where id = auth.uid()));
create policy "assignments_read_teacher" on public.assignments for select to authenticated
  using (public.is_teacher());

drop policy if exists "submissions_read_own"     on public.submissions;
drop policy if exists "submissions_read_teacher" on public.submissions;
create policy "submissions_read_own" on public.submissions for select to authenticated
  using (student_id = auth.uid());
create policy "submissions_read_teacher" on public.submissions for select to authenticated
  using (public.is_teacher());

-- Mọi thao tác ghi đi qua máy chủ (service_role); người dùng chỉ được đọc.
grant select on public.assignments, public.submissions to authenticated;
grant all on public.assignments, public.submissions to service_role;

-- Kho lưu file bài nộp: riêng tư, mỗi file tối đa 50 MB (mức tối đa của gói miễn phí)
insert into storage.buckets (id, name, public, file_size_limit)
values ('submissions', 'submissions', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;
