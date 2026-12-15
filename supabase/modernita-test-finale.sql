-- La città moderna: test finale «La catena della modernità» (docs/TEST-FINALE.md).
-- APPLICATO in produzione il 15 dicembre 2026 con l'autorizzazione del docente (migrazione `modernita_test_finale`),
-- dopo modernita-classe.sql.
-- Copia di halmob01/sito-anno-mille, supabase/anno-mille-test-finale.sql (applicata lì in produzione il 15 dicembre 2026), con
-- tabelle e funzioni proprie (modernita_*) e chiave di gioco 'modernita': non tocca né legge le risposte di Anno Mille.
-- Tabelle nuove e isolate nello schema chiuso: non modifica sessioni, risultati né salvataggi. Idempotente.
-- Lo studente salva le sue risposte con il codice della sessione e la sua identità (derivata da pseudonimo e PIN o chiave,
-- come per il salvataggio della partita). Il docente proprietario della sessione legge tutto, scrive voto e commento sulle
-- risposte aperte R1-R3 e può cancellare le risposte della sessione. Lo studente vede solo il commento.
-- Le domande chiuse sono formative: la correzione avviene nel browser e arriva qui come informazione, non come voto.
-- Con la sessione si cancellano anche le risposte (on delete cascade).

create table if not exists classroom_private.modernita_answers(
 session_id uuid not null references public.classroom_sessions(id) on delete cascade,
 player_id uuid not null,
 alias text not null check(char_length(alias) between 1 and 24),
 item text not null check(item ~ '^T[1-4]\.[0-9]$|^R[1-3]$'),
 answer jsonb not null check(pg_column_size(answer)<=6000),
 correct boolean,
 attempts smallint not null default 0 check(attempts between 0 and 999),
 solution_seen boolean not null default false,
 updated_at timestamptz not null default now(),
 primary key(session_id,player_id,item)
);
create table if not exists classroom_private.modernita_grades(
 session_id uuid not null references public.classroom_sessions(id) on delete cascade,
 player_id uuid not null,
 item text not null check(item ~ '^R[1-3]$'),
 grade text check(grade is null or char_length(grade) between 1 and 12),
 comment text check(comment is null or char_length(comment)<=1500),
 updated_at timestamptz not null default now(),
 primary key(session_id,player_id,item)
);
alter table classroom_private.modernita_answers enable row level security;
alter table classroom_private.modernita_grades enable row level security;
revoke all on classroom_private.modernita_answers,classroom_private.modernita_grades from public,anon,authenticated;

