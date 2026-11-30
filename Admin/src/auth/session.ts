// Admin's own session only - the signed-in email in sessionStorage (localStorage with "Keep me signed in"),
// never a password or token. Read in dev and production alike so the hosted demo keeps its sign-in.
// Swap for the real provider; callers stay the same.
const KEY='bullm_admin_session';
export const LOGIN_PATH='/login';
export const PIPELINE_URL='http://localhost:5174';
export const MASTERS_URL='http://localhost:5173';
export type Session={name:string};
export function getSession():Session|null{try{const name=sessionStorage.getItem(KEY)??localStorage.getItem(KEY);return name?{name}:null}catch{return null}}
export function startSession(email:string,keep:boolean){try{(keep?localStorage:sessionStorage).setItem(KEY,email)}catch{/* storage blocked */}}
export function clearSession(){try{sessionStorage.removeItem(KEY);localStorage.removeItem(KEY)}catch{/* storage blocked */}}
/** Logout: own login page, no banner. */
export function logout(){clearSession();location.assign(LOGIN_PATH)}
// Demo sign-in: one fixed credential for the hosted demo (30 Nov 2026, per user). Only this email + password
// signs in, in dev and production builds alike. The password is never stored, logged or echoed. Replace with the real backend call.
export const EMAIL_RE=/^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DEMO_EMAIL='digibull@gmail.com';
const DEMO_PASSWORD='digibull123';
export async function signInRequest(email:string,password:string):Promise<{ok:true}|{ok:false;reason:'invalid'|'unavailable'}>{await new Promise(r=>setTimeout(r,700));return email.trim().toLowerCase()===DEMO_EMAIL&&password===DEMO_PASSWORD?{ok:true}:{ok:false,reason:'invalid'}}
