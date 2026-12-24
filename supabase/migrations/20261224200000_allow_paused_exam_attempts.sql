-- Pausing an exam stores its attempt with status = 'paused'. Preserve the
-- existing status rules while explicitly allowing that resumable state.
begin;

do $migration$
declare
  existing_check text;
  existing_expression text;
begin
  select pg_get_constraintdef(c.oid)
    into existing_check
  from pg_constraint c
  join pg_class t on t.oid = c.conrelid
  join pg_namespace n on n.oid = t.relnamespace
  where n.nspname = 'public'
    and t.relname = 'exam_attempts'
    and c.conname = 'exam_attempts_status_check'
    and c.contype = 'c';

  if existing_check is null then
    raise exception 'Expected check constraint public.exam_attempts_status_check was not found';
  end if;

  if position('paused' in lower(existing_check)) = 0 then
    -- pg_get_constraintdef returns CHECK (<expression>); retain its current
    -- expression and OR in the additional paused state.
    existing_expression := substring(
      existing_check from 8 for char_length(existing_check) - 8
    );

    alter table public.exam_attempts
      drop constraint exam_attempts_status_check;

    execute format(
      'alter table public.exam_attempts add constraint exam_attempts_status_check check ((%s) or status = %L)',
      existing_expression,
      'paused'
    );
  end if;
end
$migration$;

commit;
