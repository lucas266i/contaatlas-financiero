/* Local encrypted single-owner vault; external access is controlled by Vercel. */
(() => {
'use strict';
const V=1, ITER=600000, IDLE=15*60*1000, LEGACY='contaatlas-v1';
const q=id=>document.getElementById(id), enc=new TextEncoder(), dec=new TextDecoder();
const b64=a=>{let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)};
const un64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const random=n=>crypto.getRandomValues(new Uint8Array(n));
let db, envelope, key, snapshot, pending, saving=null, dirty=false, failure=null, lastActivity=Date.now(), opened=false, locking=false, busy=false, cooldown={count:0,until:0}, interval;
const failText='No se pudo guardar el expediente cifrado. No cierres la página; intenta de nuevo o descarga una copia cifrada.';
function valid(e){return e&&e.version===V&&e.kdf==='PBKDF2-SHA256'&&e.iterations===ITER&&e.cipher==='AES-256-GCM'&&typeof e.user==='string'&&e.user.length>0&&e.user.length<=80&&typeof e.salt==='string'&&typeof e.iv==='string'&&typeof e.data==='string'&&un64(e.salt).length===16&&un64(e.iv).length===12&&e.data.length>20}
const aad=e=>enc.encode(JSON.stringify([e.version,e.kdf,e.iterations,e.cipher,e.user,e.salt]));
async function derive(password,salt){let base=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',iterations:ITER,salt:un64(salt)},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(data,meta,k){let iv=random(12);let ciphertext=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(meta)},k,enc.encode(data));return {...meta,iv:b64(iv),data:b64(new Uint8Array(ciphertext))}}
async function unseal(e,k){if(!valid(e))throw Error('Formato de bóveda no válido');return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:un64(e.iv),additionalData:aad(e)},k,un64(e.data))))}
const openDB=()=>new Promise((resolve,reject)=>{let r=indexedDB.open('contaatlas-private-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('vault');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
const read=name=>new Promise((resolve,reject)=>{let r=db.transaction('vault').objectStore('vault').get(name);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
const write=(name,value)=>new Promise((resolve,reject)=>{let t=db.transaction('vault','readwrite');t.oncomplete=resolve;t.onabort=t.onerror=()=>reject(t.error||Error('No se pudo escribir'));t.objectStore('vault').put(value,name)});
function status(msg){q('saveStatus').textContent=msg}
function message(msg){q('vaultMessage').textContent=msg}
function flush(){if(saving)return saving;if(pending===undefined)return Promise.resolve(!failure);saving=(async()=>{while(pending!==undefined){let data=pending;pending=undefined;try{let next=await seal(data,envelope,key);await write('data',next);envelope=next;failure=null}catch(e){if(pending===undefined)pending=data;failure=e;break}}dirty=pending!==undefined;status(failure?'Error de guardado':dirty?'Guardando…':'Cifrado y guardado');saving=null;return !failure})().catch(e=>{failure=e;saving=null;dirty=true;status('Error de guardado');return false});return saving}
function save(data){if(!opened||locking)return false;try{snapshot=JSON.stringify(data);pending=snapshot;dirty=true;status('Guardando…');void flush();return !failure}catch{status('Error de guardado');return false}}
async function backup(){if(!opened||!key)throw Error('Bóveda bloqueada');return seal(snapshot,envelope,key)}
async function decodeBackup(e,password){if(!valid(e))throw Error('Copia cifrada no válida');if(e.salt===envelope.salt){try{return await unseal(e,key)}catch{}}if(typeof password!=='string')throw Error('Contraseña de la copia requerida');return unseal(e,await derive(password,e.salt))}
function askBackupPassword(){const d=q('backupPasswordDialog'), f=q('backupPasswordForm'), p=q('backupPassword');p.value='';return new Promise(resolve=>{let done=v=>{f.onsubmit=null;d.oncancel=null;q('backupCancel').onclick=null;p.value='';d.close();resolve(v)};f.onsubmit=e=>{e.preventDefault();done(p.value)};d.oncancel=e=>{e.preventDefault();done(null)};q('backupCancel').onclick=()=>done(null);d.showModal()})}
async function lock(){if(!opened||locking)return;locking=true;q('workspace').inert=true;q('workspace').hidden=true;q('vaultScreen').hidden=false;q('vaultForm').hidden=true;message('Bloqueando y guardando…');let ok=await flush();if(!ok){message(failText);q('vaultRetry').hidden=false;locking=false;return}if(window.ContaSession)await window.ContaSession.logout();else location.reload()}
function tick(){if(!opened){let delta=Math.ceil((cooldown.until-Date.now())/1000);q('vaultSubmit').disabled=busy||delta>0;if(delta>0)message('Demasiados intentos. Reintenta en '+delta+' segundos.');else if(q('vaultMessage').textContent.startsWith('Demasiados intentos'))message('Ya puedes volver a intentarlo.');return}if(Date.now()-lastActivity>=IDLE)void lock()}
function startApp(data){snapshot=JSON.stringify(data);opened=true;lastActivity=Date.now();q('vaultScreen').hidden=true;q('workspace').hidden=false;q('lockVault').onclick=lock;status('Cifrado y guardado');const tag=document.createElement('script');tag.src='app.js';tag.onerror=()=>{q('workspace').hidden=true;q('vaultScreen').hidden=false;q('vaultForm').hidden=true;message('No se pudo cargar ContaAtlas. Recarga la página.')};document.body.append(tag)}
async function submit(e){
e.preventDefault();if(busy||Date.now()<cooldown.until)return;busy=true;const user=q('vaultUser').value.trim(), pass=q('vaultPassword').value, confirmation=q('vaultConfirm').value;const submit=q('vaultSubmit');submit.disabled=true;message('Verificando…');
try{
if(!envelope){
 if(user.length<3||user.length>80||pass.length<12||pass!==confirmation){message('Usuario de 3 a 80 caracteres; contraseña de al menos 12 y confirmación idéntica.');return}
 let raw=localStorage.getItem(LEGACY),data={};if(raw!==null){try{data=JSON.parse(raw);if(!data||!Array.isArray(data.companies))throw Error()}catch{message('Los datos anteriores no se pudieron leer. No se han borrado. Contacta soporte antes de continuar.');return}}
 let meta={version:V,kdf:'PBKDF2-SHA256',iterations:ITER,cipher:'AES-256-GCM',user,salt:b64(random(16))}, k=await derive(pass,meta.salt);let next=await seal(JSON.stringify(data),meta,k);await unseal(next,k);await write('data',next);envelope=next;key=k;
 // The committed encrypted record replaces the old plaintext only after verification.
 if(raw!==null)localStorage.removeItem(LEGACY);
 startApp(data);
}else{
 let k=await derive(pass,envelope.salt), data;
 try{data=await unseal(envelope,k);if(user!==envelope.user)throw Error()}catch{
  cooldown.count++;if(cooldown.count>=5){cooldown={count:0,until:Date.now()+5*60*1000}}await write('attempts',cooldown);message('Usuario o contraseña incorrectos.');tick();return;
 }
 cooldown={count:0,until:0};await write('attempts',cooldown);key=k;startApp(data)
}
}catch{message('No se pudo abrir o guardar la bóveda. Tus datos existentes no se han reemplazado.')}finally{busy=false;q('vaultPassword').value='';q('vaultConfirm').value='';if(!opened)submit.disabled=Date.now()<cooldown.until}
}
async function init(){try{
 if(!isSecureContext||!crypto.subtle||!indexedDB||!navigator.locks)throw Error('Se requiere un navegador moderno y HTTPS. Usa una versión actualizada de Firefox, LibreWolf o Chrome.');
 await navigator.locks.request('contaatlas-vault-exclusive',{ifAvailable:true},async l=>{
 if(!l){message('ContaAtlas está abierto en otra pestaña. Ciérrala y recarga esta página.');return}
 db=await openDB();envelope=await read('data');cooldown=await read('attempts')||cooldown;
 if(envelope&&!valid(envelope))throw Error('La bóveda no es válida; no se modificaron tus datos.');
 q('vaultHeading').textContent=envelope?'Desbloquea tu espacio privado':'Crea tu acceso privado';
 q('vaultDescription').textContent=envelope?'Introduce tus credenciales de ContaAtlas para abrir los expedientes cifrados de este navegador.':'Define tu usuario y contraseña. Tus expedientes existentes se migrarán al almacenamiento cifrado. Guarda bien tu contraseña: no hay recuperación automática.';
 q('vaultConfirmRow').hidden=!!envelope;q('vaultConfirm').required=!envelope;q('vaultPassword').autocomplete=envelope?'current-password':'new-password';q('vaultSubmit').textContent=envelope?'Desbloquear':'Crear mi acceso';q('vaultForm').hidden=false;q('vaultForm').onsubmit=submit;q('vaultRetry').onclick=()=>{q('vaultRetry').hidden=true;void lock()};interval=setInterval(tick,1000);tick();await new Promise(()=>{});
 })
 }catch(e){message(e.message||'No se pudo iniciar la bóveda.');q('vaultForm').hidden=true}}
window.ContaVault={initial:()=>JSON.parse(snapshot),save,backup,decodeBackup,askBackupPassword,lock,isOpen:()=>opened};
for(const event of ['pointerdown','keydown','input','touchstart','wheel'])addEventListener(event,()=>{if(opened&&!locking)lastActivity=Date.now()},{passive:true});
addEventListener('visibilitychange',()=>{if(opened&&Date.now()-lastActivity>=IDLE)void lock()});
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
init();
})();
