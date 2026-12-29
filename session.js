/* Server session is renewed only on actual user activity. Local vault persists first. */
(() => {
let pending=false,last=Date.now(),ending=false;
const sameOrigin={method:'POST',credentials:'same-origin',cache:'no-store',redirect:'manual'};
async function logout(){
 if(ending)return;ending=true;
 try{await fetch('/acceso/salir',sameOrigin)}catch{}
 location.replace('/acceso');
}
async function expire(){
 if(ending)return;
 if(window.ContaVault?.isOpen()){await window.ContaVault.lock()}
 else await logout()
}
async function touch(){
 if(ending||pending||Date.now()-last<30000)return;
 pending=true;
 try{let res=await fetch('/acceso/sesion',sameOrigin);if(res.status===204)last=Date.now();else if(res.status===401||res.status===403||res.type==='opaqueredirect')await expire()}catch{}finally{pending=false}
}
for(const event of ['pointerdown','keydown','input','touchstart','wheel'])addEventListener(event,touch,{passive:true});
addEventListener('visibilitychange',()=>{if(!document.hidden)touch()});
window.ContaSession={logout};
})();
