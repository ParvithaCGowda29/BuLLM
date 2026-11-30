// ponytail: Masters' own session only - the signed-in email in sessionStorage (localStorage with "Keep me signed in"), never a password or token.
// Not shared with the Pipeline UI (:5174); nothing here reads or writes its session. Read in dev and production alike so the hosted demo keeps its sign-in. Swap for the real provider; callers stay the same.
const KEY='bullm_masters_session';
export const LOGIN_PATH='/login';
export const PIPELINE_URL='http://localhost:5174';
export const ADMIN_URL='http://localhost:5180';
export type Session={name:string};
export function getSession():Session|null{try{const name=sessionStorage.getItem(KEY)??localStorage.getItem(KEY);return name?{name}:null}catch{return null}}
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
const DEMO_EMAIL='digibull@gmail.com';
const DEMO_PASSWORD='digibull123';
export async function signInRequest(email:string,password:string):Promise<{ok:true}|{ok:false;reason:'invalid'|'unavailable'}>{await new Promise(r=>setTimeout(r,700));return email.trim().toLowerCase()===DEMO_EMAIL&&password===DEMO_PASSWORD?{ok:true}:{ok:false,reason:'invalid'}}
