// ponytail: Masters' own session only - the signed-in email in sessionStorage (localStorage with "Keep me signed in"), never a password or token.
// Not shared with the Pipeline UI (:5174); nothing here reads or writes its session. Read in dev and production alike so the hosted demo keeps its sign-in. Swap for the real provider; callers stay the same.
const KEY='bullm_masters_session';
// Mounted under /masters on the hosted monorepo; at the origin root on its own dev/preview port.
export const BASE=location.pathname==='/masters'||location.pathname.startsWith('/masters/')?'/masters':'';
export const LOGIN_PATH=BASE+'/login';
/** Where each app lives when every app runs on its own dev/preview port. */
const APP_PORTS={bam:'5174',masters:'5173',admin:'5180'} as const;
type HostedApp=keyof typeof APP_PORTS;
/** Hosted: same-site paths (BAM at the root, Masters /masters, Admin /admin). Dev/preview: jump port to port. */
const appUrl=(app:HostedApp):string=>(Object.values(APP_PORTS) as string[]).includes(location.port)?`${location.protocol}//${location.hostname}:${APP_PORTS[app]}`:app==='bam'?'':`/${app}/`;
export const PIPELINE_URL=appUrl('bam');
export const ADMIN_URL=appUrl('admin');
export type Session={name:string};
// Sign-in wall removed 17 Dec 2026 at her request: Knowledge base (Masters) opens straight into the app. A stored
// session still names the user; with none stored the demo user stands in. To bring the login back, return null when
// nothing is stored and the /login gate in main.tsx takes over again.
const AUTO_NAME='demo@digibull.ai';
export function getSession():Session|null{try{return {name:(sessionStorage.getItem(KEY)??localStorage.getItem(KEY))||AUTO_NAME}}catch{return {name:AUTO_NAME}}}
export function startSession(email:string,keep:boolean){try{(keep?localStorage:sessionStorage).setItem(KEY,email)}catch{/* storage blocked */}}
export function clearSession(){try{sessionStorage.removeItem(KEY);localStorage.removeItem(KEY)}catch{/* storage blocked */}}
/** Logout: own login page, no banner. */
export function logout(){clearSession();location.assign(LOGIN_PATH)}
/** Shift to BAM: same cleanup as Logout, then BAM with the hand-off flag (BAM asks for its own sign-in). */
export function switchToPipeline(){clearSession();location.assign(`${PIPELINE_URL}/login?from=masters`)}
/** Shift to Admin: plain navigation - Admin (:5180) has no sign-in of its own, so the Masters session stays. */
export function shiftToAdmin(){location.assign(ADMIN_URL)}
/** Login banner: true once when opened by a Pipeline switch; the flag is stripped so a refresh drops it. */
export function consumeFromPipeline(){const url=new URL(location.href);if(url.searchParams.get('from')!=='pipeline')return false;url.searchParams.delete('from');history.replaceState(history.state,'',url.pathname+url.search+url.hash);return true}
// Demo sign-in: one fixed credential for the hosted demo (30 Nov 2026, per user). Only this email + password
// signs in, in dev and production builds alike. The password is never stored, logged or echoed. Replace with the real backend call.
export const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEMO_EMAIL='demo@digibull.ai';
const DEMO_PASSWORD='digibull123';
export async function signInRequest(email:string,password:string):Promise<{ok:true}|{ok:false;reason:'invalid'|'unavailable'}>{await new Promise(r=>setTimeout(r,700));return email.trim().toLowerCase()===DEMO_EMAIL&&password===DEMO_PASSWORD?{ok:true}:{ok:false,reason:'invalid'}}
