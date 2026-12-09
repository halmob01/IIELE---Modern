-- Prova locale delle migrazioni di Modernità su PostgreSQL 16 con stub minimi di Supabase (auth.uid, ruoli, auth.users).
-- Non tocca nessun database reale. Scenari: creazione, duplicati, chiave uuid, proroga, isolamento fra docenti, anonimo senza accesso,
-- iscrizioni sospese, codice errato, progresso (limiti), classe piena, nessun inserimento parziale, chiusura/scadenza, pulizia, privilegi.
\set ON_ERROR_STOP on
do $$begin create role anon nologin;exception when duplicate_object then null;end$$;
do $$begin create role authenticated nologin;exception when duplicate_object then null;end$$;
create schema auth;
grant usage on schema auth to anon,authenticated;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
grant execute on function auth.uid() to anon,authenticated;
insert into auth.users(id,email,email_confirmed_at) values('11111111-1111-4111-8111-111111111111','a@example.invalid',now()),('22222222-2222-4222-8222-222222222222','b@example.invalid',now()),('33333333-3333-4333-8333-333333333333','c@example.invalid',now());

-- Migrazioni nell'ordine; la seconda e la terza volta provano l'idempotenza (riapplicando la prima si riapplica anche la terza).
\i supabase/modernita-classroom.sql
\i supabase/modernita-owner-activation.sql
\i supabase/modernita-classroom-roster.sql
\i supabase/modernita-classroom-roster.sql
\i supabase/modernita-classroom.sql
\i supabase/modernita-classroom-roster.sql

-- La tabella dei docenti è stata creata dalla migrazione: RLS attiva e nessun privilegio all'API.
do $$begin
 assert (select relrowsecurity from pg_class where oid='public.classroom_teachers'::regclass),'RLS spenta su classroom_teachers';
 assert not has_table_privilege('anon','public.classroom_teachers','select') and not has_table_privilege('authenticated','public.classroom_teachers','select'),'classroom_teachers leggibile dall API';
 assert (select bool_and(relrowsecurity) from pg_class where oid in ('classroom_private.modernita_sessions'::regclass,'classroom_private.modernita_players'::regclass)),'RLS spenta';
end$$;
insert into public.classroom_teachers(user_id) values('11111111-1111-4111-8111-111111111111'),('22222222-2222-4222-8222-222222222222');

-- Aiuti di prova (in pg_temp): chiamano le funzioni pubbliche come l'API, impostando l'utente.
create function pg_temp.T(u int,op text,d jsonb default '{}') returns jsonb language plpgsql as $$
begin
 perform set_config('test.uid',case u when 1 then '11111111-1111-4111-8111-111111111111' when 2 then '22222222-2222-4222-8222-222222222222' when 3 then '33333333-3333-4333-8333-333333333333' else '' end,false);
 return public.modernita_teacher('modernita',1,op,d);
end$$;
create function pg_temp.S(op text,d jsonb) returns jsonb language plpgsql as $$
begin perform set_config('test.uid','',false);return public.modernita_student('modernita',1,op,d);end$$;
create function pg_temp.U(sess uuid) returns jsonb language sql as $$select pg_temp.T(1,'board',jsonb_build_object('id',sess))$$;
create function pg_temp.uuid4(n int) returns text language sql as $$select '00000000-0000-4000-8000-'||lpad(n::text,12,'0')$$;

do $$
declare
 A constant text:='0123456789ABCDEF'; r jsonb; sid uuid; t1 text; t2 text; n int; ok boolean;
