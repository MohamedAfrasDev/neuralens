-- Optional accounts: which lessons were visited, and comparisons the person chose to save.
-- Journal entries, notes and experiment results are never stored here.

create table public.learning_progress (
  owner_id    text primary key default auth.uid() references auth."user"(id) on delete cascade,
  scenarios   text[] not null default '{}',
  experiments text[] not null default '{}',
  updated_at  timestamptz not null default now(),
  constraint learning_progress_size check (
    cardinality(scenarios) <= 32 and cardinality(experiments) <= 32
    and octet_length(scenarios::text) <= 1000 and octet_length(experiments::text) <= 1000
  )
);

alter table public.learning_progress enable row level security;

create policy "progress_select_own" on public.learning_progress for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "progress_insert_own" on public.learning_progress for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "progress_update_own" on public.learning_progress for update
  to authenticated using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);
create policy "progress_delete_own" on public.learning_progress for delete
  to authenticated using ((select auth.uid()) = owner_id);

grant select, insert, update, delete on public.learning_progress to authenticated;

create table public.saved_comparisons (
  id          bigint generated always as identity primary key,
  owner_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  scenario_id text not null check (char_length(scenario_id) between 1 and 40),
  name        text not null check (char_length(name) between 1 and 60),
  inputs      jsonb not null,
  paths       jsonb not null default '{}',
  created_at  timestamptz not null default now(),
  constraint saved_comparisons_shape check (
    jsonb_typeof(inputs) = 'object' and jsonb_typeof(paths) = 'object'
    and octet_length(inputs::text) <= 2000 and octet_length(paths::text) <= 4000
  ),
  -- A switch cost measured in the lab is an experiment result and must not be stored.
  constraint saved_comparisons_no_measurement check (
    not jsonb_path_exists(inputs, '$.**.measured')
  )
);

create index saved_comparisons_owner_idx on public.saved_comparisons (owner_id);

alter table public.saved_comparisons enable row level security;

create policy "comparisons_select_own" on public.saved_comparisons for select
  to authenticated using ((select auth.uid()) = owner_id);
create policy "comparisons_insert_own" on public.saved_comparisons for insert
  to authenticated with check ((select auth.uid()) = owner_id);
create policy "comparisons_delete_own" on public.saved_comparisons for delete
  to authenticated using ((select auth.uid()) = owner_id);

-- A saved comparison is never edited. Only the content columns can be written.
grant select, delete on public.saved_comparisons to authenticated;
grant insert (scenario_id, name, inputs, paths) on public.saved_comparisons to authenticated;

create function public.limit_saved_comparisons() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from public.saved_comparisons where owner_id = new.owner_id) >= 20 then
    raise exception 'saved comparison limit reached' using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

create trigger saved_comparisons_limit before insert on public.saved_comparisons
  for each row execute function public.limit_saved_comparisons();
