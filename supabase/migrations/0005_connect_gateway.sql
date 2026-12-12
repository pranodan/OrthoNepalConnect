-- Transactional idempotency receipts. Tokens in retry receipts are encrypted,
-- never stored in plaintext or included in logs. All functions are service-only.
create table if not exists public.connect_secrets (id boolean primary key default true check(id),value text not null);
alter table public.connect_secrets enable row level security;
revoke all on public.connect_secrets from anon,authenticated;
grant all on public.connect_secrets to service_role;
insert into public.connect_secrets(id,value) values(true,encode(extensions.gen_random_bytes(32),'hex')) on conflict(id) do nothing;
create or replace function public.connect_dispatch(a text,e uuid,u uuid,s text,b jsonb,rid uuid) returns jsonb language plpgsql security definer set search_path=public,extensions,pg_temp as $$
declare result jsonb;old connect_requests;key text;secret text;h text;scope uuid;permission text;begin
 if a='snapshot' then return connect_snapshot(e,u,s);end if;
 if a='identity.resolve' then return connect_core(a,e,u,s,b);end if;
 if a='identity.profile' then return connect_core(a,e,u,s,b);end if;
 if a='quiz.answer' or a like 'game.%' then key:=connect_identity(e,s)::text;
 else
 if u is null then raise exception 'AUTH_REQUIRED: Sign in to continue.';end if;key:=u::text;
 if a not in ('events.list','events.create') then
 permission:=case when a like 'participants.%' or a like 'credentials.%' then 'registration' when a in ('quiz.author','quiz.questions') then 'quiz_author' when a like 'quiz.%' then 'quiz_operator' when a like 'meal.%' then 'hospitality' else 'admin' end;
 if not connect_permitted(e,u,permission) and not (a='quiz.questions' and connect_permitted(e,u,'quiz_operator')) then raise exception 'FORBIDDEN: You do not have this event permission.';end if;end if;end if;
 scope:=coalesce(e,'00000000-0000-0000-0000-000000000000');
 if rid is not null then
 perform pg_advisory_xact_lock(hashtext(scope::text||key));
 h:=connect_hash(a||b::text);select * into old from connect_requests where event_id=scope and actor_key=key and request_id=rid;
 select value into secret from connect_secrets where id;
 if old.request_id is not null then if old.payload_hash<>h then raise exception 'IDEMPOTENCY_CONFLICT: Request key reused with a different payload.';end if;return extensions.pgp_sym_decrypt(decode(old.result->>'cipher','hex'),secret)::jsonb;end if;end if;
 if a like 'quiz.%' then result:=connect_quiz(a,e,u,s,b);
 elsif a like 'meal.%' or a like 'game.%' or a like 'sponsor.%' or a='audit.list' then result:=connect_operations(a,e,u,s,b);
 else result:=connect_core(a,e,u,s,b);end if;
 if rid is not null then insert into connect_requests(event_id,actor_key,request_id,payload_hash,result) values(scope,key,rid,h,jsonb_build_object('cipher',encode(extensions.pgp_sym_encrypt(result::text,secret),'hex')));end if;
 return result;end $$;
revoke all on function public.connect_dispatch(text,uuid,uuid,text,jsonb,uuid) from public,anon,authenticated;
grant execute on function public.connect_dispatch(text,uuid,uuid,text,jsonb,uuid) to service_role;
