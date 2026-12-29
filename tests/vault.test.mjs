import vm from 'node:vm';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {webcrypto} from 'node:crypto';
// Real WebCrypto, controlled DOM and durable storage adapter. No real accounting data.
const source=fs.readFileSync(new URL('../vault.js',import.meta.url),'utf8');
const clone=x=>structuredClone(x);
const dbMap=new Map(), local=new Map([['contaatlas-v1',JSON.stringify({companies:[{id:'test',meta:{nombre:'PRUEBA PRIVADA'},values:{}}]})]]);
let now=Date.now();
const sleep=()=>new Promise(r=>setTimeout(r,5));
async function until(fn){for(let n=0;n<1200;n++){if(fn())return;await sleep()}throw Error('Timed out')}
function create({available=true}={}){
 let elements=new Map(), events={}, interval, reload=0;
 const el=id=>{if(!elements.has(id))elements.set(id,{id,value:'',textContent:'',hidden:true,disabled:false,showModal(){},close(){}});return elements.get(id)};
 const db={transaction(){let t={objectStore(){return {get(n){let r={};setImmediate(()=>{r.result=clone(dbMap.get(n));r.onsuccess()});return r},put(v,n){setImmediate(()=>{dbMap.set(n,clone(v));t.oncomplete()})}}}};return t}};
 const indexedDB={open(){let r={};setImmediate(()=>{r.result=db;r.onsuccess()});return r}};
 const navigator={locks:{request:(n,o,fn)=>fn(available?{}:null)}};
 const document={getElementById:el,createElement:()=>({}),body:{append(){} }};
 const window={};const fakeDate={now:()=>now};
 const ctx={window,document,navigator,indexedDB,crypto:webcrypto,TextEncoder,TextDecoder,Uint8Array,btoa,atob,JSON,Date:fakeDate,isSecureContext:true,localStorage:{getItem:k=>local.get(k)??null,removeItem:k=>local.delete(k)},location:{reload:()=>reload++},addEventListener:(n,f)=>events[n]=f,setInterval:fn=>{interval=fn}};
 vm.runInNewContext(source,ctx);
 return {el,get vault(){return window.ContaVault},get reloaded(){return reload},tick:()=>interval(),submit:async(user,pass,confirm='')=>{el('vaultUser').value=user;el('vaultPassword').value=pass;el('vaultConfirm').value=confirm;await el('vaultForm').onsubmit({preventDefault(){}})}}
}
let a=create();await until(()=>!a.el('vaultForm').hidden);
await a.submit('propietario','corta','corta');assert.equal(a.el('workspace').hidden,true);assert.equal(dbMap.has('data'),false);
await a.submit('propietario','Prueba-segura-2026','Prueba-segura-2026');assert.equal(a.el('workspace').hidden,false);assert.equal(local.has('contaatlas-v1'),false);
assert.equal(a.vault.initial().companies[0].meta.nombre,'PRUEBA PRIVADA');
let raw=dbMap.get('data');assert(!JSON.stringify(raw).includes('PRUEBA PRIVADA'));assert.equal(raw.cipher,'AES-256-GCM');assert.equal(raw.iterations,600000);
let originalIV=raw.iv;let data=a.vault.initial();data.companies[0].meta.nombre='EDITADO';a.vault.save(data);await until(()=>a.el('saveStatus').textContent==='Cifrado y guardado');
assert.notEqual(dbMap.get('data').iv,originalIV);
const backup=await a.vault.backup();assert(!JSON.stringify(backup).includes('EDITADO'));assert.equal((await a.vault.decodeBackup(backup)).companies[0].meta.nombre,'EDITADO');let tampered={...backup,data:'A'+backup.data.slice(1)};if(tampered.data===backup.data)tampered.data='B'+backup.data.slice(1);await assert.rejects(()=>a.vault.decodeBackup(tampered,'Prueba-segura-2026'));
await a.vault.lock();assert.equal(a.reloaded,1);assert.equal(a.el('workspace').hidden,true);
let b=create();await until(()=>!b.el('vaultForm').hidden);
for(let i=0;i<5;i++)await b.submit('propietario','incorrecta');
assert.equal(b.el('workspace').hidden,true);assert.equal(b.el('vaultSubmit').disabled,true);await b.submit('propietario','Prueba-segura-2026');assert.equal(b.el('workspace').hidden,true);
now+=301000;b.tick();await b.submit('propietario','Prueba-segura-2026');assert.equal(b.el('workspace').hidden,false);assert.equal(b.vault.initial().companies[0].meta.nombre,'EDITADO');
now+=901000;b.tick();await until(()=>b.reloaded===1);assert.equal(b.el('workspace').hidden,true);
let c=create({available:false});await until(()=>c.el('vaultMessage').textContent.includes('otra pestaña'));assert.equal(c.el('workspace').hidden,true);
console.log('PASS: crypto, migration, setup, wrong credentials, five-attempt cooldown, encryption, persistence, backup authentication, manual and idle lock, tab exclusion');
