-- Modernità: classi, studenti e progressi (schema e funzioni di base). Tabelle e funzioni con prefisso modernita_: non toccano quelle di altri giochi.
-- Applicare per PRIMA (poi modernita-owner-activation.sql, modernita-classroom-roster.sql e modernita-classroom-restart.sql). Idempotente: si può eseguire più volte.
-- Le tre funzioni modernita_rows, modernita_student e modernita_teacher sono create SOLO se mancano: se i file roster e restart le hanno già
-- sostituite con la versione completa, riapplicare questo file non le riporta alla versione di base. Si possono quindi riapplicare i tre file in qualunque ordine.
-- Nessun dato di nessun altro gioco, nessun indirizzo personale. Vedi docs/BACKEND-MODERNITA.md e docs/AUDIT-BACKEND-MODERNITA.md.

create schema if not exists classroom_private;
revoke all on schema classroom_private from public;
grant usage on schema classroom_private to anon,authenticated;

-- Insegnanti abilitati. Tabella condivisibile con altri giochi: se esiste già non viene toccata (nemmeno i suoi privilegi).
do $$begin
 if to_regclass('public.classroom_teachers') is null then
  create table public.classroom_teachers(
   user_id uuid primary key references auth.users(id) on delete cascade,
   created_at timestamptz not null default now()
  );
  alter table public.classroom_teachers enable row level security;
  revoke all on public.classroom_teachers from public,anon,authenticated;
 end if;
end$$;

create table if not exists classroom_private.modernita_sessions (
 id uuid primary key default gen_random_uuid(),
 teacher_id uuid not null references auth.users(id) on delete cascade,
 game_key text not null, version integer not null check(version>0),
 label text not null check(char_length(label) between 1 and 80),
 code text not null unique check(code ~ '^[A-F0-9]{16}$'),
 seed bigint not null check(seed between 0 and 4294967295),
 created_at timestamptz not null default now(), expires_at timestamptz not null,
 closed_at timestamptz,
 enrollment_open boolean not null default true
);
create table if not exists classroom_private.modernita_players (
 session_id uuid not null references classroom_private.modernita_sessions(id) on delete cascade,
 player_id uuid not null default gen_random_uuid(),
 secret_hash bytea not null check(octet_length(secret_hash)=32),
 alias text not null check(char_length(alias) between 1 and 24),
 revision integer not null default 0 check(revision between 0 and 30000),
 cycle integer not null default 0 check(cycle between 0 and 20),
 consent integer check(consent between 0 and 100),
 tension integer check(tension between 0 and 100),
 status text not null default 'joined' check(status in ('joined','playing','interrupted','ended')),
 primary key(session_id,player_id),unique(session_id,secret_hash),unique(session_id,alias)
);
alter table classroom_private.modernita_sessions enable row level security;
alter table classroom_private.modernita_players enable row level security;
revoke all on classroom_private.modernita_sessions,classroom_private.modernita_players from public,anon,authenticated;

do $m$begin
 if to_regprocedure('classroom_private.modernita_rows(uuid)') is null then
  execute $f$
create function classroom_private.modernita_rows(p_session uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('player',player_id,'alias',alias,'revision',revision,'cycle',cycle,'consent',consent,'tension',tension,'status',status) order by alias,player_id),'[]'::jsonb)
 from classroom_private.modernita_players where session_id=p_session;
$$;

  $f$;
 end if;
end$m$;
revoke all on function classroom_private.modernita_rows(uuid) from public,anon,authenticated;

-- Funzione dello studente (anonimo): entra con codice classe, alias e chiave segreta (uuid v4); aggiorna il proprio progresso.
do $m$begin
 if to_regprocedure('classroom_private.modernita_student(text,integer,text,jsonb)') is null then
  execute $f$
