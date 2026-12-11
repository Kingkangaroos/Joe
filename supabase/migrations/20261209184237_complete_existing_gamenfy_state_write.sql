CREATE OR REPLACE FUNCTION public.gamenfy_write_app_state(p_key text, p_data jsonb, p_expected_generation bigint, p_expected_version bigint)
 RETURNS TABLE(key text, restore_generation bigint, state_version bigint, updated_at timestamp with time zone)
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
 v_uid uuid:=(select auth.uid()); v_exists boolean:=false;
 v_generation bigint:=0; v_version bigint:=0; v_now timestamptz:=clock_timestamp();
begin
 if v_uid is null then raise exception 'authentication required' using errcode='28000'; end if;
 if p_key not in ('rpg','finance','health') then raise exception 'unsupported app_state key' using errcode='22023'; end if;
 if p_data is null or jsonb_typeof(p_data)<>'object' then raise exception 'app_state data must be a JSON object' using errcode='22023'; end if;
 if p_expected_generation is null or p_expected_generation<0 or p_expected_version is null or p_expected_version<0 then
   raise exception 'expected generation/version must be non-negative' using errcode='22023';
 end if;

 select true,s.restore_generation,s.state_version into v_exists,v_generation,v_version
 from public.user_app_state s where s.user_id=v_uid and s.key=p_key for update;

 if coalesce(v_exists,false) then
   if v_generation<>p_expected_generation then raise exception 'restore generation conflict' using errcode='40001'; end if;
   if v_version<>p_expected_version then raise exception 'state version conflict' using errcode='40001'; end if;
   return query update public.user_app_state s
   set data=p_data,updated_at=v_now,state_version=s.state_version+1
   where s.user_id=v_uid and s.key=p_key
   returning s.key,s.restore_generation,s.state_version,s.updated_at;
   return;
 end if;

 if p_expected_generation<>0 or p_expected_version<>0 then
   raise exception 'missing baseline conflict' using errcode='40001';
 end if;

 return query insert into public.user_app_state(user_id,key,data,updated_at,restore_generation,state_version)
 values(v_uid,p_key,p_data,v_now,0,1)
 returning user_app_state.key,user_app_state.restore_generation,user_app_state.state_version,user_app_state.updated_at;
end; $function$;
