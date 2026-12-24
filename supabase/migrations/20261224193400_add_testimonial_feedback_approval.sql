-- Homepage feedback submissions use the testimonials table and stay unpublished
-- until an administrator approves them in Admin > Testimonials.
begin;

create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  role text not null,
  content text not null,
  rating integer not null default 5,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Bring existing installations onto the columns used by the public and admin apps.
alter table public.testimonials
  add column if not exists name text,
  add column if not exists role text,
  add column if not exists content text,
  add column if not exists rating integer default 5,
  add column if not exists published boolean default false,
  add column if not exists created_at timestamptz default now(),
  add column if not exists updated_at timestamptz default now();

-- Preserve testimonials from older schema versions where practical.
do $migration$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'testimonials' and column_name = 'client_name'
  ) then
    execute $sql$
      update public.testimonials
      set name = coalesce(nullif(btrim(name), ''), nullif(btrim(client_name::text), ''))
      where name is null or btrim(name) = ''
    $sql$;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'testimonials' and column_name = 'client_designation'
  ) then
    execute $sql$
      update public.testimonials
      set role = coalesce(nullif(btrim(role), ''), nullif(btrim(client_designation::text), ''))
      where role is null or btrim(role) = ''
    $sql$;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'testimonials' and column_name = 'client_organization'
  ) then
    execute $sql$
      update public.testimonials
      set role = coalesce(nullif(btrim(role), ''), nullif(btrim(client_organization::text), ''))
      where role is null or btrim(role) = ''
    $sql$;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'testimonials' and column_name = 'testimonial_text'
  ) then
    execute $sql$
      update public.testimonials
      set content = coalesce(nullif(btrim(content), ''), nullif(btrim(testimonial_text::text), ''))
      where content is null or btrim(content) = ''
    $sql$;
  end if;

  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'testimonials' and column_name = 'testimonial_status'
  ) then
    execute $sql$
      update public.testimonials
      set published = lower(btrim(testimonial_status::text)) in ('1', 'true', 'active', 'published')
      where testimonial_status is not null
    $sql$;
  end if;
end
$migration$;

update public.testimonials set name = 'Student' where name is null or btrim(name) = '';
update public.testimonials set role = 'Student' where role is null or btrim(role) = '';
update public.testimonials set content = 'Feedback imported from an earlier version.' where content is null or btrim(content) = '';
update public.testimonials set rating = least(greatest(coalesce(rating, 5), 1), 5);
update public.testimonials set published = coalesce(published, false);
update public.testimonials set created_at = coalesce(created_at, now());
update public.testimonials set updated_at = coalesce(updated_at, now());

alter table public.testimonials
  alter column name set not null,
  alter column role set not null,
  alter column content set not null,
  alter column rating set default 5,
  alter column rating set not null,
  alter column published set default false,
  alter column published set not null,
  alter column created_at set default now(),
  alter column created_at set not null,
  alter column updated_at set default now(),
  alter column updated_at set not null;

create index if not exists testimonials_published_created_at_idx
  on public.testimonials (created_at desc)
  where published is true;

-- The same admin-role check is used by the other public-content RLS rules.
create or replace function public.is_current_user_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $function$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$function$;

revoke all on function public.is_current_user_admin() from public;
grant execute on function public.is_current_user_admin() to authenticated;

grant select, insert on public.testimonials to anon, authenticated;
grant update, delete on public.testimonials to authenticated;
alter table public.testimonials enable row level security;

-- Remove any older permissive rules before installing the review workflow.
do $policies$
declare existing_policy record;
begin
  for existing_policy in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'testimonials'
  loop
    execute format('drop policy %I on public.testimonials', existing_policy.policyname);
  end loop;
end
$policies$;

create policy testimonials_public_read_published
  on public.testimonials for select to anon, authenticated
  using (published is true);

create policy testimonials_admin_read_all
  on public.testimonials for select to authenticated
  using (public.is_current_user_admin());

create policy testimonials_public_submit_pending
  on public.testimonials for insert to anon, authenticated
  with check (
    published is false
    and char_length(btrim(name)) between 1 and 100
    and char_length(btrim(role)) between 1 and 120
    and char_length(btrim(content)) between 1 and 1500
    and rating between 1 and 5
  );

create policy testimonials_admin_insert
  on public.testimonials for insert to authenticated
  with check (public.is_current_user_admin());

create policy testimonials_admin_update
  on public.testimonials for update to authenticated
  using (public.is_current_user_admin())
  with check (public.is_current_user_admin());

create policy testimonials_admin_delete
  on public.testimonials for delete to authenticated
  using (public.is_current_user_admin());

notify pgrst, 'reload schema';
commit;
