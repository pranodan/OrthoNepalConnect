-- Run with an existing VERIFIED TEST account, never a production operator.
-- psql "$DATABASE_URL" -v actor='verified-test-user-uuid' -f tests/connect.integration.sql
-- Fixture writes are rolled back; no existing operational records are changed.
begin;
set local test.actor = :'actor';
do $$
declare actor uuid:=current_setting('test.actor')::uuid;e uuid;pid uuid;pid2 uuid;pid3 uuid;token text;s text;s2 text;s3 text;q uuid;l uuid;r jsonb;r2 jsonb;room text;m uuid;submission uuid:=gen_random_uuid();begin
 r:=public.connect_dispatch('events.create',null,actor,null,'{"name":"AUTOMATED TEST — ROLLED BACK"}',gen_random_uuid());e:=(r->>'id')::uuid;
 perform public.connect_dispatch('event.configure',e,actor,null,'{"status":"published"}',gen_random_uuid());
 r:=public.connect_dispatch('participants.create',e,actor,null,'{"name":"TEST ALPHA","display_name":"Alpha"}',gen_random_uuid());pid:=(r->'participant'->>'id')::uuid;token:=r->>'token';
 s:=public.connect_dispatch('identity.resolve',e,null,null,jsonb_build_object('token',token),null)->>'session';
 r:=public.connect_dispatch('participants.create',e,actor,null,'{"name":"TEST BETA"}',gen_random_uuid());pid2:=(r->'participant'->>'id')::uuid;s2:=public.connect_dispatch('identity.resolve',e,null,null,jsonb_build_object('token',r->>'token'),null)->>'session';
 r:=public.connect_dispatch('participants.create',e,actor,null,'{"name":"TEST GAMMA"}',gen_random_uuid());pid3:=(r->'participant'->>'id')::uuid;s3:=public.connect_dispatch('identity.resolve',e,null,null,jsonb_build_object('token',r->>'token'),null)->>'session';
 r:=public.connect_dispatch('quiz.author',e,actor,null,'{"title":"Test question","options":["A","B","C","D"],"correct":1,"duration":30,"explanation":"Secret until release"}',gen_random_uuid());q:=(r->>'id')::uuid;
 r:=public.connect_dispatch('quiz.open',e,actor,null,jsonb_build_object('question_id',q),gen_random_uuid());l:=(r->>'id')::uuid;
 r:=public.connect_dispatch('snapshot',e,null,s,'{}',null);if r->'live' ? 'correct' or r->'live' ? 'explanation' then raise exception 'Answer key leaked';end if;
 perform public.connect_dispatch('quiz.answer',e,null,s,jsonb_build_object('live_id',l,'option',1,'submission_id',submission),submission);
 perform public.connect_dispatch('quiz.request',e,actor,null,jsonb_build_object('live_id',l,'team','TEST TEAM'),gen_random_uuid());
 perform public.connect_dispatch('quiz.confirm',e,actor,null,jsonb_build_object('live_id',l,'duration',30),gen_random_uuid());
 perform public.connect_dispatch('quiz.answer',e,null,s,jsonb_build_object('live_id',l,'option',0,'submission_id',gen_random_uuid()),gen_random_uuid());
 perform public.connect_dispatch('quiz.answer',e,null,s2,jsonb_build_object('live_id',l,'option',1,'submission_id',gen_random_uuid()),gen_random_uuid());
 perform public.connect_dispatch('quiz.close',e,actor,null,jsonb_build_object('live_id',l),gen_random_uuid());
 begin perform public.connect_dispatch('quiz.answer',e,null,s,jsonb_build_object('live_id',l,'option',1,'submission_id',gen_random_uuid()),gen_random_uuid());raise exception 'Closed answer was accepted';exception when others then if sqlerrm not like 'QUESTION_CLOSED:%' then raise;end if;end;
 perform public.connect_dispatch('quiz.distribution',e,actor,null,jsonb_build_object('live_id',l),gen_random_uuid());r:=public.connect_dispatch('snapshot',e,null,null,'{}',null);if r->'live' ? 'correct' then raise exception 'Distribution leaked answer';end if;
 perform public.connect_dispatch('quiz.release',e,actor,null,jsonb_build_object('live_id',l),gen_random_uuid());
 submission:=gen_random_uuid();perform public.connect_dispatch('quiz.complete',e,actor,null,jsonb_build_object('live_id',l),submission);perform public.connect_dispatch('quiz.complete',e,actor,null,jsonb_build_object('live_id',l),submission);
 if (select points from public.connect_scores where participant_id=pid and question_id=q)<>0 or (select points from public.connect_scores where participant_id=pid2 and question_id=q)<>1 or (select points from public.connect_scores where participant_id=pid3 and question_id=q)<>0 then raise exception 'Latest answer / no-response scoring mismatch';end if;
 if (select count(*) from public.connect_scores where question_id=q)<>3 then raise exception 'Score duplication';end if;
 select id into m from public.connect_meals where event_id=e and legacy_session='day1';submission:=gen_random_uuid();r:=public.connect_dispatch('meal.checkin',e,actor,null,jsonb_build_object('meal_id',m,'token',token,'device_id','TEST','idempotency_key',submission),submission);if r->>'status'<>'accepted' then raise exception 'Eligible check-in rejected';end if;
 r:=public.connect_dispatch('meal.checkin',e,actor,null,jsonb_build_object('meal_id',m,'token',token,'device_id','TEST','idempotency_key',gen_random_uuid()),gen_random_uuid());if r->>'status'<>'duplicate' then raise exception 'Duplicate check-in accepted';end if;
 r:=public.connect_dispatch('game.create',e,null,s,'{}',gen_random_uuid());room:=r->>'code';perform public.connect_dispatch('game.join',e,null,s2,jsonb_build_object('code',room),gen_random_uuid());
 begin perform public.connect_dispatch('game.join',e,null,s3,jsonb_build_object('code',room),gen_random_uuid());raise exception 'Third player accepted';exception when others then if sqlerrm not like 'ROOM_FULL:%' then raise;end if;end;
 r:=public.connect_dispatch('game.get',e,null,s,jsonb_build_object('code',room),null);r2:=public.connect_dispatch('game.move',e,null,s,jsonb_build_object('code',room,'version',(r->>'version')::integer,'cell',0,'move_id',gen_random_uuid()),gen_random_uuid());if r2->'board'->>0<>'1' then raise exception 'Valid move rejected';end if;
 begin perform public.connect_dispatch('participants.list',e,gen_random_uuid(),null,'{}',null);raise exception 'Tenant access allowed';exception when others then if sqlerrm not like 'FORBIDDEN:%' then raise;end if;end;
 perform public.connect_dispatch('credentials.revoke',e,actor,null,jsonb_build_object('participant_id',pid,'reason','TEST revocation'),gen_random_uuid());
 begin perform public.connect_dispatch('identity.profile',e,null,s,'{}',null);raise exception 'Revoked session accepted';exception when others then if sqlerrm not like 'ACCESS_DENIED:%' then raise;end if;end;
 raise notice 'Connect integration assertions passed; rolling back fixtures.';
end $$;
rollback;