create or replace function classroom_private.modernita_test(p_op text,p_code text,p_player uuid,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare s public.classroom_sessions%rowtype; item_id text;
begin
 if auth.uid() is not null or p_code is null or p_code !~ '^[0-9A-Fa-f]{16}$' or p_player is null
  or p_data is null or jsonb_typeof(p_data)<>'object' or pg_column_size(p_data)>8000 then return '{"ok":false,"error":"invalid-request"}'; end if;
 select * into s from public.classroom_sessions
 where join_code_hash=pg_catalog.sha256(pg_catalog.convert_to(upper(p_code),'UTF8')) and game_key='modernita'
 and closed_at is null and expires_at>now();
 if not found then return '{"ok":false,"error":"session-unavailable"}'; end if;
 if p_op='load' then
  return jsonb_build_object('ok',true,
   'answers',coalesce((select jsonb_object_agg(a.item,jsonb_build_object('answer',a.answer,'correct',a.correct,'attempts',a.attempts,'solutionSeen',a.solution_seen))
    from classroom_private.modernita_answers a where a.session_id=s.id and a.player_id=p_player),'{}'::jsonb),
   'comments',coalesce((select jsonb_object_agg(g.item,g.comment) from classroom_private.modernita_grades g
    where g.session_id=s.id and g.player_id=p_player and g.comment is not null),'{}'::jsonb));
 end if;
 if p_op='answer' then
  item_id:=coalesce(p_data->>'item','');
  if item_id !~ '^T[1-4]\.[0-9]$|^R[1-3]$' or p_data->'answer' is null or jsonb_typeof(p_data->'answer')='null'
   or char_length(btrim(coalesce(p_data->>'alias','')))<1 or char_length(btrim(p_data->>'alias'))>24 or (p_data->>'alias') ~ '[\x01-\x1f\x7f]'
   or coalesce(p_data->>'attempts','0') !~ '^[0-9]{1,3}$'
   or jsonb_typeof(coalesce(p_data->'solutionSeen','false'::jsonb))<>'boolean'
   or jsonb_typeof(coalesce(p_data->'correct','null'::jsonb)) not in ('boolean','null') then return '{"ok":false,"error":"invalid-answer"}'; end if;
  if item_id ~ '^R' and (jsonb_typeof(p_data->'answer')<>'string' or char_length(p_data->>'answer')>2000 or btrim(p_data->>'answer')='') then
   return '{"ok":false,"error":"invalid-answer"}'; end if;
  if not exists(select 1 from classroom_private.modernita_answers where session_id=s.id and player_id=p_player)
   and (select count(distinct player_id) from classroom_private.modernita_answers where session_id=s.id)>=100 then
   return '{"ok":false,"error":"session-full"}'; end if;
  insert into classroom_private.modernita_answers(session_id,player_id,alias,item,answer,correct,attempts,solution_seen,updated_at)
  values(s.id,p_player,btrim(p_data->>'alias'),item_id,p_data->'answer',(p_data->>'correct')::boolean,
   coalesce((p_data->>'attempts')::smallint,0),coalesce((p_data->>'solutionSeen')::boolean,false),now())
  on conflict(session_id,player_id,item) do update set alias=excluded.alias,answer=excluded.answer,correct=excluded.correct,
   attempts=greatest(classroom_private.modernita_answers.attempts,excluded.attempts),
   solution_seen=classroom_private.modernita_answers.solution_seen or excluded.solution_seen,updated_at=now();
  return '{"ok":true}';
 end if;
 return '{"ok":false,"error":"invalid-operation"}';
end;$$;

create or replace function classroom_private.modernita_test_teacher(p_op text,p_data jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); s public.classroom_sessions%rowtype; pid uuid;
begin
 if uid is null or p_data is null or jsonb_typeof(p_data)<>'object' or pg_column_size(p_data)>8192
  or coalesce(p_data->>'id','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then return '{"ok":false,"error":"unauthorized"}'; end if;
 select * into s from public.classroom_sessions where id=(p_data->>'id')::uuid and teacher_id=uid and game_key='modernita';
 if not found then return '{"ok":false,"error":"unauthorized"}'; end if;
 if p_op='answers' then
  return jsonb_build_object('ok',true,'rows',coalesce((select jsonb_agg(jsonb_build_object('player',p.player_id,'alias',p.alias,
   'answers',(select jsonb_object_agg(a.item,jsonb_build_object('answer',a.answer,'correct',a.correct,'attempts',a.attempts,'solutionSeen',a.solution_seen,'at',a.updated_at))
     from classroom_private.modernita_answers a where a.session_id=s.id and a.player_id=p.player_id),
   'grades',coalesce((select jsonb_object_agg(g.item,jsonb_build_object('grade',g.grade,'comment',g.comment))
     from classroom_private.modernita_grades g where g.session_id=s.id and g.player_id=p.player_id),'{}'::jsonb)) order by lower(p.alias),p.player_id)
   from (select distinct on (player_id) player_id,alias from classroom_private.modernita_answers where session_id=s.id order by player_id,updated_at desc) p),'[]'::jsonb));
 end if;
 if p_op='grade' then
  if coalesce(p_data->>'player','') !~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' or coalesce(p_data->>'item','') !~ '^R[1-3]$'
   or char_length(coalesce(p_data->>'grade',''))>12 or char_length(coalesce(p_data->>'comment',''))>1500 then return '{"ok":false,"error":"invalid-grade"}'; end if;
  select player_id into pid from classroom_private.modernita_answers where session_id=s.id and player_id=(p_data->>'player')::uuid limit 1;
  if pid is null then return '{"ok":false,"error":"unauthorized"}'; end if;
  insert into classroom_private.modernita_grades(session_id,player_id,item,grade,comment,updated_at)
  values(s.id,pid,p_data->>'item',nullif(btrim(coalesce(p_data->>'grade','')),''),nullif(btrim(coalesce(p_data->>'comment','')),''),now())
  on conflict(session_id,player_id,item) do update set grade=excluded.grade,comment=excluded.comment,updated_at=now();
  return '{"ok":true}';
 end if;
 if p_op='clear' then
  delete from classroom_private.modernita_grades where session_id=s.id;
  delete from classroom_private.modernita_answers where session_id=s.id;
  return '{"ok":true}';
 end if;
 return '{"ok":false,"error":"invalid-operation"}';
end;$$;

revoke all on function classroom_private.modernita_test(text,text,uuid,jsonb),classroom_private.modernita_test_teacher(text,jsonb) from public,anon,authenticated;
-- Come per l'attivazione dei docenti: le funzioni private si raggiungono solo attraverso i wrapper pubblici.
grant usage on schema classroom_private to anon,authenticated;
grant execute on function classroom_private.modernita_test(text,text,uuid,jsonb) to anon;
grant execute on function classroom_private.modernita_test_teacher(text,jsonb) to authenticated;
create or replace function public.modernita_test(p_op text,p_code text,p_player uuid,p_data jsonb)
returns jsonb language sql volatile security invoker set search_path='' as $$select classroom_private.modernita_test(p_op,p_code,p_player,p_data);$$;
create or replace function public.modernita_test_teacher(p_op text,p_data jsonb)
returns jsonb language sql volatile security invoker set search_path='' as $$select classroom_private.modernita_test_teacher(p_op,p_data);$$;
revoke all on function public.modernita_test(text,text,uuid,jsonb),public.modernita_test_teacher(text,jsonb) from public,anon,authenticated;
grant execute on function public.modernita_test(text,text,uuid,jsonb) to anon;
grant execute on function public.modernita_test_teacher(text,jsonb) to authenticated;
comment on function public.modernita_test(text,text,uuid,jsonb) is 'La città moderna final test: a student saves and reads only their own answers (and teacher comments) while the session is open.';
comment on function public.modernita_test_teacher(text,jsonb) is 'La città moderna final test: the owning teacher reads all answers of a session, grades open answers, or clears the session answers.';
