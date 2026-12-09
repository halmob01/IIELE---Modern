-- Modernità: Ricomincia in modalità classe (da applicare dopo modernita-classroom.sql e modernita-classroom-roster.sql; vedi docs/BACKEND-MODERNITA.md).
-- Lo studente può azzerare la propria partita: il turno torna a 0, la revisione continua a crescere (così i salvataggi vecchi restano rifiutati) e gli indicatori
-- consenso e tensione della partita lasciata vengono azzerati. I progressi delle partite precedenti non si perdono: restano il turno più alto raggiunto (best_cycle),
-- le partite finite (finished) e il numero di ripartenze (restarts), visibili al docente.
-- Idempotente: si può eseguire più volte e in qualunque ordine rispetto agli altri due file. Aggiunge solo colonne (con valori predefiniti): non cancella né modifica i progressi esistenti.
-- Questo file porta la versione COMPLETA di modernita_rows e modernita_student (comprende la chiave del roster e le correzioni di classroom.sql: join con alias-taken, errori distinti
-- per classe chiusa o scaduta, consenso e tensione facoltativi nell'aggiornamento). Se si modifica una di queste funzioni, si modifica qui e in classroom.sql insieme.

alter table classroom_private.modernita_players add column if not exists ticket uuid unique;
alter table classroom_private.modernita_players add column if not exists restarts integer not null default 0 check(restarts between 0 and 10000);
alter table classroom_private.modernita_players add column if not exists best_cycle integer not null default 0 check(best_cycle between 0 and 10000);
alter table classroom_private.modernita_players add column if not exists finished integer not null default 0 check(finished between 0 and 10000);

create or replace function classroom_private.modernita_rows(p_session uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object('player',player_id,'alias',alias,'revision',revision,'cycle',cycle,'consent',consent,'tension',tension,'status',status,'ticket',ticket,'restarts',restarts,'bestCycle',greatest(best_cycle,cycle),'finished',finished+(status='ended')::int) order by alias,player_id),'[]'::jsonb)
 from classroom_private.modernita_players where session_id=p_session;
$$;
revoke all on function classroom_private.modernita_rows(uuid) from public,anon,authenticated;

create or replace function classroom_private.modernita_student(p_game text,p_version integer,p_op text,p_data jsonb)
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
 -- Nuova partita: turno a 0, revisione +1 (i progressi successivi ripartono da qui), indicatori azzerati; la partita lasciata resta in best_cycle e finished.
 -- Opera solo sulla riga dello studente identificato dalla sua chiave. Limiti: revisione al massimo 30000, ripartenze e partite finite al massimo 10000.
 if p_op='restart' then
  if p.revision>=30000 or p.restarts>=10000 or p.finished>=10000 then return '{"ok":false,"error":"invalid-progress"}';end if;
  update classroom_private.modernita_players set revision=revision+1,cycle=0,consent=null,tension=null,status='playing',restarts=restarts+1,
   best_cycle=greatest(best_cycle,cycle),finished=finished+(status='ended')::int
   where session_id=s.id and player_id=p.player_id returning * into p;
  return jsonb_build_object('ok',true,'revision',p.revision,'restarts',p.restarts);
 end if;
 return '{"ok":false,"error":"invalid-operation"}';
end;$$;
revoke all on function classroom_private.modernita_student(text,integer,text,jsonb) from public,anon,authenticated;
grant execute on function classroom_private.modernita_student(text,integer,text,jsonb) to anon;
