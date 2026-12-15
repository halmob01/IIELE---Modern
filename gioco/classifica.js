/* Shared classroom transport. Only the public API key is bundled. */
(function(root){
'use strict';
const base='https://zzzstnkdclqormjqfexy.supabase.co';
const key='sb_publishable_7SVSu0Yog-gxhglQbGzWcQ__i1AKLZd';
async function request(path,{method='GET',body,token,headers={}}={}){
 const r=await fetch(base+path,{method,headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)}),signal:AbortSignal.timeout(12000)});
 if(!r.ok)throw Error('Richiesta non riuscita ('+r.status+').');
 if(r.status===204)return null;
 const raw=await r.text();return raw?JSON.parse(raw):null;
}
const rpc=(name,body)=>request('/rest/v1/rpc/'+name,{method:'POST',body});
const normalize=code=>String(code).trim().replace(/[-\s]/g,'').toUpperCase();
const validCode=code=>/^[A-F0-9]{16}$/.test(code);
const validAlias=alias=>typeof alias==='string'&&alias.trim().length>=1&&alias.trim().length<=24&&!/[\x00-\x1f\x7f]/.test(alias);
// Identità dello studente: SHA-256 di gioco, codice classe, pseudonimo e segreto (PIN scelto dallo studente o chiave personale
// data dal docente) -> uuid. Con gli stessi dati si ottiene sempre la stessa persona, su qualsiasi dispositivo; il docente
// può ricalcolarla per sapere chi ha già giocato.
async function playerId(game,code,alias,secret){
 const bytes=new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode([game,code,String(alias).trim().toLowerCase(),String(secret).toLowerCase()].join('|')))).slice(0,16);
 bytes[6]=(bytes[6]&0x0f)|0x40;bytes[8]=(bytes[8]&0x3f)|0x80;
 const h=Array.from(bytes,n=>n.toString(16).padStart(2,'0')).join('');
 return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20);
}
function make({game,max,storage}){
function load(){try{const p=JSON.parse(localStorage.getItem(storage));return p&&validCode(p.code)&&validAlias(p.alias)&&typeof p.player==='string'?p:null;}catch(_){return null;}}
function store(p){localStorage.setItem(storage,JSON.stringify(p));}
function forget(){localStorage.removeItem(storage);}
function randomCode(){return Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();}
async function hashCode(code){return '\\x'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(code))),n=>n.toString(16).padStart(2,'0')).join('');}
return {game,max,request,playerId:(code,alias,secret)=>playerId(game,code,alias,secret),normalize,validCode,validAlias,load,store,forget,randomCode,hashCode,
 check:code=>rpc('classroom_check',{p_code:code,p_game:game}),
 saveGame:(p,data)=>rpc('classroom_save_game',{p_code:p.code,p_game:game,p_player:p.player,p_data:data}),
 loadGame:p=>rpc('classroom_load_game',{p_code:p.code,p_game:game,p_player:p.player}),
 standing:p=>rpc('classroom_standing',{p_code:p.code,p_game:game,p_player:p.player}),
 submit:(p,score)=>rpc('classroom_submit',{p_code:p.code,p_game:game,p_player:p.player,p_alias:p.alias,p_score:score}),
 login:(email,password)=>request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}}),
 signup:(email,password)=>request('/auth/v1/signup',{method:'POST',body:{email,password}}),
 activate:(token,code)=>request('/rest/v1/rpc/classroom_activate_teacher',{method:'POST',token,body:{p_code:code}}),
 logout:token=>request('/auth/v1/logout',{method:'POST',token}),
 teacher:token=>request('/rest/v1/classroom_teachers?select=user_id',{token}),
 sessions:token=>request('/rest/v1/classroom_sessions?select=id,label,created_at,expires_at,closed_at&game_key=eq.'+game+'&order=created_at.desc',{token}),
 results:(token,id)=>request('/rest/v1/classroom_results?select=player_id,pseudonym,score,received_at&session_id=eq.'+encodeURIComponent(id)+'&order=score.desc,pseudonym.asc',{token}),
 create:async(token,label,code,hours)=>request('/rest/v1/classroom_sessions',{method:'POST',token,headers:{Prefer:'return=representation'},body:{game_key:game,label,join_code_hash:await hashCode(code),max_score:max,...(hours?{expires_at:new Date(Date.now()+hours*3600000).toISOString()}:{})}}),
 classes:token=>request('/rest/v1/classroom_classes?select=id,name,archived_at&order=name.asc',{token}),
 classLinks:token=>request('/rest/v1/classroom_class_sessions?select=session_id,class_id',{token}),
 createClass:(token,name)=>request('/rest/v1/classroom_classes',{method:'POST',token,headers:{Prefer:'return=representation'},body:{name}}),
 archiveClass:(token,id,archived)=>request('/rest/v1/classroom_classes?id=eq.'+encodeURIComponent(id),{method:'PATCH',token,headers:{Prefer:'return=minimal'},body:{archived_at:archived?new Date().toISOString():null}}),
 linkSession:(token,sessionId,classId)=>request('/rest/v1/classroom_class_sessions',{method:'POST',token,headers:{Prefer:'return=minimal'},body:{session_id:sessionId,class_id:classId}}),
 students:token=>request('/rest/v1/classroom_class_students?select=id,class_id,alias,ticket&order=alias.asc',{token}),
 addStudents:(token,classId,aliases)=>request('/rest/v1/classroom_class_students',{method:'POST',token,headers:{Prefer:'return=minimal'},body:aliases.map(alias=>({class_id:classId,alias}))}),
 removeStudent:(token,id)=>request('/rest/v1/classroom_class_students?id=eq.'+encodeURIComponent(id),{method:'DELETE',token,headers:{Prefer:'return=minimal'}}),
 sessionCodes:token=>request('/rest/v1/classroom_session_codes?select=session_id,code',{token}),
 saveSessionCode:(token,sessionId,code)=>request('/rest/v1/classroom_session_codes',{method:'POST',token,headers:{Prefer:'return=minimal'},body:{session_id:sessionId,code}}),
 close:(token,id)=>request('/rest/v1/classroom_sessions?id=eq.'+encodeURIComponent(id),{method:'PATCH',token,headers:{Prefer:'return=minimal'},body:{closed_at:new Date().toISOString()}})
};
}
// Ogni gioco ha la sua chiave: sessioni e risultati restano separati (feudo-ii = quiz storico, anno-mille = nuovo gioco).
const api={...make({game:'feudo-ii',max:8,storage:'feudo-classroom-v1'}),make};
if(typeof module==='object')module.exports=api;else root.FeudoClassroom=api;
})(globalThis);
