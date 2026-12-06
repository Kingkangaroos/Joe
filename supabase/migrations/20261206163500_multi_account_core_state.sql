-- Gamenfy multi-account canonical browser state.
begin;
create table if not exists public.user_app_state (
 user_id uuid not null references auth.users(id) on delete cascade,
 key text not null,
 data jsonb not null default '{}'::jsonb,
 updated_at timestamptz not null default now(),
 restore_generation bigint not null default 0,
 state_version bigint not null default 0,
 primary key(user_id,key),
 check(key in ('rpg','finance','health'))
);
alter table public.user_app_state enable row level security;
create policy "owner select" on public.user_app_state for select to authenticated using ((select auth.uid())=user_id);
revoke all on public.user_app_state from anon;
revoke insert,update,delete on public.user_app_state from authenticated;
grant select on public.user_app_state to authenticated;
insert into public.user_app_state(user_id,key,data,updated_at,restore_generation,state_version)
select user_id,key,data,updated_at,restore_generation,state_version from public.app_state
where key in ('rpg','finance','health') on conflict(user_id,key) do nothing;

create or replace function public.gamenfy_mirror_user_state_to_legacy()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if pg_trigger_depth()>1 then return new; end if;
 update public.app_state legacy set data=new.data where legacy.user_id=new.user_id and legacy.key=new.key;
 return new;
end; $$;
create or replace function public.gamenfy_mirror_legacy_state_to_user()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if pg_trigger_depth()>1 or new.key not in ('rpg','finance','health') then return new; end if;
 insert into public.user_app_state(user_id,key,data,updated_at,restore_generation,state_version)
 values(new.user_id,new.key,new.data,new.updated_at,new.restore_generation,greatest(new.state_version,1))
 on conflict(user_id,key) do update set data=excluded.data,updated_at=excluded.updated_at,
 restore_generation=excluded.restore_generation,state_version=public.user_app_state.state_version+1;
 return new;
end; $$;
revoke execute on function public.gamenfy_mirror_user_state_to_legacy() from public,anon,authenticated,service_role;
revoke execute on function public.gamenfy_mirror_legacy_state_to_user() from public,anon,authenticated,service_role;
create trigger gamenfy_user_state_to_legacy after insert or update on public.user_app_state
for each row execute function public.gamenfy_mirror_user_state_to_legacy();
create trigger gamenfy_legacy_state_to_user after insert or update on public.app_state
for each row execute function public.gamenfy_mirror_legacy_state_to_user();

create or replace function public.gamenfy_write_app_state(
 p_key text,p_data jsonb,p_expected_generation bigint,p_expected_version bigint
) returns table(key text,restore_generation bigint,state_version bigint,updated_at timestamptz)
language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=(select auth.uid()); v_exists boolean:=false; v_generation bigint:=0; v_version bigint:=0; v_now timestamptz:=clock_timestamp();
begin
 if v_uid is null then raise exception 'authentication required' using errcode='28000'; end if;
 if p_key not in ('rpg','finance','health') then raise exception 'unsupported app_state key' using errcode='22023'; end if;
 if p_data is null or jsonb_typeof(p_data)<>'object' then raise exception 'app_state data must be a JSON object' using errcode='22023'; end if;
 if p_expected_generation is null or p_expected_generation<0 or p_expected_version is null or p_expected_version<0 then raise exception 'expected generation/version must be non-negative' using errcode='22023'; end if;
 select true,s.restore_generation,s.state_version into v_exists,v_generation,v_version from public.user_app_state s where s.user_id=v_uid and s.key=p_key for update;
 if coalesce(v_exists,false) then
  if v_generation<>p_expected_generation then raise exception 'restore generation conflict' using errcode='40001'; end if;
  if v_version<>p_expected_version then raise exception 'state version conflict' using errcode='40001'; end if;
  return query update public.user_app_state s set data=p_data,updated_at=v_now,state_version=s.state_version+1
  where s.user_id=v_uid and s.key=p_key returning s.key,s.restore_generation,s.state_version,s.updated_at;
 end if;
 if p_expected_generation<>0 or p_expected_version<>0 then raise exception 'missing baseline conflict' using errcode='40001'; end if;
 return query insert into public.user_app_state(user_id,key,data,updated_at,restore_generation,state_version)
 values(v_uid,p_key,p_data,v_now,0,1) returning user_app_state.key,user_app_state.restore_generation,user_app_state.state_version,user_app_state.updated_at;
end; $$;
revoke execute on function public.gamenfy_write_app_state(text,jsonb,bigint,bigint) from public,anon;
grant execute on function public.gamenfy_write_app_state(text,jsonb,bigint,bigint) to authenticated;
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='user_app_state')
 then alter publication supabase_realtime add table public.user_app_state; end if;
end; $$;
commit;
