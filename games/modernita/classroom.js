// Client delle classi di Modernita': ingresso dello studente e funzioni del docente verso le RPC `modernita_student` e `modernita_teacher`.
// Indirizzo e chiave stanno solo in config.js (vuoti nella consegna). Con configurazione vuota non parte alcuna richiesta di rete.
import {config} from './config.js';

const GAME='modernita';
export const MAX_CYCLE=20;
const LOCAL_HOST=/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// Una configurazione e' valida se ha indirizzo https (o http locale per le prove) e una chiave non vuota.
export function normalizeSettings(settings){
 const url=String(settings?.supabaseUrl??'').trim().replace(/\/+$/,''),key=String(settings?.supabaseKey??'').trim();
 if(!url||!key)return null;
 if(!/^https:\/\/[^\s/]+$/.test(url)&&!LOCAL_HOST.test(url))return null;
 return {url,key};
}

// Fabbrica del client: tutto cio' che tocca il browser (configurazione, fetch, indirizzo della pagina, memoria locale) e' iniettabile, cosi' i test Node
// provano il comportamento con `fetch` simulato e senza globali.
const pick=({consent,tension}={})=>({...(Number.isInteger(consent)?{consent}:{}),...(Number.isInteger(tension)?{tension}:{})});

export function createClassroom({settings=config,fetchImpl=globalThis.fetch,search=globalThis.location?.search??'',storage=globalThis.localStorage,newSecret=()=>globalThis.crypto.randomUUID()}={}){
 const conf=normalizeSettings(settings),configured=conf!==null;
 const params=new URLSearchParams(search);
 const code=params.get('classe'),ticket=params.get('chiave');
 async function request(path,data,token){
  if(!configured)throw Error('not-configured');
  const response=await fetchImpl(conf.url+path,{method:'POST',headers:{apikey:conf.key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(data)});
  const result=await response.json().catch(()=>({}));
  if(!response.ok||result.ok===false)throw Error(result.error||result.msg||result.error_description||result.message||('Errore '+response.status));
  return result;
 }
 const rpc=(role,op,data,token)=>request('/rest/v1/rpc/'+GAME+'_'+role,{p_game:GAME,p_version:1,p_op:op,p_data:data},token);
 const identityKey=GAME+':identity:'+code;
 const read=()=>{try{return JSON.parse(storage?.getItem(identityKey)||'null');}catch{return null;}};
 // Codice usato l'ultima volta su questo dispositivo (per precompilare l'ingresso dopo una ricarica).
 const savedAlias=()=>read()?.alias??'';
 // Con la chiave personale del QR (studente creato dal docente) l'identita' e' quella; altrimenti se ne crea una su questo dispositivo.
 async function join(alias){
  if(!configured)throw Error('not-configured');
  let identity=read();
  if(ticket&&identity?.secret!==ticket)identity={alias,secret:ticket};
  if(!identity)identity={alias,secret:newSecret()};
  try{storage?.setItem(identityKey,JSON.stringify(identity));}catch{/* memoria locale non disponibile */}
  const result=await rpc('student','join',{code,...identity});
  return {...identity,...result};
 }
 // Progressione: `index` e' il numero di turni giocati (0-20), `ended` vale a fine partita (anche per crollo prima del ventesimo turno).
 // `indicators` ({consent,tension}, interi 0-100) arrivano al docente per il confronto fra studenti; se mancano non si inviano.
 // `revision` e' separata dal turno e cresce sempre (anche dopo Ricomincia): vale base+index, dove base e' la revisione del server all'inizio della partita in corso. Se manca, coincide con il turno.
 const sync=(identity,index,ended=index>=MAX_CYCLE,indicators={},revision=index)=>rpc('student','update',{code,secret:identity.secret,revision,cycle:index,...pick(indicators),status:ended?'ended':'playing'});
 // Nuova partita in classe: il server azzera il turno e gli indicatori, conserva le partite precedenti per il docente e restituisce la nuova revisione (migrazione modernita-classroom-restart.sql).
 const restart=identity=>rpc('student','restart',{code,secret:identity.secret});
 return {configured,request,rpc,code,ticket,join,sync,restart,savedAlias,url:conf?.url??''};
}

// Cella del CSV: racchiusa tra virgolette; un testo che inizia come una formula (= + @ -) è neutralizzato.
export const csvCell=v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';

const client=createClassroom();
export const {configured,request,rpc,code,ticket,join,sync,restart,savedAlias}=client;