begin
 -- Creazione e codice duplicato.
 r:=pg_temp.T(1,'create',jsonb_build_object('label','2E','code',A,'days',30,'seed',7));
 assert (r->>'ok')='true','creazione fallita';sid:=(r->>'id')::uuid;
 begin perform pg_temp.T(1,'create',jsonb_build_object('label','x','code',A,'days',30,'seed',7));raise exception 'codice duplicato accettato';
 exception when unique_violation then null;end;
 for r in select pg_temp.T(1,'create',x) from unnest(array[
  '{"label":"","code":"0123456789ABCDE0","days":30,"seed":1}'::jsonb,
  '{"label":"x","code":"abc","days":30,"seed":1}','{"label":"x","code":"0123456789ABCDE1","days":31,"seed":1}',
  '{"label":"x","code":"0123456789ABCDE2","days":30,"seed":4294967296}','{"label":"x","code":"0123456789ABCDE3","days":0,"seed":1}']) x loop
  assert r->>'error'='invalid-session','creazione non valida accettata: '||r;
 end loop;
 assert (pg_temp.T(1,'create',jsonb_build_object('label','seme massimo','code','0123456789ABCDE4','days',30,'seed',4294967295))->>'ok')='true';

 -- Studenti: duplicato ignorato, chiave uuid v4, ordine per codice.
 r:=pg_temp.T(1,'add-players',jsonb_build_object('id',sid,'aliases','["2E-02","2E-01","2E-02"]'::jsonb));
 assert (r->>'added')::int=2,'duplicato non ignorato';assert jsonb_array_length(r->'rows')=2;
 assert (r->'rows'->0->>'alias')='2E-01','ordine';t1:=r->'rows'->0->>'ticket';t2:=r->'rows'->1->>'ticket';
 assert t1 ~ '^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$','chiave non uuid v4';assert t1<>t2;
 assert (r->'rows'->0->>'cycle')='0' and (r->'rows'->0->>'status')='joined' and r->'rows'->0->'consent'='null'::jsonb;
 assert (pg_temp.T(1,'add-players',jsonb_build_object('id',sid,'aliases','["2E-01"]'::jsonb))->>'added')='0','secondo inserimento dello stesso codice';
 -- Nessun inserimento parziale e limiti dell'elenco.
 r:=pg_temp.T(1,'add-players',jsonb_build_object('id',sid,'aliases',jsonb_build_array('ok-1',E'cattivo\nx')));
 assert r->>'error'='invalid-alias';
 assert pg_temp.T(1,'add-players',jsonb_build_object('id',sid,'aliases',jsonb_build_array('ok-1',repeat('x',25))))->>'error'='invalid-alias';
 assert pg_temp.T(1,'add-players',jsonb_build_object('id',sid,'aliases','[1,2]'::jsonb))->>'error'='invalid-alias','numeri accettati';
 assert jsonb_array_length(pg_temp.U(sid)->'rows')=2,'inserimento parziale';
 assert pg_temp.T(1,'add-players',jsonb_build_object('id',sid))->>'error'='invalid-players','elenco mancante';
 assert pg_temp.T(1,'add-players',jsonb_build_object('id',sid,'aliases','[]'::jsonb))->>'error'='invalid-players';
 assert pg_temp.T(1,'add-players',jsonb_build_object('id',sid,'aliases','"2E-09"'::jsonb))->>'error'='invalid-players';
 -- Classe piena: 60 al massimo, tutto o niente.
 r:=pg_temp.T(1,'add-players',jsonb_build_object('id',sid,'aliases',(select jsonb_agg('P-'||lpad(i::text,2,'0')) from generate_series(1,58) i)));
 assert (r->>'added')::int=58,'riempimento della classe';
 assert pg_temp.T(1,'add-players',jsonb_build_object('id',sid,'aliases','["Z-1"]'::jsonb))->>'error'='class-full';
 assert jsonb_array_length(pg_temp.U(sid)->'rows')=60;
 assert (pg_temp.T(1,'add-players',jsonb_build_object('id',sid,'aliases','["P-01"]'::jsonb))->>'added')='0','codice già presente a classe piena';
 n:=(select count(*) from classroom_private.modernita_players);
 r:=pg_temp.S('join',jsonb_build_object('code',A,'alias','Libero','secret',pg_temp.uuid4(1)));
 assert r->>'error'='class-full','studente libero a classe piena: '||r;
 assert (select count(*) from classroom_private.modernita_players)=n;
 perform pg_temp.T(1,'remove-player',jsonb_build_object('id',sid,'player',(select player_id::text from classroom_private.modernita_players where alias='P-58')));
 perform pg_temp.T(1,'remove-player',jsonb_build_object('id',sid,'player',(select player_id::text from classroom_private.modernita_players where alias='P-57')));
 assert jsonb_array_length(pg_temp.U(sid)->'rows')=58,'rimozione';

 -- Isolamento fra docenti e accessi non abilitati.
 assert pg_temp.T(2,'board',jsonb_build_object('id',sid))->>'error'='session-unavailable','altro docente vede la classe';
 for r in select pg_temp.T(2,op,jsonb_build_object('id',sid,'aliases','["X"]'::jsonb,'player',gen_random_uuid()::text)) from unnest(array['add-players','extend','close','delete','pause-enrollment','remove-player']) op loop
  assert r->>'error'='session-unavailable','altro docente modifica la classe: '||r;
 end loop;
 assert pg_temp.T(2,'list')->'sessions'='[]'::jsonb,'altro docente elenca le classi';
 assert jsonb_array_length(pg_temp.T(1,'list')->'sessions')=2;
 assert pg_temp.T(3,'list')->>'error'='unauthorized','utente non abilitato';
 assert pg_temp.T(0,'list')->>'error'='unauthorized','utente anonimo';
 assert public.modernita_teacher('guerra-totale',1,'list','{}')->>'error'='unauthorized','gioco sbagliato (docente)';
 assert public.modernita_teacher('modernita',0,'list','{}')->>'error'='unauthorized';
 assert pg_temp.T(1,'list',jsonb_build_object('x',repeat('y',5000)))->>'error'='unauthorized','richiesta troppo grande';
 assert pg_temp.T(1,'sconosciuta',jsonb_build_object('id',sid))->>'error'='invalid-operation';
 perform set_config('test.uid','11111111-1111-4111-8111-111111111111',false);
 assert public.modernita_student('modernita',1,'join',jsonb_build_object('code',A,'alias','2E-01','secret',t1))->>'error'='invalid-request','docente autenticato usa la funzione studente';
 perform set_config('test.uid','',false);
 assert public.modernita_student('guerra-totale',1,'join',jsonb_build_object('code',A,'alias','2E-01','secret',t1))->>'error'='invalid-request','gioco sbagliato (studente)';

 -- Proroga.
 update classroom_private.modernita_sessions set expires_at=now()+interval '1 day' where id=sid;
 assert pg_temp.T(1,'extend',jsonb_build_object('id',sid))->>'ok'='true';
 assert (select expires_at>now()+interval '29 days' from classroom_private.modernita_sessions where id=sid),'proroga non applicata';
