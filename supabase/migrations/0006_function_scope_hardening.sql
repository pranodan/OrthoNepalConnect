-- Resolve PL/pgSQL row-variable/table-alias collisions without changing data.
do $$ declare signature text;ddl text;begin
 foreach signature in array array['public.connect_core(text,uuid,uuid,text,jsonb)','public.connect_snapshot(uuid,uuid,text)','public.connect_tick(uuid)'] loop
 ddl:=pg_get_functiondef(signature::regprocedure);
 ddl:=replace(ddl,'AS $function$','AS $function$'||chr(10)||'#variable_conflict use_column'||chr(10));ddl:=replace(ddl,'max(sc.created_at) as achieved_at','max(sc.created_at) filter(where sc.points=1) as achieved_at');execute ddl;end loop;
 ddl:=pg_get_functiondef('public.connect_quiz(text,uuid,uuid,text,jsonb)'::regprocedure);
 ddl:=replace(ddl,'AS $function$','AS $function$'||chr(10)||'#variable_conflict use_variable'||chr(10));
 ddl:=replace(ddl,'select jsonb_agg(to_jsonb(q)) from connect_questions q where event_id=e','select jsonb_agg(to_jsonb(question_row)) from connect_questions question_row where event_id=e');execute ddl;
 ddl:=pg_get_functiondef('public.connect_operations(text,uuid,uuid,text,jsonb)'::regprocedure);
 ddl:=replace(ddl,'select jsonb_agg(to_jsonb(r)) from connect_rooms r where event_id=e','select jsonb_agg(to_jsonb(room_row)) from connect_rooms room_row where event_id=e');
 ddl:=replace(ddl,'select jsonb_agg(to_jsonb(c)) from connect_campaigns c where event_id=e','select jsonb_agg(to_jsonb(campaign_row)) from connect_campaigns campaign_row where event_id=e');
 ddl:=replace(ddl,'select m.*,(select count(*) from connect_entitlements where meal_id=m.id and eligible) as eligible,(select count(*) from connect_checkins where meal_id=m.id) as accepted from connect_meals m where event_id=e','select meal_row.*,(select count(*) from connect_entitlements where meal_id=meal_row.id and eligible) as eligible,(select count(*) from connect_checkins where meal_id=meal_row.id) as accepted from connect_meals meal_row where event_id=e');
 ddl:=replace(ddl,'select c.id,c.created_at,c.device_id,c.reason,p.name from connect_checkins c join connect_participants p on p.id=c.participant_id where c.meal_id=m.id order by c.created_at desc','select checkin_row.id,checkin_row.created_at,checkin_row.device_id,checkin_row.reason,person_row.name from connect_checkins checkin_row join connect_participants person_row on person_row.id=checkin_row.participant_id where checkin_row.meal_id=m.id order by checkin_row.created_at desc');execute ddl;
end $$;
