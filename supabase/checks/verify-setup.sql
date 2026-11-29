-- CRAFT: проверка настройки Supabase. Только чтение: ничего не создаёт и не меняет, запускать можно сколько угодно раз.
-- Как пользоваться: вставить в SQL Editor и нажать Run. В первой строке итог, строки «НЕТ» идут выше строк «ok».
-- Строка про роль admin станет «ok» после выдачи роли (docs/launch-readiness.md, раздел «Первый запуск»).
with
tables(name) as (
  values ('profiles'), ('student_projects'), ('enrollments'), ('lesson_progress'), ('assignment_submissions'),
         ('mentor_feedback'), ('chat_threads'), ('chat_messages'), ('chat_reads')
),
policies(tbl, pol) as (
  values
    ('enrollments', 'Staff can read all enrollments'),
    ('enrollments', 'Users can join the waitlist'),
    ('chat_threads', 'Students can read their own chat thread'),
    ('chat_threads', 'Staff can read all chat threads'),
    ('chat_threads', 'Admins can open chat threads'),
    ('chat_threads', 'Admins can close and reopen chat threads'),
    ('chat_messages', 'Students can read their own chat messages'),
    ('chat_messages', 'Staff can read all chat messages'),
    ('chat_messages', 'Students can write in their open chat thread'),
    ('chat_messages', 'Staff can reply in open chat threads'),
    ('chat_reads', 'Users can read their own chat read marks'),
    ('chat_reads', 'Users can mark their visible chat threads as read'),
    ('chat_reads', 'Users can update their own chat read marks')
),
checks(sort, name, ok) as (
  select 1, 'таблица ' || t.name, to_regclass('public.' || t.name) is not null
  from tables t
  union all
  select 2, 'RLS включён: ' || t.name,
         coalesce((select c.relrowsecurity from pg_class c where c.oid = to_regclass('public.' || t.name)), false)
  from tables t
  union all
  select 3, 'политика «' || p.pol || '» (' || p.tbl || ')',
         exists (select 1 from pg_policies x where x.schemaname = 'public' and x.tablename = p.tbl and x.policyname = p.pol)
  from policies p
  union all
  select 4, 'функция my_chat_message_count', to_regprocedure('public.my_chat_message_count(interval)') is not null
  union all
  select 4, 'функция touch_chat_thread', to_regprocedure('public.touch_chat_thread()') is not null
  union all
  select 4, 'триггер on_chat_message_created',
         exists (select 1 from pg_trigger g where g.tgname = 'on_chat_message_created'
                 and g.tgrelid = to_regclass('public.chat_messages') and not g.tgisinternal)
  union all
  select 4, 'ограничение lesson_progress_known_curriculum',
         exists (select 1 from pg_constraint k where k.conname = 'lesson_progress_known_curriculum'
                 and k.conrelid = to_regclass('public.lesson_progress'))
  union all
  select 4, 'ограничение assignment_submissions_known_curriculum',
         exists (select 1 from pg_constraint k where k.conname = 'assignment_submissions_known_curriculum'
                 and k.conrelid = to_regclass('public.assignment_submissions'))
  union all
  select 5, 'работы: наставник меняет только status',
         case when to_regclass('public.assignment_submissions') is null then false
              else has_column_privilege('authenticated', 'public.assignment_submissions', 'status', 'update')
                   and not has_column_privilege('authenticated', 'public.assignment_submissions', 'response', 'update') end
  union all
  select 5, 'чат: сообщение можно написать, но нельзя изменить',
         case when to_regclass('public.chat_messages') is null then false
              else has_column_privilege('authenticated', 'public.chat_messages', 'body', 'insert')
                   and not has_column_privilege('authenticated', 'public.chat_messages', 'body', 'update') end
  union all
  select 6, 'роль admin выдана хотя бы одному пользователю',
         exists (select 1 from auth.users u where u.raw_app_meta_data ->> 'role' = 'admin')
)
select result, check_name
from (
  select 0 as k, 0 as sort,
         case when bool_and(ok) then 'ok' else 'НЕТ' end as result,
         'ИТОГО: не в порядке ' || count(*) filter (where not ok) || ' из ' || count(*) as check_name
  from checks
  union all
  select 1, sort, case when ok then 'ok' else 'НЕТ' end, name from checks
) r
order by k, (result = 'ok'), sort, check_name;
