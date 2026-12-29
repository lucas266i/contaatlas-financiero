import {createHmac, timingSafeEqual, pbkdf2, randomBytes} from 'node:crypto';
import {promisify} from 'node:util';
import {loginPage, setupPage, setupScript} from './auth-pages.mjs';
const derive=promisify(pbkdf2);
export const USER='lucas266i', COOKIE='__Host-contaatlas-admin', IDLE=900, MAX_AGE=28800, ITER=600000;
const b64=x=>Buffer.from(x).toString('base64url');
const decode=x=>Buffer.from(x,'base64url');
const validB64=(x,n)=>typeof x==='string'&&/^[A-Za-z0-9_-]+$/.test(x)&&decode(x).length===n&&b64(decode(x))===x;
const equals=(a,b)=>a.length===b.length&&timingSafeEqual(a,b);
export function parseConfig(value){
 try{let c=JSON.parse(value);if(c.v!==1||c.user!==USER||!validB64(c.salt,16)||!validB64(c.verifier,32)||!validB64(c.totp,20)||!validB64(c.signing,32))return null;return c}catch{return null}
}
export function totp(secret,step){
 let counter=Buffer.alloc(8);counter.writeBigUInt64BE(BigInt(step));const hash=createHmac('sha1',secret).update(counter).digest();let offset=hash.at(-1)&15;return String((hash.readUInt32BE(offset)&0x7fffffff)%1000000).padStart(6,'0')
}
export function verifyTotp(c,code,now=Date.now()){
 if(!/^\d{6}$/.test(code))return false;
 const step=Math.floor(now/30000);let ok=false;
 for(let d=-1;d<=1;d++)ok=equals(Buffer.from(totp(decode(c.totp),step+d)),Buffer.from(code))||ok;
 return ok
}
const sign=(c,p)=>createHmac('sha256',decode(c.signing)).update('contaatlas-session-v1:'+p).digest();
export function mint(c,origin,now=Date.now(),previous=null){
 const t=Math.floor(now/1000),start=previous?.start??t;
 const p=b64(JSON.stringify({v:1,sub:USER,origin,start,exp:Math.min(t+IDLE,start+MAX_AGE),jti:previous?.jti??b64(randomBytes(16))}));
 return p+'.'+b64(sign(c,p))
}
export function session(c,token,origin,now=Date.now()){
 try{if(typeof token!=='string'||token.length>1024)return null;const [p,s,extra]=token.split('.');if(extra!==undefined||!p||!validB64(s,32)||!equals(sign(c,p),decode(s)))return null;
 const data=JSON.parse(decode(p));let t=Math.floor(now/1000);
 if(data.v!==1||data.sub!==USER||data.origin!==origin||!Number.isInteger(data.start)||!Number.isInteger(data.exp)||data.start>t||data.exp<=t||data.exp>data.start+MAX_AGE||!validB64(data.jti,16))return null;return data}catch{return null}
}
const cookieValue=req=>req.headers.get('cookie')?.split(/;\s*/).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
const cookie=(token,maxAge=IDLE)=>COOKIE+'='+token+'; Path=/; Max-Age='+maxAge+'; HttpOnly; Secure; SameSite=Strict';
const secure={'Cache-Control':'no-store, private','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow, noarchive','Content-Security-Policy':"default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'"};
const respond=(body,status=200,extra={})=>new Response(body,{status,headers:{...secure,...extra}});
const html=(s,status=200,extra={})=>respond(s,status,{'Content-Type':'text/html; charset=utf-8',...extra});
const redirect=(path,headers={})=>respond(null,303,{Location:path,...headers});
const postSafe=(req,url)=>req.method==='POST'&&req.headers.get('origin')===url.origin&&(!req.headers.get('sec-fetch-site')||req.headers.get('sec-fetch-site')==='same-origin');
// Per-instance supplementary limiting. Deployment Protection + WAF provide the outside boundary.
const attempts=new Map(), consumed=new Map();
function reserve(key,now){
 for(const [k,x] of attempts)if(x.until<=now)attempts.delete(k);
 let a=attempts.get(key);if(!a){if(attempts.size>=5000)return false;a={n:0,until:now+300000};attempts.set(key,a)}
 if(a.n>=5)return false;a.n++;return true
}
function usedCode(code,now){
 for(const [k,t] of consumed)if(t<=now)consumed.delete(k);
 if(consumed.has(code))return true;consumed.set(code,now+90000);return false
}
async function tinyBody(req){
 if(!/^application\/x-www-form-urlencoded(?:;|$)/i.test(req.headers.get('content-type')||''))return null;
 const length=Number(req.headers.get('content-length')||0);if(length>4096)return null;
 const reader=req.body?.getReader();if(!reader)return null;const parts=[];let n=0;
 try{while(true){const x=await reader.read();if(x.done)break;n+=x.value.byteLength;if(n>4096){await reader.cancel();return null}parts.push(Buffer.from(x.value))}return new URLSearchParams(Buffer.concat(parts).toString('utf8'))}catch{return null}
}
export function createGate({getConfig=()=>process.env.CONTAATLAS_ADMIN_CONFIG, isPreview=()=>process.env.VERCEL_ENV==='preview', now=()=>Date.now()}={}){
 return async function gate(req){
 const url=new URL(req.url), path=url.pathname, method=req.method, t=now(), c=parseConfig(getConfig());
 if(!c){
  // Never let an unconfigured deployment serve the accounting application.
  if(isPreview()&&method==='GET'&&path==='/acceso/configurar')return html(setupPage());
  if(isPreview()&&method==='GET'&&path==='/acceso/configurar.js')return respond(setupScript,200,{'Content-Type':'application/javascript; charset=utf-8'});
  if(isPreview()&&method==='GET'&&path==='/')return redirect('/acceso/configurar');
  return html(loginPage('La cuenta administradora aún no está configurada. El panel permanece bloqueado.',false),503);
 }
 const active=session(c,cookieValue(req),url.origin,t);
 if(path==='/acceso'){
  if(method!=='GET'&&method!=='HEAD')return respond('Método no permitido',405);
  return active?redirect('/'):html(loginPage());
 }
 if(path==='/acceso/verificar'){
  if(!postSafe(req,url))return respond('Solicitud no permitida',403);
  const ip=(req.headers.get('x-vercel-forwarded-for')||'sin-ip').slice(0,100);
  if(!reserve(ip,t))return html(loginPage('Demasiados intentos. Espera cinco minutos.'),429,{'Retry-After':'300'});
  const f=await tinyBody(req);if(!f)return html(loginPage('Solicitud no válida.'),400);
  const user=f.get('user')||'',pass=f.get('password')||'',code=f.get('code')||'';
  if(pass.length>512||user.length>80||code.length>16)return html(loginPage('Credenciales incorrectas.'),401);
  const verifier=await derive(pass,decode(c.salt),ITER,32,'sha256');
  const ok=equals(verifier,decode(c.verifier))&&user===USER&&verifyTotp(c,code,t);
  if(!ok||usedCode(code,t))return html(loginPage('Credenciales incorrectas o código ya utilizado. Intenta con el siguiente código.'),401);
  attempts.delete(ip);
  return redirect('/',{'Set-Cookie':cookie(mint(c,url.origin,t))})
 }
 if(path==='/acceso/sesion'){
  if(!postSafe(req,url))return respond('Solicitud no permitida',403);
  if(!active)return respond(null,401,{'Set-Cookie':cookie('',0)});
  const seconds=Math.min(IDLE,active.start+MAX_AGE-Math.floor(t/1000));
  return respond(null,204,{'Set-Cookie':cookie(mint(c,url.origin,t,active),seconds)})
 }
 if(path==='/acceso/salir'){
  if(!postSafe(req,url))return respond('Solicitud no permitida',403);
  return respond(null,204,{'Set-Cookie':cookie('',0)})
 }
 if(path.startsWith('/acceso/'))return respond('No encontrado',404);
 if(!active){
  if((method==='GET'||method==='HEAD')&&(path==='/'||path==='/index.html'||req.headers.get('sec-fetch-dest')==='document'))return redirect('/acceso');
  return respond('Acceso no autorizado',401)
 }
 if(method!=='GET'&&method!=='HEAD')return respond('Método no permitido',405);
 return null; // Only verified sessions can continue to static files.
 }
}