create function classroom_private.modernita_student(p_game text,p_version integer,p_op text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s classroom_private.modernita_sessions%rowtype; p classroom_private.modernita_players%rowtype;
 digest bytea; alias_text text; rev integer; cyc integer; con integer; ten integer; stat text;
begin
 if auth.uid() is not null or p_game is distinct from 'modernita' or p_version is null or p_version not between 1 and 100 or p_data is null or jsonb_typeof(p_data)<>'object'
 or pg_column_size(p_data)>2048 or coalesce(p_data->>'code','') !~ '^[A-F0-9]{16}$'
 or coalesce(p_data->>'secret','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$' then
  return '{"ok":false,"error":"invalid-request"}'; end if;
 digest:=pg_catalog.sha256(pg_catalog.convert_to(p_data->>'secret','UTF8'));
 select * into s from classroom_private.modernita_sessions where code=p_data->>'code' and game_key=p_game and version=p_version for update;
 if not found then return '{"ok":false,"error":"session-unavailable"}';end if;
 if s.closed_at is not null then return '{"ok":false,"error":"session-closed"}';end if;
 if s.expires_at<=now() then return '{"ok":false,"error":"session-expired"}';end if;
 select * into p from classroom_private.modernita_players where session_id=s.id and secret_hash=digest;
 if p_op='join' then
  alias_text:=btrim(p_data->>'alias');
  if alias_text is null or char_length(alias_text) not between 1 and 24 or alias_text ~ '[[:cntrl:]]' then return '{"ok":false,"error":"invalid-alias"}';end if;
  if p.player_id is not null and p.alias<>alias_text then return '{"ok":false,"error":"identity-conflict"}';end if;
  if p.player_id is null then
   if not s.enrollment_open then return '{"ok":false,"error":"enrollment-paused"}';end if;
   if exists(select 1 from classroom_private.modernita_players where session_id=s.id and alias=alias_text) then return '{"ok":false,"error":"alias-taken"}';end if;
   if (select count(*) from classroom_private.modernita_players where session_id=s.id)>=60 then return '{"ok":false,"error":"class-full"}';end if;
   insert into classroom_private.modernita_players(session_id,secret_hash,alias) values(s.id,digest,alias_text) returning * into p;
  end if;
  return jsonb_build_object('ok',true,'player',p.player_id,'session',s.id,'seed',s.seed,'revision',p.revision);
 end if;
 if p.player_id is null then return '{"ok":false,"error":"not-joined"}';end if;
 if p_op='board' then return '{"ok":false,"error":"unauthorized"}';end if;
 if p_op='update' then
  -- Progresso dichiarato dal dispositivo dello studente: revisione e turno interi, turno 0-20, consenso e tensione 0-100 (facoltativi).
  if coalesce(p_data->>'revision','') !~ '^[0-9]{1,5}$' or coalesce(p_data->>'cycle','') !~ '^[0-9]{1,5}$' then return '{"ok":false,"error":"invalid-progress"}';end if;
  rev:=(p_data->>'revision')::integer;cyc:=(p_data->>'cycle')::integer;stat:=p_data->>'status';
  if p_data ? 'consent' then
   if coalesce(p_data->>'consent','') !~ '^[0-9]{1,3}$' then return '{"ok":false,"error":"invalid-progress"}';end if;
   con:=(p_data->>'consent')::integer;
  end if;
  if p_data ? 'tension' then
   if coalesce(p_data->>'tension','') !~ '^[0-9]{1,3}$' then return '{"ok":false,"error":"invalid-progress"}';end if;
   ten:=(p_data->>'tension')::integer;
  end if;
  if rev>30000 or cyc>20 or coalesce(con,0)>100 or coalesce(ten,0)>100 or stat is null or stat not in ('playing','interrupted','ended') then return '{"ok":false,"error":"invalid-progress"}';end if;
  if rev=p.revision and cyc=p.cycle and stat=p.status and (con is null or con=p.consent) and (ten is null or ten=p.tension) then return '{"ok":true}';end if;
  if rev<=p.revision or cyc<p.cycle or p.status='ended' then return '{"ok":false,"error":"stale-progress"}';end if;
  update classroom_private.modernita_players set revision=rev,cycle=cyc,consent=coalesce(con,consent),tension=coalesce(ten,tension),status=stat where session_id=s.id and player_id=p.player_id;
  return '{"ok":true}';
 end if;
 return '{"ok":false,"error":"invalid-operation"}';
end;$$;

  $f$;
 end if;
end$m$;

-- Funzione del docente (autenticato e abilitato): classi proprie, elenco studenti, chiusura ed eliminazione. Il file roster aggiunge studenti con QR personale e proroga.
do $m$begin
 if to_regprocedure('classroom_private.modernita_teacher(text,integer,text,jsonb)') is null then
  execute $f$
create function classroom_private.modernita_teacher(p_game text,p_version integer,p_op text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid();s classroom_private.modernita_sessions%rowtype; lab text; days integer; code_text text; seed_value bigint;
begin
 if uid is null or not exists(select 1 from public.classroom_teachers where user_id=uid)
 or p_game is distinct from 'modernita' or p_version is null or p_version not between 1 and 100
 or p_data is null or jsonb_typeof(p_data)<>'object' or pg_column_size(p_data)>2048 then return '{"ok":false,"error":"unauthorized"}';end if;
 if p_op='list' then
  return jsonb_build_object('ok',true,'sessions',coalesce((select jsonb_agg(jsonb_build_object('id',id,'label',label,'code',code,'expires',expires_at,'closed',closed_at,'enrollmentOpen',enrollment_open) order by created_at desc) from (select * from classroom_private.modernita_sessions where teacher_id=uid and game_key=p_game and version=p_version order by created_at desc limit 100) q),'[]'::jsonb));
 end if;
 if p_op='create' then
  lab:=btrim(p_data->>'label');code_text:=p_data->>'code';
  if lab is null or char_length(lab) not between 1 and 80 or lab ~ '[[:cntrl:]]' or coalesce(code_text,'') !~ '^[A-F0-9]{16}$' or coalesce(p_data->>'days','') !~ '^[0-9]{1,2}$' or coalesce(p_data->>'seed','') !~ '^[0-9]{1,10}$' then return '{"ok":false,"error":"invalid-session"}';end if;
  days:=(p_data->>'days')::integer;seed_value:=(p_data->>'seed')::bigint;
  if days not between 1 and 30 or seed_value>4294967295 then return '{"ok":false,"error":"invalid-session"}';end if;
  if (select count(*) from classroom_private.modernita_sessions where teacher_id=uid)>=100 then return '{"ok":false,"error":"too-many-sessions"}';end if;
  insert into classroom_private.modernita_sessions(teacher_id,game_key,version,label,code,seed,expires_at) values(uid,p_game,p_version,lab,code_text,seed_value,now()+make_interval(days=>days)) returning * into s;
  return jsonb_build_object('ok',true,'id',s.id);
 end if;
 select * into s from classroom_private.modernita_sessions where id::text=p_data->>'id' and teacher_id=uid and game_key=p_game and version=p_version;
 if not found then return '{"ok":false,"error":"session-unavailable"}';end if;
 if p_op='board' then return jsonb_build_object('ok',true,'rows',classroom_private.modernita_rows(s.id));end if;
 if p_op='pause-enrollment' or p_op='resume-enrollment' then
  if s.closed_at is not null or s.expires_at<=now() then return '{"ok":false,"error":"session-unavailable"}';end if;
  update classroom_private.modernita_sessions set enrollment_open=(p_op='resume-enrollment') where id=s.id and teacher_id=uid and closed_at is null and expires_at>now();
  return '{"ok":true}';
 end if;
 if p_op='remove-player' then
  delete from classroom_private.modernita_players where session_id=s.id and player_id::text=p_data->>'player';
  return '{"ok":true}';
 end if;
 if p_op='delete' then
  if s.closed_at is null and s.expires_at>now() then return '{"ok":false,"error":"close-first"}';end if;
  delete from classroom_private.modernita_sessions where id=s.id and teacher_id=uid;
  return '{"ok":true}';
 end if;
 if p_op='close' then update classroom_private.modernita_sessions set closed_at=coalesce(closed_at,now()) where id=s.id;return '{"ok":true}';end if;
 return '{"ok":false,"error":"invalid-operation"}';
end;$$;

  $f$;
 end if;
end$m$;

-- Pulizia dei dati personali: cancella le classi scadute o chiuse (la data che viene prima) da più di `p_grace` (con gli studenti). NON è pianificata da questa migrazione:
-- la esegue il titolare (a mano o con pg_cron, vedi docs/BACKEND-MODERNITA.md). Nessun ruolo dell'API può chiamarla.
create or replace function classroom_private.modernita_purge(p_grace interval default interval '30 days') returns integer
language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 delete from classroom_private.modernita_sessions where least(expires_at,coalesce(closed_at,expires_at))<now()-p_grace;
 get diagnostics n=row_count;
 return n;
end;$$;
revoke all on function classroom_private.modernita_purge(interval) from public,anon,authenticated;

revoke all on function classroom_private.modernita_student(text,integer,text,jsonb),classroom_private.modernita_teacher(text,integer,text,jsonb) from public,anon,authenticated;
grant execute on function classroom_private.modernita_student(text,integer,text,jsonb) to anon;
grant execute on function classroom_private.modernita_teacher(text,integer,text,jsonb) to authenticated;
create or replace function public.modernita_student(p_game text,p_version integer,p_op text,p_data jsonb)
returns jsonb language sql security invoker set search_path='' as $$select classroom_private.modernita_student(p_game,p_version,p_op,p_data);$$;
create or replace function public.modernita_teacher(p_game text,p_version integer,p_op text,p_data jsonb)
returns jsonb language sql security invoker set search_path='' as $$select classroom_private.modernita_teacher(p_game,p_version,p_op,p_data);$$;
revoke all on function public.modernita_student(text,integer,text,jsonb),public.modernita_teacher(text,integer,text,jsonb) from public,anon,authenticated;
grant execute on function public.modernita_student(text,integer,text,jsonb) to anon;
grant execute on function public.modernita_teacher(text,integer,text,jsonb) to authenticated;
