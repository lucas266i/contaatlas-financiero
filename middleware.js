import {next} from '@vercel/functions';
import {createGate} from './server-auth.mjs';
const gate=createGate();
// No matcher exclusions: the middleware protects every route and static asset.
export default async function middleware(request){
 try{return await gate(request)||next()}catch{return new Response('Acceso temporalmente no disponible.',{status:503,headers:{'Cache-Control':'no-store'}})}
}
export const config={runtime:'nodejs'};
