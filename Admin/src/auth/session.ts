// Admin's own session only - the signed-in email in sessionStorage (localStorage with "Keep me signed in"),
// never a password or token. Read in dev and production alike so the hosted demo keeps its sign-in.
// Swap for the real provider; callers stay the same.
const KEY='bullm_admin_session';
// Mounted under /admin on the hosted monorepo; at the origin root on its own dev/preview port.
export const BASE=location.pathname==='/admin'||location.pathname.startsWith('/admin/')?'/admin':'';
export const LOGIN_PATH=BASE+'/login';
/** Where each app lives when every app runs on its own dev/preview port. */
const APP_PORTS={bam:'5174',masters:'5173',admin:'5180'} as const;
type HostedApp=keyof typeof APP_PORTS;
/** Hosted: same-site paths (BAM at the root, Masters /masters, Admin /admin). Dev/preview: jump port to port. */
const appUrl=(app:HostedApp):string=>(Object.values(APP_PORTS) as string[]).includes(location.port)?`${location.protocol}//${location.hostname}:${APP_PORTS[app]}`:app==='bam'?'':`/${app}/`;
export const PIPELINE_URL=appUrl('bam');
export const MASTERS_URL=appUrl('masters');
export type Session={name:string};
// Sign-in wall removed 17 Dec 2026 at her request: Admin opens straight into the app. A stored session still
// names the user; with none stored the demo user stands in. To bring the login back, return null when nothing
// is stored and the /login gate in main.tsx takes over again.
const AUTO_NAME='demo@digibull.ai';
export function getSession():Session|null{try{return {name:(sessionStorage.getItem(KEY)??localStorage.getItem(KEY))||AUTO_NAME}}catch{return {name:AUTO_NAME}}}
export function startSession(email:string,keep:boolean){try{(keep?localStorage:sessionStorage).setItem(KEY,email)}catch{/* storage blocked */}}
export function clearSession(){try{sessionStorage.removeItem(KEY);localStorage.removeItem(KEY)}catch{/* storage blocked */}}
/** Logout: own login page, no banner. */
export function logout(){clearSession();location.assign(LOGIN_PATH)}
// Demo sign-in: one fixed credential for the hosted demo (30 Nov 2026, per user). Only this email + password
// signs in, in dev and production builds alike. The password is never stored, logged or echoed. Replace with the real backend call.
export const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEMO_EMAIL='demo@digibull.ai';
const DEMO_PASSWORD='digibull123';
export async function signInRequest(email:string,password:string):Promise<{ok:true}|{ok:false;reason:'invalid'|'unavailable'}>{await new Promise(r=>setTimeout(r,700));return email.trim().toLowerCase()===DEMO_EMAIL&&password===DEMO_PASSWORD?{ok:true}:{ok:false,reason:'invalid'}}
