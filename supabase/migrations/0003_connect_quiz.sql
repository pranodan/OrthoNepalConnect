-- Server clock, row locks, latest-answer upserts and single-award score ledger.
create or replace function public.connect_tick(e uuid) returns void language plpgsql security definer set search_path=public,pg_temp as $$
declare l connect_live; begin
 select * into l from connect_live where event_id=e and phase not in ('complete','void') for update;
 if l.phase in ('regular_open','lifeline_requested','audience_poll_open') and l.deadline<=clock_timestamp() then
 update connect_live set phase='closed',version=version+1 where id=l.id;
 insert into connect_audit(event_id,action,resource_id) values(e,'quiz.deadline.closed',l.id);end if;end $$;
create or replace function public.connect_snapshot(e uuid,u uuid,s text) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare ev connect_events;l connect_live;q connect_questions;k connect_answer_keys;result jsonb;live jsonb;pid uuid;begin
 select * into ev from connect_events where id=e;
 if ev.id is null or (ev.status<>'published' and not connect_permitted(e,u,'quiz_operator') and not connect_permitted(e,u,'display') and not connect_permitted(e,u,'registration') and not connect_permitted(e,u,'quiz_author')) then raise exception 'NOT_FOUND: This event is unavailable.';end if;
 perform connect_tick(e);
 select * into l from connect_live where event_id=e and phase<>'void' order by opened_at desc limit 1;
 if l.id is not null and coalesce((ev.modules->>'quiz')::boolean,false) then
 select * into q from connect_questions where id=l.question_id;
 live:=jsonb_build_object('id',l.id,'question_id',q.id,'title',q.title,'options',q.options,'phase',l.phase,'deadline',l.deadline,'version',l.version,'team',l.team,'lifeline_used',l.lifeline_used);
 if l.phase in ('distribution','revealed','complete') then live:=live||jsonb_build_object('distribution',(select jsonb_agg(n order by n->>'option') from(select jsonb_build_object('option',i,'count',(select count(*) from connect_attempts where live_id=l.id and option_index=i)) n from generate_series(0,3)i)x));end if;
 if l.phase in ('revealed','complete') then select * into k from connect_answer_keys where question_id=q.id;live:=live||jsonb_build_object('correct',k.correct,'explanation',k.explanation);end if;
 if connect_permitted(e,u,'quiz_operator') then live:=live||jsonb_build_object('accepted_count',(select count(*) from connect_attempts where live_id=l.id));end if;
 if s is not null and s<>'' then pid:=connect_identity(e,s);live:=live||jsonb_build_object('selection',(select option_index from connect_attempts where live_id=l.id and participant_id=pid));end if;
 end if;
 result:=jsonb_build_object('event',jsonb_build_object('id',ev.id,'name',ev.name,'status',ev.status,'timezone',ev.timezone,'announcement',ev.announcement,'modules',ev.modules),'live',live,'server_time',clock_timestamp(),'schedule',coalesce((select jsonb_agg(to_jsonb(x)) from(select id,title,starts_at,room,speaker from connect_schedule where event_id=e order by starts_at)x),'[]'),'leaderboard',coalesce((select jsonb_agg(to_jsonb(x)) from(select rank() over(order by points desc,elapsed_ms,achieved_at) as rank,display_name,points,elapsed_ms from(select p.display_name,sum(sc.points) as points,sum(case when sc.points=1 then sc.elapsed_ms else 0 end) as elapsed_ms,max(sc.created_at) as achieved_at from connect_scores sc join connect_participants p on p.id=sc.participant_id where sc.event_id=e group by p.id,p.display_name)y order by points desc,elapsed_ms,achieved_at limit 100)x),'[]'));
 -- No quiz inventory is served in this release. Gold can never enter quiz scenes.
 if coalesce((ev.modules->>'sponsors')::boolean,false) then result:=result||jsonb_build_object('sponsors',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'tier',tier)) from connect_campaigns where event_id=e and active),'[]'));end if;
 return result;end $$;