end$$;

-- Studente: ingresso con la chiave del QR, iscrizioni sospese, codice errato, progresso.
do $$
declare
 A constant text:='0123456789ABCDEF'; sid uuid:=(select id from classroom_private.modernita_sessions where code='0123456789ABCDEF'); r jsonb;
 t1 text:=(select ticket::text from classroom_private.modernita_players where alias='2E-01'); t2 text:=(select ticket::text from classroom_private.modernita_players where alias='2E-02');
 jn jsonb; up jsonb;
begin
 perform pg_temp.T(1,'remove-player',jsonb_build_object('id',sid,'player',(select player_id::text from classroom_private.modernita_players where alias='P-01')));
 assert pg_temp.T(1,'pause-enrollment',jsonb_build_object('id',sid))->>'ok'='true';
 r:=pg_temp.S('join',jsonb_build_object('code',A,'alias','2E-01','secret',t1));
 assert r->>'ok'='true' and (r->>'seed')='7' and (r->>'revision')='0','studente con QR non entra con iscrizioni sospese: '||r;
 assert pg_temp.S('join',jsonb_build_object('code',A,'alias','2E-02','secret',t1))->>'error'='identity-conflict';
 assert pg_temp.S('join',jsonb_build_object('code',A,'alias','ZZ','secret',pg_temp.uuid4(9)))->>'error'='enrollment-paused','iscrizione libera con iscrizioni sospese';
 assert pg_temp.T(1,'resume-enrollment',jsonb_build_object('id',sid))->>'ok'='true';
 assert pg_temp.S('join',jsonb_build_object('code',A,'alias','ZZ','secret',pg_temp.uuid4(9)))->>'ok'='true','iscrizione libera riaperta';
 assert pg_temp.S('join',jsonb_build_object('code',A,'alias','ZZ','secret',pg_temp.uuid4(9)))->>'ok'='true','secondo ingresso con la stessa chiave';
 assert pg_temp.S('join',jsonb_build_object('code',A,'alias','2E-02','secret',pg_temp.uuid4(10)))->>'error'='alias-taken','codice già usato da un altro dispositivo';
 assert pg_temp.S('join',jsonb_build_object('code',A,'alias','  ','secret',pg_temp.uuid4(11)))->>'error'='invalid-alias';
 assert pg_temp.S('join',jsonb_build_object('code',A,'alias',repeat('a',25),'secret',pg_temp.uuid4(11)))->>'error'='invalid-alias';
 assert pg_temp.S('join',jsonb_build_object('code','FEDCBA9876543210','alias','x','secret',t1))->>'error'='session-unavailable','codice classe errato';
 for r in select pg_temp.S('join',x) from unnest(array[
  jsonb_build_object('code','abc','alias','x','secret',t1),jsonb_build_object('code',A,'alias','x','secret','non-un-uuid'),
  jsonb_build_object('code',A,'alias','x','secret','00000000-0000-1000-8000-000000000001'),jsonb_build_object('code',lower(A),'alias','x','secret',t1),'{}'::jsonb]) x loop
  assert r->>'error'='invalid-request','richiesta non valida accettata: '||r;
 end loop;
 assert pg_temp.S('update',jsonb_build_object('code',A,'secret',pg_temp.uuid4(77),'revision',1,'cycle',1,'status','playing'))->>'error'='not-joined','chiave sconosciuta';
 assert pg_temp.S('board',jsonb_build_object('code',A,'secret',t1))->>'error'='unauthorized','lo studente legge la classifica';
 assert pg_temp.S('altro',jsonb_build_object('code',A,'secret',t1))->>'error'='invalid-operation';

 -- Progresso.
 up:=jsonb_build_object('code',A,'secret',t1,'revision',1,'cycle',1,'consent',61,'tension',12,'status','playing');
 assert pg_temp.S('update',up)->>'ok'='true','progresso non accettato';
 assert pg_temp.S('update',up)->>'ok'='true','invio ripetuto non idempotente';
 assert (select cycle||'/'||consent||'/'||tension||'/'||status from classroom_private.modernita_players where alias='2E-01')='1/61/12/playing';
 assert pg_temp.S('update',up||'{"revision":1,"cycle":2}')->>'error'='stale-progress','revisione non crescente';
 assert pg_temp.S('update',up||'{"revision":2,"cycle":0}')->>'error'='stale-progress','turno che torna indietro';
 assert pg_temp.S('update',up||'{"revision":2,"cycle":2}')->>'ok'='true','senza indicatori aggiorna turno e mantiene gli ultimi';
 assert (select cycle||'/'||consent||'/'||tension from classroom_private.modernita_players where alias='2E-01')='2/61/12','senza indicatori restano gli ultimi';
 for r in select pg_temp.S('update',x) from unnest(array[
  up||'{"revision":3,"cycle":21}',up||'{"revision":3,"cycle":3,"consent":101}',up||'{"revision":3,"cycle":3,"tension":-1}',
  up||'{"revision":3,"cycle":3,"consent":"abc"}',up||'{"revision":3,"cycle":3,"consent":null}',up||'{"revision":3,"cycle":3,"status":"vinto"}',
  up||'{"revision":30001,"cycle":3}',up||'{"revision":3,"cycle":"x"}',up-'status',up||'{"revision":3,"cycle":3,"status":null}']) x loop
  assert r->>'error'='invalid-progress','progresso fuori limite accettato: '||r||' '||(select cycle||'/'||revision from classroom_private.modernita_players where alias='2E-01');
 end loop;
 assert (select cycle from classroom_private.modernita_players where alias='2E-01')=2,'un progresso non valido ha modificato i dati';
 -- Fine partita anche prima del turno 20 (crollo); dopo la fine nessun altro aggiornamento.
 assert pg_temp.S('update',up||'{"revision":3,"cycle":3,"status":"ended"}')->>'ok'='true';
 assert pg_temp.S('update',up||'{"revision":4,"cycle":4,"status":"playing"}')->>'error'='stale-progress','aggiornamento dopo la fine';
 assert pg_temp.S('update',jsonb_build_object('code',A,'secret',t2,'revision',20,'cycle',20,'consent',100,'tension',0,'status','ended'))->>'ok'='true','turno 20 e valori estremi';
 jn:=pg_temp.U(sid);
 assert (select (e->>'cycle')::int from jsonb_array_elements(jn->'rows') e where e->>'alias'='2E-02')=20,'progresso nell elenco del docente';
 assert (select e->>'status' from jsonb_array_elements(jn->'rows') e where e->>'alias'='2E-01')='ended';

 -- Chiusura, scadenza ed eliminazione.
 assert pg_temp.T(1,'delete',jsonb_build_object('id',sid))->>'error'='close-first';
 update classroom_private.modernita_sessions set expires_at=now()-interval '1 hour' where id=sid;
 assert pg_temp.S('join',jsonb_build_object('code',A,'alias','2E-01','secret',t1))->>'error'='session-expired';
 assert pg_temp.S('update',up||'{"revision":9,"cycle":9}')->>'error'='session-expired';
 assert pg_temp.T(1,'pause-enrollment',jsonb_build_object('id',sid))->>'error'='session-unavailable';
 assert pg_temp.T(1,'add-players',jsonb_build_object('id',sid,'aliases','["N-1"]'::jsonb))->>'error'='session-unavailable';
 assert pg_temp.T(1,'extend',jsonb_build_object('id',sid))->>'ok'='true','proroga di una classe scaduta ma non chiusa';
 assert pg_temp.S('join',jsonb_build_object('code',A,'alias','2E-01','secret',t1))->>'ok'='true';
 assert pg_temp.T(1,'close',jsonb_build_object('id',sid))->>'ok'='true';
 assert pg_temp.S('join',jsonb_build_object('code',A,'alias','2E-01','secret',t1))->>'error'='session-closed';
 assert pg_temp.T(1,'extend',jsonb_build_object('id',sid))->>'error'='session-unavailable','proroga di una classe chiusa';
 assert pg_temp.T(1,'delete',jsonb_build_object('id',sid))->>'ok'='true';
 assert (select count(*) from classroom_private.modernita_players)=0 and (select count(*) from classroom_private.modernita_sessions where id=sid)=0,'eliminazione a cascata';
