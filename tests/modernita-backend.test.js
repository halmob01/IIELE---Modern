import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
import {JOIN_ERRORS} from '../games/modernita/model.js';
const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const FILES=['supabase/modernita-classroom.sql','supabase/modernita-classroom-roster.sql','supabase/modernita-classroom-restart.sql','supabase/modernita-owner-activation.sql'];
const sql=Object.fromEntries(FILES.map(f=>[f,read(f)]));
const all=Object.values(sql).join('\n');
const code=text=>text.split('\n').filter(l=>!l.trim().startsWith('--')).join('\n');

test('supabase folder has only the four Modernità migrations, none mentions another game',()=>{
 assert.deepEqual(readdirSync(new URL('../supabase/',import.meta.url)).sort(),FILES.map(f=>f.split('/')[1]).sort());
 assert.doesNotMatch(all,/guerra/i);
});
test('every table, function and schema object created is prefixed modernita_ (or is the shared teachers table)',()=>{
 const created=[...code(all).matchAll(/create (?:or replace )?(?:table|function)(?: if not exists)? ([a-z_.]+)/g)].map(m=>m[1]);
 assert.ok(created.length>=8);
 for(const name of created)assert.ok(/(^|\.)modernita_/.test(name)||name==='public.classroom_teachers','nome fuori prefisso: '+name);
 // Il solo `create table` dentro un do-block e' quello dei docenti, protetto da to_regclass.
 assert.match(all,/to_regclass\('public\.classroom_teachers'\) is null/);
});
test('functions are bound to the modernita game, not to a generic parameter',()=>{
 for(const f of ['supabase/modernita-classroom.sql','supabase/modernita-classroom-roster.sql','supabase/modernita-classroom-restart.sql'])assert.match(sql[f],/p_game is distinct from 'modernita'/,f);
 assert.equal([...all.matchAll(/p_game is distinct from 'modernita'/g)].length,4,'studente, docente, docente con roster, studente con restart');
 assert.match(all,/cycle integer not null default 0 check\(cycle between 0 and 20\)/);
 assert.match(all,/revision between 0 and 30000/);
});
test('no personal address or secret in the migrations; the owner activation is commented out',()=>{
 assert.doesNotMatch(all,/[A-Za-z0-9._%+-]+@(?!example\.invalid)[A-Za-z0-9.-]+\.[a-z]{2,}/,'indirizzo email');
 assert.match(sql['supabase/modernita-owner-activation.sql'],/<EMAIL-DEL-TITOLARE>/);
 const live=code(sql['supabase/modernita-owner-activation.sql']);
 assert.doesNotMatch(live,/insert|update|delete|create|grant/i,'solo istruzioni commentate');
});
test('privileges: tables closed to API roles, the student function only to anon, the teacher function only to authenticated',()=>{
 assert.match(all,/revoke all on classroom_private\.modernita_sessions,classroom_private\.modernita_players from public,anon,authenticated/);
 assert.match(all,/grant execute on function public\.modernita_student\(text,integer,text,jsonb\) to anon;/);
 assert.match(all,/grant execute on function public\.modernita_teacher\(text,integer,text,jsonb\) to authenticated;/);
 assert.doesNotMatch(all,/grant execute on function [^;]*modernita_teacher[^;]* to anon/);
 assert.match(all,/revoke all on function classroom_private\.modernita_purge\(interval\) from public,anon,authenticated/);
 assert.equal([...all.matchAll(/security definer set search_path=''/g)].length,5,'ogni funzione privilegiata ha search_path vuoto');
 assert.doesNotMatch(all,/security definer(?! set search_path='')/);
});
test('the client and the migrations agree on operations and error codes',()=>{
 const teacher=read('games/modernita/teacher.js'),roster=sql['supabase/modernita-classroom-roster.sql'];
 for(const op of new Set([...teacher.matchAll(/rpc\('teacher',(?:f\.open\?)?'([a-z-]+)'/g)].map(m=>m[1])))assert.ok(roster.includes("p_op='"+op+"'"),'operazione docente senza SQL: '+op);
 for(const op of ['pause-enrollment','resume-enrollment'])assert.ok(roster.includes(op));
 const classroom=read('games/modernita/classroom.js');
 for(const op of ['join','update'])assert.ok(classroom.includes("'"+op+"'")&&sql['supabase/modernita-classroom.sql'].includes("p_op='"+op+"'"),op);
 assert.ok(classroom.includes("'restart'")&&sql['supabase/modernita-classroom-restart.sql'].includes("p_op='restart'"),'restart');
 // Ogni errore che la funzione studente puo' restituire ha un testo (o e' un errore di protocollo).
 const student=sql['supabase/modernita-classroom.sql'].split('create function classroom_private.modernita_teacher')[0]+sql['supabase/modernita-classroom-restart.sql'];
 const errors=new Set([...student.matchAll(/"error":"([a-z-]+)"/g)].map(m=>m[1]));
 const protocol=new Set(['not-joined','unauthorized','invalid-operation','invalid-progress','stale-progress']);
 for(const e of errors)assert.ok(JOIN_ERRORS.includes(e)||protocol.has(e),'errore senza testo: '+e);
 // Ogni errore del docente ha un testo italiano nell'area docenti.
 const tErrors=new Set([...roster.matchAll(/"error":"([a-z-]+)"/g)].map(m=>m[1]));
 for(const e of tErrors)assert.ok(teacher.includes("'"+e+"':"),'errore del docente senza messaggio: '+e);
});
test('the SQL test script skips with a warning when PostgreSQL 16 is missing',()=>{
 const sh=read('scripts/test-sql-modernita.sh');
 assert.match(sh,/test SQL saltato/);assert.match(sh,/exit 0/);assert.match(sh,/tests\/sql\/\$f\.sql/);
});
test('the three migrations can be reapplied in any order: base functions are created only when missing, the roster does not downgrade modernita_rows',()=>{
 const base=sql['supabase/modernita-classroom.sql'],roster=sql['supabase/modernita-classroom-roster.sql'],restart=sql['supabase/modernita-classroom-restart.sql'];
 for(const fn of ['modernita_rows(uuid)','modernita_student(text,integer,text,jsonb)','modernita_teacher(text,integer,text,jsonb)'])assert.ok(base.includes("to_regprocedure('classroom_private."+fn+"') is null"),'creazione protetta: '+fn);
 assert.doesNotMatch(code(base),/create or replace function classroom_private\.modernita_(rows|student|teacher)/,'la base non sostituisce le versioni complete');
 assert.match(roster,/column_name='restarts'/);
 assert.match(restart,/add column if not exists ticket uuid unique/,'il restart non dipende dall ordine del roster');
 for(const c of ['restarts','best_cycle','finished'])assert.match(restart,new RegExp('add column if not exists '+c+' integer not null default 0'));
});
