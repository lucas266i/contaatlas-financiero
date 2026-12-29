import {test} from 'node:test';
import assert from 'node:assert/strict';
import {pbkdf2Sync, randomBytes, webcrypto} from 'node:crypto';
import vm from 'node:vm';
import {createGate,parseConfig,totp,verifyTotp,mint,session,COOKIE,IDLE,MAX_AGE} from '../server-auth.mjs';
import {setupScript} from '../auth-pages.mjs';
const origin='https://contaatlas.test',pw='DUMMY-ONLY-TEST-PASSWORD-1';
const buf=n=>randomBytes(n), salt=buf(16), secret=buf(20);
const c={v:1,user:'lucas266i',salt:salt.toString('base64url'),verifier:pbkdf2Sync(pw,salt,600000,32,'sha256').toString('base64url'),totp:secret.toString('base64url'),signing:buf(32).toString('base64url')};
let t=Date.now(),gate=createGate({getConfig:()=>JSON.stringify(c),now:()=>t});
const req=(path,opts={})=>new Request(origin+path,opts);
const post=(path,body,headers={})=>req(path,{method:'POST',body,headers:{origin,'content-type':'application/x-www-form-urlencoded',...headers}});
const login=(user,pass,code,ip)=>post('/acceso/verificar',new URLSearchParams({user,password:pass,code}),{'x-vercel-forwarded-for':ip});
const otp=()=>totp(secret,Math.floor(t/30000));
test('configuration is strict and absent config fails closed; preview setup only',async()=>{
 assert.equal(parseConfig(''),null);assert.equal(parseConfig(JSON.stringify({...c,user:'otro'})),null);
 assert.equal(parseConfig(JSON.stringify({...c,signing:'bad'})),null);assert.deepEqual(parseConfig(JSON.stringify(c)),c);
 const empty=createGate({getConfig:()=>'',isPreview:()=>false});for(const path of ['/', '/index.html','/app.js','/acceso/configurar','/api/test'])assert.equal((await empty(req(path))).status,503);
 const preview=createGate({getConfig:()=>'',isPreview:()=>true});
 assert.equal((await preview(req('/'))).headers.get('location'),'/acceso/configurar');
 assert.equal((await preview(req('/acceso/configurar'))).status,200);
 assert.equal((await preview(req('/acceso/configurar.js'))).status,200);
 assert.equal((await preview(req('/app.js'))).status,503);
});
test('RFC HOTP vectors (6 digits) and TOTP checks',()=>{
 const key=Buffer.from('12345678901234567890');assert.equal(totp(key,0),'755224');assert.equal(totp(key,1),'287082');
 assert.equal(verifyTotp(c,otp(),t),true);assert.equal(verifyTotp(c,'xxxxxx',t),false);
});
test('all routes require verified server session; no signup or other admin; CSRF and brute force protection',async()=>{
 assert.equal((await gate(req('/'))).headers.get('location'),'/acceso');
 for(const path of ['/app.js','/vault.js','/vendor/pdf.min.mjs','/server-auth.mjs','/api/test'])assert.equal((await gate(req(path))).status,401);
 assert.equal((await gate(req('/acceso/configurar'))).status,404);
 assert.equal((await gate(req('/acceso/registro'))).status,404);
 assert.equal((await gate(req('/acceso/verificar',{method:'POST',body:'x'}))).status,403);
 assert.equal((await gate(login('otro',pw,otp(),'10.0.0.1'))).status,401);
 assert.equal((await gate(login('lucas266i','incorrecta',otp(),'10.0.0.2'))).status,401);
 assert.equal((await gate(login('lucas266i',pw,'abc','10.0.0.3'))).status,401);
 for(let i=0;i<5;i++)assert.equal((await gate(login('otro',pw,otp(),'10.0.0.4'))).status,401);
 assert.equal((await gate(login('lucas266i',pw,otp(),'10.0.0.4'))).status,429);
 // A valid login sets a signed, host-only, secure, HttpOnly cookie.
 let response=await gate(login('lucas266i',pw,otp(),'10.0.0.5'));
 assert.equal(response.status,303); let set=response.headers.get('set-cookie');assert.match(set,/HttpOnly; Secure; SameSite=Strict/);assert.match(set,/Path=\//);assert.equal(response.headers.get('location'),'/');
 const token=set.split(';')[0].slice(COOKIE.length+1),headers={cookie:COOKIE+'='+token};
 assert.equal(await gate(req('/',{headers})),null);assert.equal(await gate(req('/app.js',{headers})),null);
 assert.equal((await gate(login('lucas266i',pw,otp(),'10.0.0.6'))).status,401);
 assert.equal((await gate(req('/app.js',{headers:{cookie:COOKIE+'='+token+'tamper'}}))).status,401);
 assert.equal(session(c,token,origin,t+IDLE*1000),null);
 assert.equal(session(c,token,'https://other.test',t),null);
 assert.equal((await gate(post('/acceso/sesion','',headers))).status,204);
 let out=await gate(post('/acceso/salir','',headers));assert.equal(out.status,204);assert.match(out.headers.get('set-cookie'),/Max-Age=0/);
 assert.equal((await gate(post('/acceso/salir','',{...headers,origin:'https://other.test'}))).status,403);
 const start=session(c,token,origin,t);let last=mint(c,origin,t+(MAX_AGE-200)*1000,start);assert.equal(session(c,last,origin,t+MAX_AGE*1000),null);
});
test('setup script generates valid configuration matching real authenticator and password',async()=>{
 const els=new Map(), el=id=>{if(!els.has(id))els.set(id,{value:'',hidden:false,scrollIntoView(){},focus(){},select(){}});return els.get(id)};
 const ctx={document:{getElementById:el},navigator:{clipboard:{writeText(){}}},crypto:webcrypto,TextEncoder,Uint8Array,DataView,btoa,Date,BigInt,Promise,JSON};
 vm.runInNewContext(setupScript,ctx);
 const seed=el('seed').value;assert.equal(seed.length,32);
 const chars='ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';let v=0,bits=0,bytes=[];for(const ch of seed){v=(v<<5)|chars.indexOf(ch);bits+=5;if(bits>=8){bits-=8;bytes.push((v>>>bits)&255)}}
 el('pass').value=el('confirm').value=pw;el('otp').value=totp(Buffer.from(bytes),Math.floor(Date.now()/30000));
 await el('setup').onsubmit({preventDefault(){}});
 const config=parseConfig(el('secret').value);assert(config);assert.equal(config.user,'lucas266i');assert(!el('secret').value.includes(pw));assert.equal(config.verifier,pbkdf2Sync(pw,Buffer.from(config.salt,'base64url'),600000,32,'sha256').toString('base64url'));assert.equal(el('pass').value,'');assert.equal(config.totp,Buffer.from(bytes).toString('base64url'));
});