end$$;

-- Limite di classi per docente e pulizia dei dati scaduti.
do $$
declare r jsonb; n int;
begin
 for i in 1..100 loop r:=pg_temp.T(2,'create',jsonb_build_object('label','c'||i,'code',upper(lpad(to_hex(i),16,'0')),'days',30,'seed',i));assert r->>'ok'='true','creazione '||i||' '||r;end loop;
 assert pg_temp.T(2,'create',jsonb_build_object('label','c101','code','0000000000000101','days',30,'seed',1))->>'error'='too-many-sessions';
 assert jsonb_array_length(pg_temp.T(2,'list')->'sessions')=100;
 update classroom_private.modernita_sessions set expires_at=now()-interval '40 days' where label in('c1','c2');
 update classroom_private.modernita_sessions set expires_at=now()+interval '5 days',closed_at=now()-interval '31 days' where label='c3';
 update classroom_private.modernita_sessions set expires_at=now()-interval '10 days' where label='c4';
 n:=classroom_private.modernita_purge();
 assert n=3,'pulizia: '||n;
 assert (select count(*) from classroom_private.modernita_sessions where label='c4')=1,'classe scaduta da poco cancellata';
 assert classroom_private.modernita_purge(interval '5 days')=1;
end$$;

-- Privilegi dei ruoli dell'API.
do $$
declare ok boolean;
begin
 -- L'anonimo usa solo la funzione studente.
 set local role anon;
 perform set_config('test.uid','',true);
 assert public.modernita_student('modernita',1,'join','{}')->>'error'='invalid-request','anonimo non raggiunge la funzione studente';
 begin perform public.modernita_teacher('modernita',1,'list','{}');raise exception 'anon ha chiamato modernita_teacher';exception when insufficient_privilege then null;end;
 begin perform classroom_private.modernita_teacher('modernita',1,'list','{}');raise exception 'anon ha chiamato la funzione privata';exception when insufficient_privilege then null;end;
 begin perform classroom_private.modernita_purge();raise exception 'anon ha chiamato la pulizia';exception when insufficient_privilege then null;end;
 begin perform count(*) from classroom_private.modernita_players;raise exception 'anon legge gli studenti';exception when insufficient_privilege then null;end;
 begin perform count(*) from classroom_private.modernita_sessions;raise exception 'anon legge le classi';exception when insufficient_privilege then null;end;
 begin perform count(*) from public.classroom_teachers;raise exception 'anon legge i docenti';exception when insufficient_privilege then null;end;
 reset role;
 -- Il docente autenticato non usa la funzione studente, non legge le tabelle, non pulisce.
 set local role authenticated;
 begin perform public.modernita_student('modernita',1,'join','{}');raise exception 'authenticated ha chiamato modernita_student';exception when insufficient_privilege then null;end;
 begin perform count(*) from classroom_private.modernita_players;raise exception 'authenticated legge gli studenti';exception when insufficient_privilege then null;end;
 begin perform count(*) from classroom_private.modernita_sessions;raise exception 'authenticated legge le classi';exception when insufficient_privilege then null;end;
 begin perform count(*) from public.classroom_teachers;raise exception 'authenticated legge i docenti';exception when insufficient_privilege then null;end;
 begin delete from public.classroom_teachers;raise exception 'authenticated modifica i docenti';exception when insufficient_privilege then null;end;
 begin perform classroom_private.modernita_purge();raise exception 'authenticated ha chiamato la pulizia';exception when insufficient_privilege then null;end;
 perform set_config('test.uid','11111111-1111-4111-8111-111111111111',true);
 assert (public.modernita_teacher('modernita',1,'list','{}')->>'ok')='true','il docente non usa la sua funzione';
 reset role;
end$$;
do $$begin raise notice 'TUTTO OK';end$$;
