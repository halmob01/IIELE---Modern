import test from 'node:test';import assert from 'node:assert/strict';
import {readdirSync,readFileSync,statSync} from 'node:fs';import {join,relative} from 'node:path';import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('..',import.meta.url));
// Identificativo e prefisso di chiave del progetto Supabase di Guerra totale, composti da frammenti: questo file non li contiene per intero.
const FORBIDDEN=['zzzstnkd'+'clqormjqfexy','sb_publish'+'able_','sb_sec'+'ret_'];
// Forme tipiche di segreti: chiavi privata PEM, JWT (anche la chiave "service_role" di Supabase), token GitHub, chiavi di servizi, URL del database con password.
const PATTERNS=[
 ['chiave privata',/-----BEGIN [A-Z ]*PRIVATE KEY-----/],
 ['JWT',/eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
 ['token GitHub',/\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/],
 ['token Supabase',/\bsbp_[0-9a-f]{40}\b/],
 ['chiave AWS',/\bAKIA[0-9A-Z]{16}\b/],
 ['chiave API',/\bsk-[A-Za-z0-9]{32,}\b/],
 ['URL con password',/\b(postgres(ql)?|mysql|mongodb(\+srv)?):\/\/[^\s:@/]+:[^\s@/]+@/],
 ['progetto Supabase con indirizzo reale',/https:\/\/[a-z0-9]{20}\.supabase\.(co|in)/]
];
const SKIP=new Set(['.git','node_modules']);
function* walk(dir){for(const name of readdirSync(dir)){if(SKIP.has(name))continue;const p=join(dir,name),st=statSync(p);if(st.isDirectory())yield* walk(p);else if(st.isFile())yield p;}}

test('no file in the repository (except .git) contains the Guerra totale project id, its key prefix or other secrets',()=>{
 let files=0;const hits=[];
 for(const p of walk(root)){
  files++;
  const text=readFileSync(p,'latin1'); // latin1: copre anche i file binari senza errori di decodifica
  for(const bad of FORBIDDEN)if(text.includes(bad))hits.push(relative(root,p)+': contiene '+bad.slice(0,4)+'…');
  for(const [name,re] of PATTERNS)if(re.test(text))hits.push(relative(root,p)+': '+name);
 }
 assert.ok(files>100,'la scansione ha visitato il repository ('+files+' file)');
 assert.deepEqual(hits,[]);
});
test('config.js ships with empty values',()=>{
 const text=readFileSync(join(root,'games/modernita/config.js'),'utf8');
 assert.match(text,/supabaseUrl:''/);assert.match(text,/supabaseKey:''/);
});
test('the browser code does not hard-code any Supabase address',()=>{
 for(const f of ['classroom.js','teacher.js','app.js']){
  let text;try{text=readFileSync(join(root,'games/modernita',f),'utf8');}catch{continue;}
  assert.doesNotMatch(text,/supabase\.co/,f);
 }
});
