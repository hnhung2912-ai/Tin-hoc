-- BƯỚC 3 + 4 + 5: ngân hàng câu hỏi, kiểm tra 15 phút, trò chơi ôn tập, nhật ký chatbot
-- Dán toàn bộ vào Supabase → SQL Editor → Run. Chạy lại nhiều lần không sao.
-- (Cần đã chạy schema.sql, step2.sql, step6.sql trước.)

------------------------------------------------------------------ BƯỚC 3
create table if not exists public.bank_questions (
  id uuid primary key default gen_random_uuid(),
  grade smallint not null check (grade between 1 and 12),
  topic text not null default '' check (char_length(topic) <= 200),
  question text not null check (char_length(question) between 1 and 600),
  options text[] not null check (array_length(options, 1) between 2 and 4),
  correct_index smallint not null check (correct_index between 0 and 3),
  explanation text not null default '' check (char_length(explanation) <= 600),
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (correct_index < array_length(options, 1))
);
create index if not exists bank_questions_grade_idx on public.bank_questions(grade, topic);

create table if not exists public.exams (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  class_id uuid not null references public.classes(id) on delete cascade,
  duration_min int not null check (duration_min between 1 and 180),
  open_at timestamptz not null,
  close_at timestamptz not null,
  max_attempts int not null default 1 check (max_attempts between 1 and 10),
  show_answers text not null default 'after_submit' check (show_answers in ('never', 'after_submit', 'after_close')),
  shuffle boolean not null default true,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  check (close_at > open_at)
);
create index if not exists exams_class_idx on public.exams(class_id);

-- Bản chụp câu hỏi tại thời điểm tạo đề (sửa/xóa ngân hàng sau đó không làm đổi đề đã giao)
create table if not exists public.exam_questions (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  question text not null,
  options text[] not null,
  correct_index smallint not null,
  explanation text not null default '',
  position int not null default 0
);
create index if not exists exam_questions_exam_idx on public.exam_questions(exam_id, position);

create table if not exists public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  exam_id uuid not null references public.exams(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  attempt_no int not null default 1,
  started_at timestamptz not null default now(),
  deadline_at timestamptz not null,
  submitted_at timestamptz,
  answers jsonb not null default '{}'::jsonb,
  layout jsonb not null default '{}'::jsonb,
  score numeric,
  correct_count int,
  total int,
  overtime boolean not null default false,
  unique (exam_id, student_id, attempt_no)
);
create index if not exists exam_attempts_exam_idx on public.exam_attempts(exam_id);

------------------------------------------------------------------ BƯỚC 4
create table if not exists public.game_sets (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  type text not null check (type in ('quiz', 'match', 'order', 'crossword')),
  grade smallint not null check (grade between 1 and 12),
  topic text not null default '' check (char_length(topic) <= 200),
  data jsonb not null default '{}'::jsonb,
  published boolean not null default true,
  created_by uuid default auth.uid() references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.game_sets(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  question_ids uuid[] not null,
  answered jsonb not null default '{}'::jsonb,
  score int not null default 0,
  started_at timestamptz not null default now(),
  finished_at timestamptz
);

create table if not exists public.game_scores (
  id uuid primary key default gen_random_uuid(),
  game_id uuid not null references public.game_sets(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  score int not null check (score >= 0),
  duration_ms int,
  detail jsonb,
  created_at timestamptz not null default now()
);
create index if not exists game_scores_game_idx on public.game_scores(game_id, score desc);
create index if not exists game_scores_student_idx on public.game_scores(student_id);

------------------------------------------------------------------ BƯỚC 5
create table if not exists public.chat_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  question text not null,
  answer text not null,
  mode text not null default 'ai',
  created_at timestamptz not null default now()
);
create index if not exists chat_logs_user_idx on public.chat_logs(user_id, created_at desc);

------------------------------------------------------------------ PHÂN QUYỀN
alter table public.bank_questions enable row level security;
alter table public.exams          enable row level security;
alter table public.exam_questions enable row level security;
alter table public.exam_attempts  enable row level security;
alter table public.game_sets      enable row level security;
alter table public.game_sessions  enable row level security;
alter table public.game_scores    enable row level security;
alter table public.chat_logs      enable row level security;

drop policy if exists "bank_teacher_all" on public.bank_questions;
create policy "bank_teacher_all" on public.bank_questions for all to authenticated
  using (public.is_teacher()) with check (public.is_teacher());

drop policy if exists "exams_read_class"   on public.exams;
drop policy if exists "exams_read_teacher" on public.exams;
create policy "exams_read_class" on public.exams for select to authenticated
  using (class_id = (select class_id from public.profiles where id = auth.uid()));
create policy "exams_read_teacher" on public.exams for select to authenticated using (public.is_teacher());

-- Đáp án đề thi: chỉ giáo viên đọc trực tiếp; học sinh chỉ nhận qua máy chủ sau khi nộp bài
drop policy if exists "exam_questions_teacher" on public.exam_questions;
create policy "exam_questions_teacher" on public.exam_questions for select to authenticated using (public.is_teacher());

drop policy if exists "attempts_read_own"     on public.exam_attempts;
drop policy if exists "attempts_read_teacher" on public.exam_attempts;
create policy "attempts_read_own" on public.exam_attempts for select to authenticated using (student_id = auth.uid());
create policy "attempts_read_teacher" on public.exam_attempts for select to authenticated using (public.is_teacher());

drop policy if exists "games_read"        on public.game_sets;
drop policy if exists "games_teacher_all" on public.game_sets;
create policy "games_read" on public.game_sets for select to authenticated using (published or public.is_teacher());
create policy "games_teacher_all" on public.game_sets for all to authenticated
  using (public.is_teacher()) with check (public.is_teacher());

drop policy if exists "chat_logs_teacher" on public.chat_logs;
create policy "chat_logs_teacher" on public.chat_logs for select to authenticated using (public.is_teacher());

grant select, insert, update, delete on public.bank_questions to authenticated;
grant select on public.exams, public.exam_questions, public.exam_attempts to authenticated;
grant select, insert, update, delete on public.game_sets to authenticated;
grant select on public.chat_logs to authenticated;
grant all on public.bank_questions, public.exams, public.exam_questions, public.exam_attempts,
  public.game_sets, public.game_sessions, public.game_scores, public.chat_logs to service_role;

notify pgrst, 'reload schema';
