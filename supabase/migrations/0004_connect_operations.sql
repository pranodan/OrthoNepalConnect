-- Hospitality and original two-player Tic-Tac-Toe. No legacy writes.
create or replace function public.connect_operations(a text,e uuid,u uuid,s text,b jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
#variable_conflict use_variable
declare pid uuid;m connect_meals;p connect_participants;c connect_checkins;r connect_rooms;v integer;cell integer;line integer[];winner integer;result jsonb;begin
 if a like 'game.%' then
 pid:=connect_identity(e,s);perform pg_advisory_xact_lock(hashtext(pid::text));if not coalesce((select(modules->>'games')::boolean from connect_events where id=e),false) then raise exception 'MODULE_DISABLED: Games are disabled.';end if;
 if a='game.create' then
 if not connect_rate('room:'||pid,5) then raise exception 'RATE_LIMIT: Wait before creating another room.';end if;
 if exists(select 1 from connect_rooms where event_id=e and (player_x=pid or player_o=pid) and status in ('waiting','active')) then raise exception 'ACTIVE_ROOM: Finish or leave your existing match first.';end if;
 insert into connect_rooms(event_id,code,player_x) values(e,upper(substr(replace(gen_random_uuid()::text,'-',''),1,8)),pid) returning * into r;
 elsif a='game.mine' then return coalesce((select jsonb_agg(to_jsonb(r)) from connect_rooms r where event_id=e and (player_x=pid or player_o=pid)),'[]');
 else
 select * into r from connect_rooms where event_id=e and code=upper(b->>'code') for update;
 if r.id is null then raise exception 'NOT_FOUND: Room not found.';end if;
 if a='game.join' then
 if pid=r.player_x or pid=r.player_o then return to_jsonb(r);end if;
 if r.player_o is not null or r.status<>'waiting' then raise exception 'ROOM_FULL: Only two players may join.';end if;
 if exists(select 1 from connect_rooms where event_id=e and (player_x=pid or player_o=pid) and status in ('waiting','active')) then raise exception 'ACTIVE_ROOM: Finish your current match first.';end if;
 update connect_rooms set player_o=pid,status='active',last_seen_o=clock_timestamp(),version=version+1 where id=r.id returning * into r;
 else
 if pid<>r.player_x and pid is distinct from r.player_o then raise exception 'FORBIDDEN: You are not a player in this room.';end if;
 if a='game.move' then
 if exists(select 1 from connect_moves where room_id=r.id and move_id=(b->>'move_id')::uuid) then return to_jsonb(r);end if;
 v:=case when pid=r.player_x then 1 else 2 end;cell:=(b->>'cell')::integer;
 if r.status<>'active' or r.turn<>v or r.version<>(b->>'version')::integer or cell not between 0 and 8 or r.board[cell+1]<>0 then raise exception 'INVALID_MOVE: Wrong turn, occupied cell or stale state. Refresh the match.';end if;
 r.board[cell+1]:=v;winner:=null;
 foreach line slice 1 in array array[[1,2,3],[4,5,6],[7,8,9],[1,4,7],[2,5,8],[3,6,9],[1,5,9],[3,5,7]] loop if r.board[line[1]]=v and r.board[line[2]]=v and r.board[line[3]]=v then winner:=v;end if;end loop;
 if winner is null and not 0=any(r.board) then winner:=0;end if;
 insert into connect_moves(room_id,move_id,sequence_no,participant_id,cell) values(r.id,(b->>'move_id')::uuid,r.version,pid,cell);
 update connect_rooms set board=r.board,turn=3-v,version=version+1,status=case when winner is not null then 'complete' else 'active' end,winner=winner where id=r.id returning * into r;
 elsif a='game.leave' then update connect_rooms set status='abandoned',version=version+1 where id=r.id returning * into r;
 elsif a<>'game.get' then raise exception 'UNKNOWN_ACTION: Unsupported game action.';end if;
 update connect_rooms set last_seen_x=case when pid=player_x then clock_timestamp() else last_seen_x end,last_seen_o=case when pid=player_o then clock_timestamp() else last_seen_o end where id=r.id;
 end if;end if;return to_jsonb(r);end if;
 if a like 'meal.%' then
 if not coalesce((select(modules->>'hospitality')::boolean from connect_events where id=e),false) then raise exception 'MODULE_DISABLED: Hospitality is disabled.';end if;
 if not connect_permitted(e,u,'hospitality') then raise exception 'FORBIDDEN: Hospitality operator permission required.';end if;
 if a='meal.list' then return coalesce((select jsonb_agg(to_jsonb(x)) from(select m.*,(select count(*) from connect_entitlements where meal_id=m.id and eligible) as eligible,(select count(*) from connect_checkins where meal_id=m.id) as accepted from connect_meals m where event_id=e)x),'[]');end if;
 select * into m from connect_meals where event_id=e and id=(b->>'meal_id')::uuid for update;if m.id is null then raise exception 'NOT_FOUND: Meal not found.';end if;
 if a='meal.records' then return coalesce((select jsonb_agg(to_jsonb(x)) from(select c.id,c.created_at,c.device_id,c.reason,p.name from connect_checkins c join connect_participants p on p.id=c.participant_id where c.meal_id=m.id order by c.created_at desc limit 1000)x),'[]');end if;
 if a='meal.designate' then if not connect_permitted(e,u,'admin') then raise exception 'FORBIDDEN: Event admin permission required.';end if;update connect_meals set offline_device=b->>'device_id' where id=m.id;return jsonb_build_object('ok',true);end if;
 if a='meal.entitlement' then if not connect_permitted(e,u,'admin') then raise exception 'FORBIDDEN: Event admin permission required.';end if;insert into connect_entitlements(event_id,meal_id,participant_id,eligible) values(e,m.id,(b->>'participant_id')::uuid,(b->>'eligible')::boolean) on conflict(meal_id,participant_id) do update set eligible=excluded.eligible;result:=jsonb_build_object('ok',true);
 elsif a='meal.checkin' or a='meal.manual' then
 if coalesce((b->>'offline')::boolean,false) and m.offline_device is distinct from b->>'device_id' then raise exception 'OFFLINE_DEVICE: This device is not the designated offline scanner.';end if;
 if a='meal.manual' then
 if not connect_permitted(e,u,'admin') or char_length(coalesce(b->>'reason',''))<5 then raise exception 'FORBIDDEN: Manual override requires admin permission and a reason.';end if;
 select * into p from connect_participants where event_id=e and id=(b->>'participant_id')::uuid;
 else select p1.* into p from connect_participants p1 join connect_credentials c1 on c1.participant_id=p1.id where p1.event_id=e and c1.token_hash=connect_hash(b->>'token') and c1.status='active' and c1.expires_at>clock_timestamp();end if;
 if p.id is null or p.status<>'active' then return jsonb_build_object('status','invalid');end if;
 select * into c from connect_checkins where meal_id=m.id and participant_id=p.id;if c.id is not null then return jsonb_build_object('status','duplicate','checkin_id',c.id,'time',c.created_at);end if;
 if a<>'meal.manual' and not exists(select 1 from connect_entitlements where meal_id=m.id and participant_id=p.id and eligible) then return jsonb_build_object('status','ineligible');end if;
 insert into connect_checkins(event_id,meal_id,participant_id,operator_id,device_id,idempotency_key,reason) values(e,m.id,p.id,u,b->>'device_id',(b->>'idempotency_key')::uuid,coalesce(b->>'reason','')) returning * into c;
 result:=jsonb_build_object('status','accepted','checkin_id',c.id,'name',p.name);
 else raise exception 'UNKNOWN_ACTION: Unsupported meal action.';end if;
 insert into connect_audit(event_id,actor_id,action,resource_id,reason) values(e,u,a,c.id,coalesce(b->>'reason',''));return result;end if;
 if not connect_permitted(e,u,'admin') then raise exception 'FORBIDDEN: Event admin permission required.';end if;
 if a='audit.list' then return coalesce((select jsonb_agg(to_jsonb(x)) from(select * from connect_audit where event_id=e order by created_at desc limit 100)x),'[]');
 elsif a='sponsor.list' then return coalesce((select jsonb_agg(to_jsonb(c)) from connect_campaigns c where event_id=e),'[]');
 elsif a='sponsor.create' then insert into connect_campaigns(event_id,name,tier) values(e,b->>'name',b->>'tier') returning to_jsonb(connect_campaigns.*) into result;
 elsif a='sponsor.update' then update connect_campaigns set active=coalesce((b->>'active')::boolean,active),tier=coalesce(b->>'tier',tier) where event_id=e and id=(b->>'id')::uuid returning to_jsonb(connect_campaigns.*) into result;
 else raise exception 'UNKNOWN_ACTION: Unsupported action.';end if;
 insert into connect_audit(event_id,actor_id,action,resource_id) values(e,u,a,(result->>'id')::uuid);return result;
end $$;
revoke all on function public.connect_operations(text,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.connect_operations(text,uuid,uuid,text,jsonb) to service_role;
