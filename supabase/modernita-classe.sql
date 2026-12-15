-- La città moderna: classe con QR permanente e salvataggio in classe, sullo stesso backend di Anno Mille.
-- APPLICATO in produzione il 15 dicembre 2026 con l'autorizzazione del docente (migrazione `modernita_classe`), dopo aver
-- verificato che public.classroom_sessions accetti game_key='modernita' e che save_game/load_game in produzione fossero
-- identiche a queste salvo la chiave di gioco.
-- Presuppone già applicati gli script di Anno Mille (halmob01/sito-anno-mille/supabase): anno-mille-save.sql,
-- anno-mille-save-30.sql, anno-mille-standing.sql, anno-mille-classes.sql, anno-mille-roster.sql, anno-mille-no-expiry.sql.
-- Classi, elenco studenti e podio sono già indipendenti dal gioco: non servono modifiche.
-- Cosa cambia: (1) le sessioni 'modernita' non scadono (come 'anno-mille'); (2) salvataggio e ripresa della partita
-- accettano anche 'modernita' (stessa tabella, righe separate per sessione). Il quiz 'feudo-ii' resta a 7 giorni.
-- Idempotente. Le funzioni save_game/load_game sono quelle di Anno Mille con l'unico cambio della chiave di gioco ammessa.

-- 1. Sessioni senza scadenza anche per la città moderna
alter table public.classroom_sessions drop constraint if exists classroom_sessions_check;
alter table public.classroom_sessions add constraint classroom_sessions_check
 check (expires_at>created_at and (expires_at<=created_at+interval '7 days' or game_key in ('anno-mille','modernita')));
create or replace function classroom_private.modernita_no_expiry() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if new.game_key='modernita' then new.expires_at:='2100-01-01 00:00:00+00'::timestamptz; end if;
 return new;
end $$;
revoke all on function classroom_private.modernita_no_expiry() from public,anon,authenticated;
drop trigger if exists classroom_sessions_modernita_no_expiry on public.classroom_sessions;
create trigger classroom_sessions_modernita_no_expiry before insert or update of expires_at on public.classroom_sessions
 for each row execute function classroom_private.modernita_no_expiry();

-- 2. Salvataggio in classe: stessa logica di anno-mille-save-30.sql, chiave 'anno-mille' oppure 'modernita'
create or replace function classroom_private.save_game(p_code text,p_game text,p_player uuid,p_data jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
declare s public.classroom_sessions%rowtype; cmds jsonb; n integer; seed_value integer; old integer; restart boolean;
begin
 if auth.uid() is not null or p_game is null or p_game not in ('anno-mille','modernita') or p_code is null or p_code !~ '^[0-9A-Fa-f]{16}$' or p_player is null
  or p_data is null or jsonb_typeof(p_data)<>'object' or octet_length(p_data::text)>7000 then return false; end if;
 cmds:=p_data->'commands';
 if cmds is null or jsonb_typeof(cmds)<>'array' or jsonb_typeof(p_data->'seed')<>'number' then return false; end if;
 n:=jsonb_array_length(cmds);
 if n>30 then return false; end if;
 if exists(select 1 from jsonb_array_elements(cmds) c where jsonb_typeof(c)<>'object' or jsonb_typeof(c->'ids')<>'array' or jsonb_array_length(c->'ids')>3) then return false; end if;
 seed_value:=(p_data->>'seed')::integer;
 restart:=coalesce((p_data->>'restart')::boolean,false);
 select * into s from public.classroom_sessions
 where join_code_hash=pg_catalog.sha256(pg_catalog.convert_to(upper(p_code),'UTF8')) and game_key=p_game
 and closed_at is null and expires_at>now() for update;
 if not found then return false; end if;
 select turns into old from classroom_private.anno_mille_saves where session_id=s.id and player_id=p_player;
 if old is null and (select count(*) from classroom_private.anno_mille_saves where session_id=s.id)>=100 then return false; end if;
 if old is not null and not restart and n<old then return false; end if;
 insert into classroom_private.anno_mille_saves(session_id,player_id,seed,turns,commands)
 values(s.id,p_player,seed_value,n,cmds)
 on conflict(session_id,player_id) do update set seed=excluded.seed,turns=excluded.turns,commands=excluded.commands,updated_at=now();
 return true;
end;
$$;
create or replace function classroom_private.load_game(p_code text,p_game text,p_player uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare s public.classroom_sessions%rowtype; r classroom_private.anno_mille_saves%rowtype;
begin
 if auth.uid() is not null or p_game is null or p_game not in ('anno-mille','modernita') or p_code is null or p_code !~ '^[0-9A-Fa-f]{16}$' or p_player is null then return null; end if;
 select * into s from public.classroom_sessions
 where join_code_hash=pg_catalog.sha256(pg_catalog.convert_to(upper(p_code),'UTF8')) and game_key=p_game
 and closed_at is null and expires_at>now();
 if not found then return null; end if;
 select * into r from classroom_private.anno_mille_saves where session_id=s.id and player_id=p_player;
 if not found then return null; end if;
 return jsonb_build_object('seed',r.seed,'turns',r.turns,'commands',r.commands,'updated',r.updated_at);
end;
$$;
comment on function public.classroom_save_game(text,text,uuid,jsonb) is 'Capability-scoped save of the move list of an Anno Mille or Città moderna game (seed + at most 30 turns); only while the session is open; never goes back unless restart is set.';
