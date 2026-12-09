-- Prova locale della migrazione restart (Ricomincia in classe) su PostgreSQL 16 con stub minimi di Supabase (auth.uid, ruoli, auth.users).
-- Non tocca nessun database reale. Scenari: progressi esistenti intatti dopo la migrazione, restart (turno a 0, revisione crescente, indicatori azzerati,
-- partite precedenti conservate), salvataggi vecchi rifiutati, estraneo, classe chiusa o scaduta, limiti, privilegi, e riapplicazione dei tre file in ordini diversi
-- senza perdere funzioni (roster: add-players, extend, ticket; restart: operazione restart e colonne di riepilogo).
\set ON_ERROR_STOP on
do $$begin create role anon nologin;exception when duplicate_object then null;end$$;
do $$begin create role authenticated nologin;exception when duplicate_object then null;end$$;
create schema auth;
grant usage on schema auth to anon,authenticated;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
grant execute on function auth.uid() to anon,authenticated;
insert into auth.users(id,email,email_confirmed_at) values('11111111-1111-4111-8111-111111111111','a@example.invalid',now());
\i supabase/modernita-classroom.sql
\i supabase/modernita-classroom-roster.sql
insert into public.classroom_teachers(user_id) values('11111111-1111-4111-8111-111111111111');

create function pg_temp.T(op text,d jsonb default '{}') returns jsonb language plpgsql as $$
begin perform set_config('test.uid','11111111-1111-4111-8111-111111111111',false);return public.modernita_teacher('modernita',1,op,d);end$$;
create function pg_temp.S(op text,d jsonb) returns jsonb language plpgsql as $$
begin perform set_config('test.uid','',false);return public.modernita_student('modernita',1,op,d);end$$;
create function pg_temp.uuid4(n int) returns text language sql as $$select '00000000-0000-4000-8000-'||lpad(n::text,12,'0')$$;
create function pg_temp.row(sess uuid,a text) returns jsonb language sql as $$select r from jsonb_array_elements(pg_temp.T('board',jsonb_build_object('id',sess))->'rows') r where r->>'alias'=a$$;

-- Prima della migrazione: due studenti con progresso (con indicatori), uno finito.
create temp table ctx(sess uuid);
insert into ctx select (pg_temp.T('create','{"label":"3B","code":"0123456789ABCDEF","days":30,"seed":7}')->>'id')::uuid;
do $$declare r jsonb;sess uuid:=(select sess from ctx);begin
 r:=pg_temp.T('add-players',jsonb_build_object('id',sess,'aliases','["3B-01","3B-02","3B-03"]'::jsonb));
 assert (r->>'added')='3';
 -- le chiavi personali sono uuid 1, 2, 3 come nel test roster: qui le fissiamo con le chiavi generate leggendole dal tabellone
 create temp table keys as select r2->>'alias' a,r2->>'ticket' k from jsonb_array_elements(pg_temp.T('board',jsonb_build_object('id',sess))->'rows') r2;grant select on keys to anon;
