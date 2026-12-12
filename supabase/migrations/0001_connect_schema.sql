-- Additive Connect schema. Does not alter BuffetQR or user_profiles.
create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;
create table if not exists public.connect_events (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.user_profiles(id),
 name text not null check (char_length(name) between 3 and 160), status text not null default 'draft' check (status in ('draft','published','archived')),
 timezone text not null default 'Asia/Kathmandu', access_open timestamptz not null default now(), access_close timestamptz not null default (now()+interval '30 days'),
 modules jsonb not null default '{"quiz":true,"hospitality":true,"games":true,"sponsors":true}', announcement text not null default '', buffet_url text not null default '', created_at timestamptz not null default now(), check(access_close>access_open)
);
create table if not exists public.connect_members (
 event_id uuid not null references public.connect_events(id), user_id uuid not null references public.user_profiles(id),
 role text not null check(role in ('admin','registration','quiz_author','quiz_operator','hospitality','display','score_auditor')), primary key(event_id,user_id)
);
create table if not exists public.connect_participants (
 id uuid primary key default gen_random_uuid(), event_id uuid not null references public.connect_events(id), name text not null check(char_length(name) between 2 and 160),
 display_name text not null, institution text not null default '', category text not null default 'Delegate', status text not null default 'active' check(status in ('active','suspended')),
 legacy_id text, source text not null default 'walkin', created_at timestamptz not null default now(), unique(event_id,id), unique(event_id,legacy_id)
);
create index if not exists connect_participant_lookup on public.connect_participants(event_id,lower(name));
create table if not exists public.connect_credentials (
 id uuid primary key default gen_random_uuid(),event_id uuid not null,participant_id uuid not null,token_hash text not null unique,
 status text not null default 'active' check(status in ('active','revoked')),expires_at timestamptz not null,created_at timestamptz not null default now(),
 foreign key(event_id,participant_id) references public.connect_participants(event_id,id)
);
create table if not exists public.connect_participant_sessions (
 token_hash text primary key,event_id uuid not null,participant_id uuid not null,credential_id uuid not null references public.connect_credentials(id), expires_at timestamptz not null,
 foreign key(event_id,participant_id) references public.connect_participants(event_id,id)
);
create table if not exists public.connect_schedule (
 id uuid primary key default gen_random_uuid(),event_id uuid not null references public.connect_events(id),title text not null check(char_length(title) between 3 and 200),starts_at timestamptz not null,room text not null default '',speaker text not null default ''
);
create table if not exists public.connect_questions (
 id uuid primary key default gen_random_uuid(),event_id uuid not null references public.connect_events(id),title text not null check(char_length(title) between 3 and 2000),options text[] not null check(array_length(options,1)=4),duration integer not null default 30 check(duration between 5 and 300),unique(event_id,id)
);
create table if not exists public.connect_answer_keys (
 question_id uuid primary key references public.connect_questions(id),correct integer not null check(correct between 0 and 3),explanation text not null default ''
);
create table if not exists public.connect_live (
 id uuid primary key default gen_random_uuid(),event_id uuid not null,question_id uuid not null,phase text not null default 'regular_open' check(phase in ('regular_open','lifeline_requested','audience_poll_open','paused','closed','distribution','revealed','complete','void')),
 deadline timestamptz not null,opened_at timestamptz not null default now(),paused_phase text,remaining integer,lifeline_used boolean not null default false,team text not null default '',version integer not null default 1,
 foreign key(event_id,question_id) references public.connect_questions(event_id,id),unique(event_id,question_id),unique(event_id,id)
);
create unique index if not exists connect_one_live on public.connect_live(event_id) where phase not in ('complete','void');
create table if not exists public.connect_attempts (
 live_id uuid not null references public.connect_live(id),participant_id uuid not null references public.connect_participants(id),option_index integer not null check(option_index between 0 and 3),submitted_at timestamptz not null default clock_timestamp(),submission_id uuid not null,primary key(live_id,participant_id)
);
create table if not exists public.connect_scores (
 event_id uuid not null,participant_id uuid not null,question_id uuid not null,points integer not null check(points in (0,1)),elapsed_ms bigint not null,created_at timestamptz not null default now(),primary key(question_id,participant_id),
 foreign key(event_id,participant_id) references public.connect_participants(event_id,id),foreign key(event_id,question_id) references public.connect_questions(event_id,id)
);
create table if not exists public.connect_meals (
 id uuid primary key default gen_random_uuid(),event_id uuid not null references public.connect_events(id),name text not null,legacy_session text check(legacy_session in ('day1','day2','dinner')),offline_device text,unique(event_id,id),unique(event_id,legacy_session)
);
create table if not exists public.connect_entitlements (
 event_id uuid not null,meal_id uuid not null,participant_id uuid not null,eligible boolean not null default true,primary key(meal_id,participant_id),
 foreign key(event_id,participant_id) references public.connect_participants(event_id,id),foreign key(event_id,meal_id) references public.connect_meals(event_id,id)
);
create table if not exists public.connect_checkins (
 id uuid primary key default gen_random_uuid(),event_id uuid not null,meal_id uuid not null,participant_id uuid not null,operator_id uuid not null references public.user_profiles(id),device_id text not null,idempotency_key uuid not null unique,reason text not null default '',created_at timestamptz not null default clock_timestamp(),
 foreign key(event_id,participant_id) references public.connect_participants(event_id,id),foreign key(event_id,meal_id) references public.connect_meals(event_id,id),unique(meal_id,participant_id)
);
create table if not exists public.connect_campaigns (
 id uuid primary key default gen_random_uuid(),event_id uuid not null references public.connect_events(id),name text not null,tier text not null check(tier in ('Platinum','Gold')),active boolean not null default true,created_at timestamptz not null default now()
);
create table if not exists public.connect_rooms (
 id uuid primary key default gen_random_uuid(),event_id uuid not null references public.connect_events(id),code text not null,player_x uuid not null references public.connect_participants(id),player_o uuid references public.connect_participants(id),board integer[] not null default '{0,0,0,0,0,0,0,0,0}',turn integer not null default 1,version integer not null default 1,status text not null default 'waiting' check(status in ('waiting','active','complete','abandoned')),winner integer,created_at timestamptz not null default now(),last_seen_x timestamptz not null default now(),last_seen_o timestamptz,unique(event_id,code)
);
create table if not exists public.connect_moves (
 room_id uuid not null references public.connect_rooms(id),move_id uuid not null,sequence_no integer not null,participant_id uuid not null references public.connect_participants(id),cell integer not null check(cell between 0 and 8),primary key(room_id,move_id),unique(room_id,sequence_no)
);
create table if not exists public.connect_audit (
 id uuid primary key default gen_random_uuid(),event_id uuid not null references public.connect_events(id),actor_id uuid references public.user_profiles(id),action text not null,resource_id uuid,reason text not null default '',created_at timestamptz not null default clock_timestamp()
);
create table if not exists public.connect_requests (
 event_id uuid not null,actor_key text not null,request_id uuid not null,payload_hash text not null,result jsonb not null,created_at timestamptz not null default now(),primary key(event_id,actor_key,request_id)
);
create table if not exists public.connect_rate_limits (
 key text primary key,window_start timestamptz not null default now(),hits integer not null default 1
);
-- Default-deny RLS: all browser table operations are forbidden. The service-only
-- API functions perform explicit action/event/session checks before every read/write.
do $$ declare t text; begin
 foreach t in array array['events','members','participants','credentials','participant_sessions','schedule','questions','answer_keys','live','attempts','scores','meals','entitlements','checkins','campaigns','rooms','moves','audit','requests','rate_limits'] loop
 execute format('alter table public.connect_%I enable row level security',t);
 execute format('revoke all on table public.connect_%I from anon, authenticated',t);
 execute format('grant all on table public.connect_%I to service_role',t);
 end loop;
end $$;
create or replace function public.connect_hash(value text) returns text language sql immutable set search_path=public,extensions,pg_temp as $$ select encode(extensions.digest(value,'sha256'),'hex') $$;
create or replace function public.connect_permitted(e uuid,u uuid,permission text) returns boolean language sql stable security definer set search_path=public,pg_temp as $$
 select exists(select 1 from connect_events where id=e and owner_id=u) or exists(select 1 from connect_members where event_id=e and user_id=u and (role='admin' or role=permission));
$$;
create or replace function public.connect_rate(k text,lim integer) returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
 declare n integer; begin
 insert into connect_rate_limits(key) values(k) on conflict(key) do update set hits=case when connect_rate_limits.window_start<now()-interval '1 minute' then 1 else connect_rate_limits.hits+1 end,window_start=case when connect_rate_limits.window_start<now()-interval '1 minute' then now() else connect_rate_limits.window_start end returning hits into n;
 return n<=lim; end $$;
revoke all on function public.connect_hash(text),public.connect_permitted(uuid,uuid,text),public.connect_rate(text,integer) from public,anon,authenticated;
grant execute on function public.connect_hash(text),public.connect_permitted(uuid,uuid,text),public.connect_rate(text,integer) to service_role;