create or replace function public.connect_quiz(a text,e uuid,u uuid,s text,b jsonb) returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare q connect_questions;l connect_live;pid uuid;phase text;d integer;result jsonb;begin
 if not coalesce((select (modules->>'quiz')::boolean from connect_events where id=e),false) then raise exception 'MODULE_DISABLED: Quiz is not enabled.';end if;
 if a='quiz.answer' then
 pid:=connect_identity(e,s);select * into l from connect_live where event_id=e and id=(b->>'live_id')::uuid for update;
 if l.id is null or l.phase not in ('regular_open','lifeline_requested','audience_poll_open') or l.deadline<=clock_timestamp() then raise exception 'QUESTION_CLOSED: Responses are no longer accepted.';end if;
 if not connect_rate('answer:'||pid,120) then raise exception 'RATE_LIMIT: Too many answer changes.';end if;
 insert into connect_attempts(live_id,participant_id,option_index,submission_id) values(l.id,pid,(b->>'option')::integer,(b->>'submission_id')::uuid) on conflict(live_id,participant_id) do update set option_index=excluded.option_index,submitted_at=clock_timestamp(),submission_id=excluded.submission_id;
 return jsonb_build_object('accepted',true,'option',(b->>'option')::integer,'server_time',clock_timestamp());end if;
 if a in ('quiz.questions','quiz.author') then
 if not connect_permitted(e,u,'quiz_author') and not (a='quiz.questions' and connect_permitted(e,u,'quiz_operator')) then raise exception 'FORBIDDEN: Quiz author permission required.';end if;
 if a='quiz.questions' then return coalesce((select jsonb_agg(to_jsonb(q)) from connect_questions q where event_id=e),'[]');end if;
 insert into connect_questions(event_id,title,options,duration) values(e,b->>'title',array(select jsonb_array_elements_text(b->'options')),(b->>'duration')::integer) returning * into q;
 insert into connect_answer_keys(question_id,correct,explanation) values(q.id,(b->>'correct')::integer,coalesce(b->>'explanation',''));
 insert into connect_audit(event_id,actor_id,action,resource_id) values(e,u,a,q.id);return to_jsonb(q);end if;
 if not connect_permitted(e,u,'quiz_operator') then raise exception 'FORBIDDEN: Quiz operator permission required.';end if;
 perform pg_advisory_xact_lock(hashtext(e::text));perform connect_tick(e);
 if a='quiz.open' then
 select * into q from connect_questions where event_id=e and id=(b->>'question_id')::uuid;if q.id is null then raise exception 'NOT_FOUND: Question not found.';end if;
 insert into connect_live(event_id,question_id,deadline) values(e,q.id,clock_timestamp()+make_interval(secs=>q.duration)) returning * into l;
 else select * into l from connect_live where event_id=e and id=(b->>'live_id')::uuid for update;if l.id is null then raise exception 'NOT_FOUND: Live question not found.';end if;
 phase:=l.phase;
 case a
 when 'quiz.request' then if phase<>'regular_open' or l.lifeline_used or char_length(coalesce(b->>'team',''))<1 then raise exception 'INVALID_STATE: Lifeline unavailable or team missing.';end if;phase:='lifeline_requested';
 when 'quiz.reject' then if phase<>'lifeline_requested' then raise exception 'INVALID_STATE: No pending lifeline.';end if;phase:='regular_open';
 when 'quiz.confirm' then if phase<>'lifeline_requested' or l.lifeline_used then raise exception 'INVALID_STATE: Lifeline must be requested first.';end if;d:=coalesce((b->>'duration')::integer,30);if d not between 5 and 300 then raise exception 'INVALID_DURATION: Use 5–300 seconds.';end if;phase:='audience_poll_open';l.deadline:=clock_timestamp()+make_interval(secs=>d);l.lifeline_used:=true;
 when 'quiz.pause' then if phase not in ('regular_open','audience_poll_open') then raise exception 'INVALID_STATE: Only an open question can pause.';end if;l.paused_phase:=phase;l.remaining:=greatest(0,ceil(extract(epoch from l.deadline-clock_timestamp())));phase:='paused';
 when 'quiz.resume' then if phase<>'paused' then raise exception 'INVALID_STATE: Question is not paused.';end if;phase:=l.paused_phase;l.deadline:=clock_timestamp()+make_interval(secs=>l.remaining);
 when 'quiz.close' then if phase not in ('regular_open','lifeline_requested','audience_poll_open','paused','closed') then raise exception 'INVALID_STATE: Question cannot close.';end if;phase:='closed';
 when 'quiz.distribution' then if phase<>'closed' then raise exception 'INVALID_STATE: Close the poll before revealing distribution.';end if;phase:='distribution';
 when 'quiz.release' then if phase not in ('closed','distribution') or (l.lifeline_used and phase<>'distribution') then raise exception 'INVALID_STATE: Reveal the closed poll distribution first.';end if;phase:='revealed';
 when 'quiz.complete' then if phase<>'revealed' then raise exception 'INVALID_STATE: Release the answer before completing.';end if;phase:='complete';
 insert into connect_scores(event_id,participant_id,question_id,points,elapsed_ms) select e,p.id,l.question_id,case when a.option_index=k.correct then 1 else 0 end,case when a.option_index=k.correct then greatest(0,(extract(epoch from a.submitted_at-l.opened_at)*1000)::bigint) else 0 end from connect_participants p left join connect_attempts a on a.participant_id=p.id and a.live_id=l.id join connect_answer_keys k on k.question_id=l.question_id where p.event_id=e on conflict(question_id,participant_id) do nothing;
 when 'quiz.reopen' then if phase not in ('closed','distribution') or char_length(coalesce(b->>'reason',''))<5 then raise exception 'INVALID_STATE: Reopen requires an unreleased question and reason.';end if;phase:=case when l.lifeline_used then 'audience_poll_open' else 'regular_open' end;l.deadline:=clock_timestamp()+interval '30 seconds';
 when 'quiz.void' then if phase in ('complete','void') or char_length(coalesce(b->>'reason',''))<5 then raise exception 'INVALID_STATE: Void requires an incomplete question and reason.';end if;phase:='void';
 else raise exception 'UNKNOWN_ACTION: Unsupported quiz control.';end case;
 update connect_live set phase=phase,deadline=l.deadline,lifeline_used=l.lifeline_used,team=case when a='quiz.request' then b->>'team' else l.team end,paused_phase=l.paused_phase,remaining=l.remaining,version=version+1 where id=l.id returning * into l;
 end if;
 insert into connect_audit(event_id,actor_id,action,resource_id,reason) values(e,u,a,l.id,coalesce(b->>'reason',''));return jsonb_build_object('id',l.id,'phase',l.phase,'version',l.version);
end $$;
revoke all on function public.connect_tick(uuid),public.connect_snapshot(uuid,uuid,text),public.connect_quiz(text,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.connect_tick(uuid),public.connect_snapshot(uuid,uuid,text),public.connect_quiz(text,uuid,uuid,text,jsonb) to service_role;
