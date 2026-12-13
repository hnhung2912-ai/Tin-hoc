-- BƯỚC 6: kiến thức trọng tâm (bài học, file đính kèm, flashcard, đánh dấu ôn lại)
-- Dán toàn bộ vào Supabase → SQL Editor → Run. Chạy lại nhiều lần không sao.

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  grade smallint not null check (grade between 1 and 12),
  topic text not null default '' check (char_length(topic) <= 200),
  summary text not null default '' check (char_length(summary) <= 400),
  content text not null default '' check (char_length(content) <= 30000),
  published boolean not null default true,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists lessons_grade_idx on public.lessons(grade);

create table if not exists public.lesson_files (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  file_path text not null,
  file_name text not null,
  file_size bigint,
  is_image boolean not null default false,
  is_video boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists lesson_files_lesson_idx on public.lesson_files(lesson_id);

create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  front text not null check (char_length(front) between 1 and 300),
  back text not null check (char_length(back) between 1 and 600),
  position int not null default 0
);
create index if not exists flashcards_lesson_idx on public.flashcards(lesson_id, position);

create table if not exists public.lesson_bookmarks (
  student_id uuid not null references public.profiles(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (student_id, lesson_id)
);

alter table public.lessons          enable row level security;
alter table public.lesson_files     enable row level security;
alter table public.flashcards       enable row level security;
alter table public.lesson_bookmarks enable row level security;

-- Học sinh chỉ thấy bài đã đăng; giáo viên thấy tất cả và được sửa
drop policy if exists "lessons_read"          on public.lessons;
drop policy if exists "lessons_teacher_write" on public.lessons;
create policy "lessons_read" on public.lessons for select to authenticated using (published or public.is_teacher());
create policy "lessons_teacher_write" on public.lessons for all to authenticated
  using (public.is_teacher()) with check (public.is_teacher());

drop policy if exists "lesson_files_read"          on public.lesson_files;
drop policy if exists "lesson_files_teacher_write" on public.lesson_files;
create policy "lesson_files_read" on public.lesson_files for select to authenticated
  using (exists (select 1 from public.lessons l where l.id = lesson_id and (l.published or public.is_teacher())));
create policy "lesson_files_teacher_write" on public.lesson_files for all to authenticated
  using (public.is_teacher()) with check (public.is_teacher());

drop policy if exists "flashcards_read"          on public.flashcards;
drop policy if exists "flashcards_teacher_write" on public.flashcards;
create policy "flashcards_read" on public.flashcards for select to authenticated
  using (exists (select 1 from public.lessons l where l.id = lesson_id and (l.published or public.is_teacher())));
create policy "flashcards_teacher_write" on public.flashcards for all to authenticated
  using (public.is_teacher()) with check (public.is_teacher());

-- Đánh dấu "cần ôn lại": mỗi học sinh chỉ thấy và sửa dấu của mình
drop policy if exists "bookmarks_own" on public.lesson_bookmarks;
create policy "bookmarks_own" on public.lesson_bookmarks for all to authenticated
  using (student_id = auth.uid()) with check (student_id = auth.uid());

grant select, insert, update, delete on public.lessons, public.lesson_files, public.flashcards to authenticated;
grant select, insert, delete on public.lesson_bookmarks to authenticated;
grant all on public.lessons, public.lesson_files, public.flashcards, public.lesson_bookmarks to service_role;

-- Kho file bài giảng: riêng tư, ai đăng nhập cũng xem được, chỉ giáo viên tải lên/xóa
insert into storage.buckets (id, name, public, file_size_limit)
values ('knowledge', 'knowledge', false, 52428800)
on conflict (id) do update set public = false, file_size_limit = 52428800;

drop policy if exists "knowledge_read"           on storage.objects;
drop policy if exists "knowledge_teacher_insert" on storage.objects;
drop policy if exists "knowledge_teacher_delete" on storage.objects;
create policy "knowledge_read" on storage.objects for select to authenticated
  using (bucket_id = 'knowledge');
create policy "knowledge_teacher_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'knowledge' and public.is_teacher()
    and lower(storage.extension(name)) in ('docx','doc','pptx','ppt','xlsx','xls','pdf','jpg','jpeg','png','webp','mp4','webm','mov'));
create policy "knowledge_teacher_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'knowledge' and public.is_teacher());
