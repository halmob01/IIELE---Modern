/* La città moderna — gioco in classe (copiato da Anno Mille, gioco/classe.js). Riusa il trasporto Supabase del quiz (classifica.js) con una chiave di gioco
 * distinta ('anno-mille'): sessioni e risultati non si mescolano con quelli del quiz. Il docente crea la sessione e
 * mostra il QR (docente.html); lo studente entra con codice + pseudonimo e a fine partita invia un solo punteggio.
 * Tutta la classe gioca con lo stesso seme (ricavato dal codice): stesso tempo, stesse razzie, stessi eventi. */
(function(root){
'use strict';
const T=root.FeudoClassroom;
const C=T?T.make({game:'modernita',max:100,storage:'moderna:classe:v1'}):null;
const SENT='moderna:classe:v1:inviato';
let pending=null,pendingKey=null;
// Il codice arriva dal QR come #classe=CODICE (o, per uno studente creato dal docente, anche &codice=PSEUDONIMO&chiave=CHIAVE); si toglie subito dall'indirizzo.
try{
 const hash=new URLSearchParams(location.hash.slice(1));
 if(C&&hash.has('classe')){const code=C.normalize(hash.get('classe'));if(C.validCode(code)){pending=code;const alias=hash.get('codice'),key=hash.get('chiave');if(alias&&C.validAlias(alias)&&/^[0-9a-fA-F-]{36}$/.test(key||''))pendingKey={alias:alias.trim(),key:key.toLowerCase()};}history.replaceState(null,'',location.pathname+location.search);}
}catch{}
const seedOf=code=>(parseInt(code.slice(0,8),16)%2147483000)+1;
function player(){return C?C.load():null;}
function sent(){try{const v=JSON.parse(localStorage.getItem(SENT));const p=player();return p&&v&&v.code===p.code&&v.player===p.player?v:null;}catch{return null;}}
const validPin=pin=>/^[0-9]{4,6}$/.test(String(pin));
// Login = pseudonimo + PIN. L'identità dello studente è derivata da classe, pseudonimo e PIN: sullo stesso o su un altro
// dispositivo, con gli stessi dati si rientra come la stessa persona (stesso risultato, stessa posizione). Il PIN non viene salvato.
// Ritorna 'ok' (nuovo accesso), 'back' (stessa persona già su questo dispositivo: la partita resta) o il motivo del rifiuto.
async function join(code,alias,pin){
 if(!C)throw Error('offline');
 code=C.normalize(code);alias=String(alias).trim();pin=String(pin).trim();
 if(!C.validCode(code))return 'code';
 if(!C.validAlias(alias))return 'alias';
 if(!validPin(pin))return 'pin';
 if(!await C.check(code))return 'closed';
 const player=await C.playerId(code,alias,pin),old=C.load();
 C.store({code,alias,player});pending=null;
 return old&&old.code===code&&old.player===player?'back':'ok';
}
// Studente creato dal docente: pseudonimo e chiave personale arrivano dal QR, non c'è nulla da scrivere.
async function joinWithKey(code,alias,key){
 if(!C)throw Error('offline');
 code=C.normalize(code);alias=String(alias).trim();
 if(!C.validCode(code))return 'code';
 if(!C.validAlias(alias))return 'alias';
 if(!await C.check(code))return 'closed';
 const player=await C.playerId(code,alias,key),old=C.load();
 C.store({code,alias,player});pending=null;pendingKey=null;
 return old&&old.code===code&&old.player===player?'back':'ok';
}
function leave(){if(C)C.forget();try{localStorage.removeItem(SENT);}catch{}}
// Il server tiene il primo risultato di ogni studente; un secondo invio uguale risponde comunque true.
async function submit(score,alias){
 const p=player();if(!p)return 'none';
 if(alias!==undefined&&alias.trim()!==p.alias){if(!C.validAlias(alias))return 'alias';p.alias=alias.trim();C.store(p);}
 const ok=await C.submit(p,score);
 if(ok){try{localStorage.setItem(SENT,JSON.stringify({code:p.code,player:p.player,score}));}catch{}return 'ok';}
 return 'refused';
}
// Posizione e podio: richiede la funzione classroom_standing nel database. Se non c'è (o manca la rete) restituisce null e il gioco non mostra nulla.
async function standing(){const p=player();if(!p)return null;try{const r=await C.standing(p);return r&&typeof r==='object'&&Array.isArray(r.podium)?r:null;}catch{return null;}}
// Salvataggio in classe: solo seme e sequenza degli ordini (bastano a ricostruire la partita). Senza rete o senza la funzione nel
// database restituisce false/null e la partita resta salvata sul dispositivo.
async function cloudSave(data){const p=player();if(!p)return null;try{return Boolean(await C.saveGame(p,data));}catch{return false;}}
async function cloudLoad(){const p=player();if(!p)return null;try{const r=await C.loadGame(p);return r&&Array.isArray(r.commands)&&Number.isSafeInteger(r.seed)?r:null;}catch{return null;}}
// Test finale: risposte dello studente (solo le sue) e commenti del docente. Senza rete o senza la funzione nel database
// restituisce null/false e le risposte restano sul dispositivo.
const testRpc=(op,data)=>{const p=player();if(!p)return Promise.resolve(null);return C.request('/rest/v1/rpc/modernita_test',{method:'POST',body:{p_op:op,p_code:p.code,p_player:p.player,p_data:data}});};
async function testLoad(){try{const r=await testRpc('load',{});return r&&r.ok?r:null;}catch{return null;}}
async function testAnswer(item,a){const p=player();if(!p)return false;try{const r=await testRpc('answer',{alias:p.alias,item,answer:a.answer,correct:a.correct??null,attempts:a.attempts??0,solutionSeen:Boolean(a.solutionSeen)});return Boolean(r&&r.ok);}catch{return false;}}
const format=code=>code.match(/.{4}/g).join('-');
root.ModernaClasse={available:Boolean(C),pending:()=>pending,pendingKey:()=>pendingKey,player,sent,join,joinWithKey,validPin,leave,submit,standing,cloudSave,cloudLoad,testLoad,testAnswer,seedOf,format,max:100};
})(globalThis);