end$$;
create function pg_temp.K(a text) returns text language sql as $$select k from keys where keys.a=$1$$;
do $$declare sess uuid:=(select sess from ctx);begin
 assert (pg_temp.S('update',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01'),'revision',20,'cycle',20,'consent',40,'tension',70,'status','ended'))->>'ok')='true';
 assert (pg_temp.S('update',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-02'),'revision',5,'cycle',5,'consent',61,'tension',12,'status','playing'))->>'ok')='true';
 assert (pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01')))->>'error')='invalid-operation','restart disponibile prima della migrazione';
end$$;

\i supabase/modernita-classroom-restart.sql
\i supabase/modernita-classroom-restart.sql

do $$declare sess uuid:=(select sess from ctx);a jsonb;b jsonb;c jsonb;r jsonb;begin
 a:=pg_temp.row(sess,'3B-01');b:=pg_temp.row(sess,'3B-02');c:=pg_temp.row(sess,'3B-03');
 -- Progressi esistenti intatti dalla migrazione; le colonne nuove hanno valori coerenti.
 assert a->>'cycle'='20' and a->>'status'='ended' and a->>'consent'='40' and a->>'tension'='70' and a->>'restarts'='0' and a->>'bestCycle'='20' and a->>'finished'='1','studente finito alterato dalla migrazione';
 assert b->>'cycle'='5' and b->>'consent'='61' and b->>'restarts'='0' and b->>'bestCycle'='5' and b->>'finished'='0','studente in gioco alterato dalla migrazione';
 assert c->>'cycle'='0' and c->>'bestCycle'='0' and c->>'finished'='0' and c->>'status'='joined','studente appena iscritto alterato';
 assert a->>'ticket'=pg_temp.K('3B-01'),'la chiave del roster non e piu nell elenco';
 -- Studente A: partita finita; un salvataggio vecchio e rifiutato; restart; salvataggi vecchi rifiutati; nuovo progresso.
 assert (pg_temp.S('update',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01'),'revision',21,'cycle',1,'status','playing'))->>'error')='stale-progress','partita finita modificata senza restart';
 r:=pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01')));
 assert r->>'ok'='true' and r->>'revision'='21' and r->>'restarts'='1','restart: '||r::text;
 assert (pg_temp.S('update',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01'),'revision',20,'cycle',20,'status','ended'))->>'error')='stale-progress','salvataggio vecchio accettato dopo restart';
 assert (pg_temp.S('update',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01'),'revision',21,'cycle',1,'status','playing'))->>'error')='stale-progress','la revisione del restart non e crescente';
 assert (pg_temp.S('update',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01'),'revision',23,'cycle',2,'consent',55,'tension',30,'status','playing'))->>'ok')='true','progresso dopo restart rifiutato';
 r:=pg_temp.S('join',jsonb_build_object('code','0123456789ABCDEF','alias','3B-01','secret',pg_temp.K('3B-01')));
 assert r->>'revision'='23','risincronizzazione: revisione';
 a:=pg_temp.row(sess,'3B-01');
 assert a->>'cycle'='2' and a->>'status'='playing' and a->>'restarts'='1' and a->>'bestCycle'='20' and a->>'finished'='1' and a->>'consent'='55' and a->>'tension'='30','stato dopo restart: '||a::text;
 -- Studente B: restart a meta partita; indicatori azzerati, turno massimo conservato, nessuna partita finita; secondo restart.
 r:=pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-02')));
 assert r->>'revision'='6' and r->>'restarts'='1';
 b:=pg_temp.row(sess,'3B-02');
 assert b->>'cycle'='0' and b->>'consent' is null and b->>'tension' is null and b->>'status'='playing' and b->>'bestCycle'='5' and b->>'finished'='0','stato B dopo restart: '||b::text;
 assert (pg_temp.S('update',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-02'),'revision',7,'cycle',3,'status','playing'))->>'ok')='true';
 assert (pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-02')))->>'revision')='8';
 b:=pg_temp.row(sess,'3B-02');
 assert b->>'restarts'='2' and b->>'bestCycle'='5' and b->>'cycle'='0','turno massimo non conservato: '||b::text;
 -- Un secondo studente con un turno massimo piu alto nella partita attuale.
 assert (pg_temp.S('update',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-02'),'revision',9,'cycle',8,'status','playing'))->>'ok')='true';
 assert pg_temp.row(sess,'3B-02')->>'bestCycle'='8','il turno massimo include la partita in corso';
 -- Estraneo, richiesta malformata, operazione ignota, dati troppo grandi, game errato.
 assert (pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret','99999999-9999-4999-8999-999999999999'))->>'error')='not-joined';
 assert (pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret','non-un-uuid'))->>'error')='invalid-request';
 assert (pg_temp.S('restart',jsonb_build_object('code','FFFFFFFFFFFFFFFF','secret',pg_temp.K('3B-01')))->>'error')='session-unavailable';
 assert (pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01'),'pad',repeat('x',3000)))->>'error')='invalid-request';
 assert (public.modernita_student('guerra-totale',1,'restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01')))->>'error')='invalid-request','gioco diverso accettato';
 assert (pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-03')))->>'ok')='true','restart di chi non ha ancora giocato';
 -- Limiti: revisione al massimo 30000.
 update classroom_private.modernita_players set revision=30000 where alias='3B-03';
 assert (pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-03')))->>'error')='invalid-progress','limite della revisione';
 update classroom_private.modernita_players set revision=3,restarts=10000 where alias='3B-03';
 assert (pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-03')))->>'error')='invalid-progress','limite delle ripartenze';
 -- Un restart non tocca gli altri studenti della classe.
 assert pg_temp.row(sess,'3B-01')->>'restarts'='1','restart di un altro studente ha toccato 3B-01';
end$$;

-- Riapplicazione in ordini diversi: nessuna funzione va persa e lo stato resta lo stesso.
create function pg_temp.check_functions() returns void language plpgsql as $$
declare sess uuid:=(select sess from ctx);r jsonb;
begin
 assert pg_get_functiondef('classroom_private.modernita_student(text,integer,text,jsonb)'::regprocedure) like '%''restart''%','la funzione studente ha perso restart';
 assert pg_get_functiondef('classroom_private.modernita_student(text,integer,text,jsonb)'::regprocedure) like '%alias-taken%','la funzione studente ha perso alias-taken';
 assert pg_get_functiondef('classroom_private.modernita_student(text,integer,text,jsonb)'::regprocedure) like '%tension%','la funzione studente ha perso gli indicatori';
 assert pg_get_functiondef('classroom_private.modernita_teacher(text,integer,text,jsonb)'::regprocedure) like '%add-players%' and pg_get_functiondef('classroom_private.modernita_teacher(text,integer,text,jsonb)'::regprocedure) like '%extend%','la funzione docente ha perso add-players o extend';
 assert pg_get_functiondef('classroom_private.modernita_rows(uuid)'::regprocedure) like '%bestCycle%' and pg_get_functiondef('classroom_private.modernita_rows(uuid)'::regprocedure) like '%ticket%','modernita_rows ha perso ticket o le partite precedenti';
 r:=pg_temp.row(sess,'3B-01');
 assert r->>'ticket'=pg_temp.K('3B-01') and r->>'restarts'='1' and r->>'bestCycle'='20' and r->>'finished'='1' and r->>'cycle'='2','elenco del docente cambiato: '||r::text;
 assert (pg_temp.T('extend',jsonb_build_object('id',sess))->>'ok')='true','extend perso';
end$$;
select pg_temp.check_functions();
\i supabase/modernita-classroom.sql
select pg_temp.check_functions();
\i supabase/modernita-classroom-roster.sql
select pg_temp.check_functions();
\i supabase/modernita-classroom-restart.sql
\i supabase/modernita-classroom-roster.sql
\i supabase/modernita-classroom.sql
select pg_temp.check_functions();
\i supabase/modernita-classroom.sql
\i supabase/modernita-classroom-restart.sql
\i supabase/modernita-classroom-roster.sql
select pg_temp.check_functions();

-- Dopo la riapplicazione i privilegi restano quelli giusti e il restart funziona ancora.
do $$declare sess uuid:=(select sess from ctx);r jsonb;begin
 set local role anon;
 perform set_config('test.uid','',true);
 r:=public.modernita_student('modernita',1,'restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01')));
 assert r->>'ok'='true' and r->>'restarts'='2','restart non piu possibile: '||r::text;
 begin perform classroom_private.modernita_teacher('modernita',1,'list','{}');raise exception 'anon ha chiamato la funzione docente privata';exception when insufficient_privilege then null;end;
 begin perform count(*) from classroom_private.modernita_players;raise exception 'anon legge gli studenti';exception when insufficient_privilege then null;end;
 reset role;
 set local role authenticated;
 begin perform public.modernita_student('modernita',1,'restart','{}');raise exception 'authenticated ha chiamato modernita_student';exception when insufficient_privilege then null;end;
 reset role;
end$$;

-- Classe chiusa o scaduta: il restart e rifiutato con errori distinti e nessuna modifica.
do $$declare sess uuid:=(select sess from ctx);before jsonb;begin
 before:=pg_temp.row(sess,'3B-01');
 update classroom_private.modernita_sessions set expires_at=now()-interval '1 day' where id=sess;
 assert (pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01')))->>'error')='session-expired';
 update classroom_private.modernita_sessions set expires_at=now()+interval '1 day' where id=sess;
 assert (pg_temp.T('close',jsonb_build_object('id',sess))->>'ok')='true';
 assert (pg_temp.S('restart',jsonb_build_object('code','0123456789ABCDEF','secret',pg_temp.K('3B-01')))->>'error')='session-closed';
 assert pg_temp.row(sess,'3B-01')=before,'restart su classe chiusa ha modificato i dati';
end$$;
do $$begin raise notice 'TUTTO OK';end$$;
