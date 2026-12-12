-- Service-only event, staff, registration and identity APIs.
create or replace function public.connect_identity(e uuid,s text) returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare pid uuid; begin
 select ps.participant_id into pid from connect_participant_sessions ps join connect_credentials c on c.id=ps.credential_id join connect_participants p on p.id=ps.participant_id join connect_events ev on ev.id=ps.event_id
 where ps.token_hash=connect_hash(s) and ps.event_id=e and ps.expires_at>clock_timestamp() and c.status='active' and c.expires_at>clock_timestamp() and p.status='active' and ev.status='published' and clock_timestamp() between ev.access_open and ev.access_close;
 if pid is null then raise exception 'ACCESS_DENIED: Session expired, suspended, revoked or event not open.'; end if; return pid; end $$;
create or replace function public.connect_core(a text,e uuid,u uuid,s text,b jsonb) returns jsonb language plpgsql security definer set search_path=public,extensions,pg_temp as $$
declare ev connect_events; p connect_participants; c connect_credentials; t text; pid uuid; cid uuid; result jsonb; row jsonb; existing uuid; permission text;
begin
 if a='events.list' then
 if u is null then raise exception 'AUTH_REQUIRED: Sign in to continue.'; end if;
 return coalesce((select jsonb_agg(to_jsonb(x)) from (select ev.*,case when ev.owner_id=u then 'admin' else m.role end as role from connect_events ev left join connect_members m on m.event_id=ev.id and m.user_id=u where ev.owner_id=u or m.user_id=u order by ev.created_at desc)x),'[]'); end if;
 if a='events.create' then
 if u is null then raise exception 'AUTH_REQUIRED: Sign in to create an event.'; end if;
 if not connect_rate('create:'||u,5) then raise exception 'RATE_LIMIT: Please wait before creating another event.'; end if;
 insert into connect_events(owner_id,name) values(u,btrim(b->>'name')) returning * into ev;
 insert into connect_meals(event_id,name,legacy_session) values(ev.id,'D1 Lunch','day1'),(ev.id,'D2 Lunch','day2'),(ev.id,'Dinner','dinner');
 insert into connect_audit(event_id,actor_id,action,resource_id) values(ev.id,u,a,ev.id);return to_jsonb(ev); end if;
 select * into ev from connect_events where id=e;
 if ev.id is null then raise exception 'NOT_FOUND: Event unavailable.'; end if;
 if a='identity.resolve' then
 if ev.status<>'published' then raise exception 'NOT_OPEN: This event is not published.'; end if;
 if clock_timestamp()<ev.access_open then raise exception 'NOT_YET_OPEN: Event access has not started.'; end if;
 if clock_timestamp()>ev.access_close then raise exception 'EXPIRED: Event access has ended.'; end if;
 select * into c from connect_credentials where event_id=e and token_hash=connect_hash(b->>'token');
 if c.id is null then raise exception 'INVALID_CREDENTIAL: Ask the registration desk for help.'; end if;
 if c.status='revoked' then raise exception 'REVOKED: This credential has been revoked.'; end if;
 if c.expires_at<clock_timestamp() then raise exception 'EXPIRED: This credential has expired.'; end if;
 select * into p from connect_participants where id=c.participant_id;
 if p.status<>'active' then raise exception 'SUSPENDED: Contact the registration desk.'; end if;
 t:=encode(extensions.gen_random_bytes(32),'hex');
 insert into connect_participant_sessions(token_hash,event_id,participant_id,credential_id,expires_at) values(connect_hash(t),e,p.id,c.id,least(clock_timestamp()+interval '8 hours',c.expires_at,ev.access_close));
 return jsonb_build_object('session',t,'expires_at',least(clock_timestamp()+interval '8 hours',c.expires_at,ev.access_close)); end if;
 if a='identity.profile' then pid:=connect_identity(e,s);return (select to_jsonb(x) from(select id,name,display_name,institution,category from connect_participants where id=pid)x);end if;
 permission:=case when a like 'participants.%' or a like 'credentials.%' then 'registration' else 'admin' end;
 if not connect_permitted(e,u,permission) then raise exception 'FORBIDDEN: You do not have this event permission.'; end if;
 if a='event.get' then return to_jsonb(ev); end if;
 if a='event.configure' then
 update connect_events set name=coalesce(b->>'name',name),status=coalesce(b->>'status',status),announcement=coalesce(b->>'announcement',announcement),access_open=coalesce((b->>'access_open')::timestamptz,access_open),access_close=coalesce((b->>'access_close')::timestamptz,access_close),modules=coalesce(b->'modules',modules),buffet_url=coalesce(b->>'buffet_url',buffet_url) where id=e returning to_jsonb(connect_events.*) into result;
 elsif a='members.list' then return coalesce((select jsonb_agg(jsonb_build_object('user_id',m.user_id,'email',p.email,'role',m.role)) from connect_members m join user_profiles p on p.id=m.user_id where m.event_id=e),'[]');
 elsif a='members.grant' then
 select id into pid from user_profiles where lower(email)=lower(btrim(b->>'email'));
 if pid is null then raise exception 'NOT_FOUND: Staff must register and verify their email first.'; end if;
 insert into connect_members(event_id,user_id,role) values(e,pid,b->>'role') on conflict(event_id,user_id) do update set role=excluded.role; result:=jsonb_build_object('ok',true);
 elsif a='participants.list' then
 return coalesce((select jsonb_agg(to_jsonb(x)) from(select p.*,exists(select 1 from connect_credentials c where c.participant_id=p.id and c.status='active' and c.expires_at>now()) as credential_active from connect_participants p where p.event_id=e order by p.created_at desc limit 1000)x),'[]');
 elsif a='participants.create' then
 if exists(select 1 from connect_participants where event_id=e and lower(btrim(name))=lower(btrim(b->>'name'))) and char_length(coalesce(b->>'duplicate_reason',''))<5 then raise exception 'DUPLICATE: Search existing attendees or provide a distinct-person reason.';end if;
 insert into connect_participants(event_id,name,display_name,institution,category) values(e,btrim(b->>'name'),coalesce(nullif(btrim(b->>'display_name'),''),btrim(b->>'name')),coalesce(b->>'institution',''),coalesce(b->>'category','Delegate')) returning * into p;
 t:=encode(extensions.gen_random_bytes(32),'hex');insert into connect_credentials(event_id,participant_id,token_hash,expires_at) values(e,p.id,connect_hash(t),ev.access_close) returning id into cid;
 insert into connect_entitlements(event_id,meal_id,participant_id) select e,id,p.id from connect_meals where event_id=e;
 result:=jsonb_build_object('participant',to_jsonb(p),'token',t,'credential_id',cid);
 elsif a='credentials.issue' or a='credentials.revoke' or a='participants.status' then
 select * into p from connect_participants where event_id=e and id=(b->>'participant_id')::uuid for update;
 if p.id is null then raise exception 'NOT_FOUND: Attendee not found in this event.';end if;
 if char_length(coalesce(b->>'reason',''))<5 then raise exception 'REASON_REQUIRED: Enter a reason with at least five characters.';end if;
 if a='participants.status' then update connect_participants set status=b->>'status' where id=p.id; result:=jsonb_build_object('ok',true);
 else update connect_credentials set status='revoked' where event_id=e and participant_id=p.id and status='active';
 if a='credentials.issue' then t:=encode(extensions.gen_random_bytes(32),'hex'); insert into connect_credentials(event_id,participant_id,token_hash,expires_at) values(e,p.id,connect_hash(t),ev.access_close) returning id into cid; result:=jsonb_build_object('token',t,'credential_id',cid,'participant',to_jsonb(p));else result:=jsonb_build_object('ok',true);end if;end if;
 elsif a='participants.import' then
 if jsonb_array_length(b->'rows') not between 1 and 500 or b->>'mode' not in ('append','update','skip','buffet') then raise exception 'INVALID_IMPORT: Select 1–500 rows and a valid import mode.';end if;
 for row in select value from jsonb_array_elements(b->'rows') loop
 if char_length(btrim(row->>'name')) not between 2 and 160 then raise exception 'INVALID_IMPORT: All rows need a valid full name.';end if;
 if b->>'mode'='buffet' then
 if char_length(coalesce(row->>'legacy_id',''))<1 or char_length(coalesce(row->>'token',''))<16 then raise exception 'INVALID_IMPORT: BuffetQR rows require participant_id and qr_token.';end if;
 select id into existing from connect_participants where event_id=e and legacy_id=row->>'legacy_id';
 else select id into existing from connect_participants where event_id=e and lower(btrim(name))=lower(btrim(row->>'name'));end if;
 if existing is not null and b->>'mode'='append' then raise exception 'DUPLICATE: Append cannot replace existing attendees.';end if;
 if existing is not null and b->>'mode' in ('skip','buffet') then continue;end if;
 if existing is not null then update connect_participants set institution=coalesce(row->>'institution',''),category=coalesce(row->>'category','Delegate') where id=existing;continue;end if;
 insert into connect_participants(event_id,name,display_name,institution,category,legacy_id,source) values(e,btrim(row->>'name'),btrim(row->>'name'),coalesce(row->>'institution',''),coalesce(row->>'category','Delegate'),case when b->>'mode'='buffet' then row->>'legacy_id' end,case when b->>'mode'='buffet' then 'buffetqr' else 'csv' end) returning id into pid;
 if b->>'mode'='buffet' then insert into connect_credentials(event_id,participant_id,token_hash,expires_at,status) values(e,pid,connect_hash(row->>'token'),ev.access_close,case when row->>'token_status'='REVOKED' then 'revoked' else 'active' end);end if;
 insert into connect_entitlements(event_id,meal_id,participant_id,eligible) select e,id,pid,case when b->>'mode'='buffet' then coalesce((row->> (legacy_session||'_eligible'))::boolean,true) else true end from connect_meals where event_id=e;
 if b->>'mode'='buffet' then insert into connect_checkins(event_id,meal_id,participant_id,operator_id,device_id,idempotency_key,reason) select e,id,pid,u,'buffetqr-import',gen_random_uuid(),'Imported existing BuffetQR redemption' from connect_meals where event_id=e and coalesce((row->>(legacy_session||'_redeemed'))::boolean,false);end if;
 end loop;result:=jsonb_build_object('ok',true,'rows',jsonb_array_length(b->'rows'));
 elsif a='schedule.add' then insert into connect_schedule(event_id,title,starts_at,room,speaker) values(e,b->>'title',(b->>'starts_at')::timestamptz,coalesce(b->>'room',''),coalesce(b->>'speaker','')) returning to_jsonb(connect_schedule.*) into result;
 else raise exception 'UNKNOWN_ACTION: Unsupported request.';end if;
 insert into connect_audit(event_id,actor_id,action,resource_id,reason) values(e,u,a,coalesce(pid,p.id),coalesce(b->>'reason',b->>'duplicate_reason',''));
 return result;
end $$;
revoke all on function public.connect_identity(uuid,text),public.connect_core(text,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.connect_identity(uuid,text),public.connect_core(text,uuid,uuid,text,jsonb) to service_role;
