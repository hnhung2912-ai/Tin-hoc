-- BƯỚC 6b: thay thẻ ghi nhớ bằng câu hỏi trắc nghiệm nhanh cho mỗi bài kiến thức
-- Dán toàn bộ vào Supabase → SQL Editor → Run. Chạy lại nhiều lần không sao.
-- (Bảng flashcards cũ được giữ nguyên, không bị xóa.)

create table if not exists public.lesson_questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  question text not null check (char_length(question) between 1 and 400),
  options text[] not null check (array_length(options, 1) between 2 and 4),
  correct_index smallint not null check (correct_index between 0 and 3),
  explanation text not null default '' check (char_length(explanation) <= 400),
  position int not null default 0,
  check (correct_index < array_length(options, 1))
);
create index if not exists lesson_questions_lesson_idx on public.lesson_questions(lesson_id, position);

alter table public.lesson_questions enable row level security;

drop policy if exists "lesson_questions_read"          on public.lesson_questions;
drop policy if exists "lesson_questions_teacher_write" on public.lesson_questions;
create policy "lesson_questions_read" on public.lesson_questions for select to authenticated
  using (exists (select 1 from public.lessons l where l.id = lesson_id and (l.published or public.is_teacher())));
create policy "lesson_questions_teacher_write" on public.lesson_questions for all to authenticated
  using (public.is_teacher()) with check (public.is_teacher());

grant select, insert, update, delete on public.lesson_questions to authenticated;
grant all on public.lesson_questions to service_role;

notify pgrst, 'reload schema';
