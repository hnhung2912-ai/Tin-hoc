-- BƯỚC 7: trò chơi dạng gắn link (Wordwall, Quizizz, Kahoot, LearningApps...)
-- Dán toàn bộ vào Supabase → SQL Editor → Run. Chạy lại nhiều lần không sao.

alter table public.game_sets add column if not exists url text;

alter table public.game_sets drop constraint if exists game_sets_url_check;
alter table public.game_sets add constraint game_sets_url_check
  check (url is null or (url like 'https://%' and char_length(url) <= 500));

alter table public.game_sets drop constraint if exists game_sets_type_check;
alter table public.game_sets add constraint game_sets_type_check
  check (type in ('quiz', 'match', 'order', 'crossword', 'link'));

notify pgrst, 'reload schema';
