-- La tabella dei docenti può essere condivisa con un altro gioco: se esiste già, la migrazione non ne cambia contenuto, RLS né privilegi.
\set ON_ERROR_STOP on
do $$begin create role anon nologin;exception when duplicate_object then null;end$$;
do $$begin create role authenticated nologin;exception when duplicate_object then null;end$$;
create schema auth;grant usage on schema auth to anon,authenticated;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
insert into auth.users values('11111111-1111-4111-8111-111111111111');
-- Come potrebbe averla creata un altro gioco: senza RLS, con una lettura concessa agli autenticati e un docente già abilitato.
create table public.classroom_teachers(user_id uuid primary key);
grant select on public.classroom_teachers to authenticated;
insert into public.classroom_teachers values('11111111-1111-4111-8111-111111111111');
\i supabase/modernita-classroom.sql
\i supabase/modernita-owner-activation.sql
\i supabase/modernita-classroom-roster.sql
do $$begin
 assert (select count(*) from public.classroom_teachers)=1,'docenti condivisi modificati';
 assert has_table_privilege('authenticated','public.classroom_teachers','select'),'privilegio dell altro gioco tolto';
 assert not (select relrowsecurity from pg_class where oid='public.classroom_teachers'::regclass),'RLS cambiata sulla tabella condivisa';
 assert not exists(select 1 from information_schema.columns where table_name='classroom_teachers' and column_name='created_at'),'colonne aggiunte alla tabella condivisa';
 -- Il docente già abilitato dall'altro gioco può creare una classe di Modernità.
 perform set_config('test.uid','11111111-1111-4111-8111-111111111111',false);
 assert (public.modernita_teacher('modernita',1,'create','{"label":"x","code":"0123456789ABCDEF","days":30,"seed":1}')->>'ok')='true';
 raise notice 'TUTTO OK (tabella condivisa)';
end$$;
