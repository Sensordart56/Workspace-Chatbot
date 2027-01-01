-- Additive ContextDesk foundation. Existing workspace data is preserved.
create table public.account_provisioning (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
-- Existing accounts may have deliberately removed all their workspaces.
insert into public.account_provisioning (user_id) select id from auth.users on conflict do nothing;

create table public.demo_sessions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references auth.users(id) on delete cascade,
  token_hash text not null unique check (length(token_hash) = 64),
  expires_at timestamptz not null,
  questions_used integer not null default 0 check (questions_used between 0 and 12),
  tasks_used integer not null default 0 check (tasks_used between 0 and 5),
  created_at timestamptz not null default now()
);
create index demo_sessions_expiry_idx on public.demo_sessions(expires_at);
create table public.demo_templates (
  organization text not null, filename text not null, content text not null,
  embedding extensions.vector(768) not null, primary key (organization, filename)
);
create table public.demo_seed_locks (
  name text primary key, holder uuid not null, expires_at timestamptz not null
);
create table public.usage_counters (
  bucket text not null, window_start timestamptz not null,
  used integer not null check (used > 0), primary key (bucket, window_start)
);
alter table public.tasks add column if not exists completed_at timestamptz;
alter table public.account_provisioning enable row level security;
alter table public.demo_sessions enable row level security;
alter table public.demo_templates enable row level security;
alter table public.demo_seed_locks enable row level security;
alter table public.usage_counters enable row level security;
revoke all on public.account_provisioning, public.demo_sessions, public.demo_templates,
  public.demo_seed_locks, public.usage_counters from public, anon, authenticated;
grant all on public.account_provisioning, public.demo_sessions, public.demo_templates,
  public.demo_seed_locks, public.usage_counters to service_role;

create function public.provision_default_workspace(p_user_id uuid)
returns void language plpgsql security invoker set search_path = public, pg_temp as $$
begin
  insert into account_provisioning(user_id) values (p_user_id) on conflict do nothing;
  if found and not exists (select 1 from workspaces where owner_id = p_user_id) then
    insert into workspaces(owner_id, name) values (p_user_id, 'Personal Workspace');
  end if;
end;
$$;
create function public.consume_usage(p_bucket text, p_limit integer, p_seconds integer)
returns boolean language plpgsql security invoker set search_path = public, pg_temp as $$
declare v_start timestamptz; v_used integer;
begin
  if length(p_bucket) > 150 or p_limit < 1 or p_limit > 1000000
    or p_seconds < 60 or p_seconds > 86400 then raise exception 'Invalid usage limit'; end if;
  v_start := to_timestamp(floor(extract(epoch from now()) / p_seconds) * p_seconds);
  insert into usage_counters(bucket, window_start, used) values (p_bucket, v_start, 1)
  on conflict (bucket, window_start) do update set used = usage_counters.used + 1
  where usage_counters.used < p_limit returning used into v_used;
  return v_used is not null;
end;
$$;
create function public.consume_demo_quota(p_session_id uuid, p_kind text, p_global_limit integer)
returns boolean language plpgsql security invoker set search_path = public, pg_temp as $$
declare s demo_sessions%rowtype;
begin
  select * into s from demo_sessions where id = p_session_id for update;
  if not found or s.expires_at <= now() then return false; end if;
  if p_kind = 'question' then
    if s.questions_used >= 12 then return false; end if;
  elsif p_kind = 'task' then
    if s.tasks_used >= 5 then return false; end if;
  else return false; end if;
  if not consume_usage('demo-' || p_kind, p_global_limit, 86400) then return false; end if;
  if p_kind = 'question' then
    update demo_sessions set questions_used = questions_used + 1 where id = s.id;
  else update demo_sessions set tasks_used = tasks_used + 1 where id = s.id; end if;
  return true;
end;
$$;
create function public.claim_demo_seed(p_holder uuid)
returns boolean language plpgsql security invoker set search_path = public, pg_temp as $$
declare v_holder uuid;
begin
  insert into demo_seed_locks(name, holder, expires_at) values ('v1', p_holder, now() + interval '5 minutes')
  on conflict (name) do update set holder = excluded.holder, expires_at = excluded.expires_at
  where demo_seed_locks.expires_at <= now() returning holder into v_holder;
  return v_holder is not null;
end;
$$;
revoke all on function public.provision_default_workspace(uuid) from public, anon, authenticated;
revoke all on function public.consume_usage(text, integer, integer) from public, anon, authenticated;
revoke all on function public.consume_demo_quota(uuid, text, integer) from public, anon, authenticated;
revoke all on function public.claim_demo_seed(uuid) from public, anon, authenticated;
grant execute on function public.provision_default_workspace(uuid) to service_role;
grant execute on function public.consume_usage(text, integer, integer) to service_role;
grant execute on function public.consume_demo_quota(uuid, text, integer) to service_role;
grant execute on function public.claim_demo_seed(uuid) to service_role;
