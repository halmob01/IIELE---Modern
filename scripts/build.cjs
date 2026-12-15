/* La città moderna: copia solo i file del gioco nella cartella indicata (predefinita dist), pronta per GitHub Pages.
 * Controlla che le pagine non richiamino file mancanti. Ripreso da Anno Mille (scripts/build-gioco.cjs). */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const target=path.resolve(root,process.argv[2]??'dist');
const files=['index.html','gioco.css','economia.js','campagna.js','mappa-asset.js','mappa.js','testi.js','ripasso.js','app.js','classe.js','classifica.js','docente.html','docente.js','qrcode.js','test-finale.js','test-finale-ui.js'].map(f=>['gioco/'+f,f]);
files.push(['docs/licenses/qrcode-generator.txt','docs/licenses/qrcode-generator.txt']);
fs.rmSync(target,{recursive:true,force:true});fs.mkdirSync(target,{recursive:true});
for(const [from,to] of files){fs.mkdirSync(path.dirname(path.join(target,to)),{recursive:true});fs.copyFileSync(path.join(root,from),path.join(target,to));}
fs.writeFileSync(path.join(target,'.nojekyll'),'');
for(const page of ['index.html','docente.html']){const html=fs.readFileSync(path.join(target,page),'utf8');
 for(const m of html.matchAll(/(?:src|href)="([^"]+)"/g)){const ref=m[1].replace(/\?v=\d+$/,'');if(ref.startsWith('https://fonts.googleapis.com/'))continue;if(!files.some(f=>f[1]===ref))throw Error('Unexpected reference in '+page+': '+m[1]);}}
console.log('La città moderna: '+files.length+' file in '+path.relative(root,target));
