import { useSyncExternalStore } from 'react'
import { navigate } from '../../lib/route'

// Signed-in session: only the user's email, in sessionStorage (localStorage when "Keep me signed in" is ticked).
// Never a password or token. Read in dev and production alike so the hosted demo keeps its sign-in.
// Pipeline's own session only (22 Oct 2026, per user): it is not shared with the Masters frontend (:5173) and nothing
// here reads or writes Masters' session state. Swap this module for the real auth provider.
const KEY = 'bullm_pipeline_session'
/** Where each app lives when every app runs on its own dev/preview port. */
const APP_PORTS = { bam: '5174', masters: '5173', admin: '5180' } as const
type HostedApp = keyof typeof APP_PORTS
/** Hosted: same-site paths (BAM at the root, Masters /masters, Admin /admin). Dev/preview on the
    per-app ports: each app is its own origin, so shift links jump port to port. */
const appUrl = (app: HostedApp): string =>
  (Object.values(APP_PORTS) as string[]).includes(location.port)
    ? `${location.protocol}//${location.hostname}:${APP_PORTS[app]}`
    : app === 'bam' ? '/' : `/${app}/`
/** Masters (:5173). Switching signs out here first; Masters asks for its own sign-in. */
export const MASTERS_URL = appUrl('masters')

export const ADMIN_URL = appUrl('admin')
const fromMasters = () => location.pathname === '/login' && new URLSearchParams(location.search).get('from') === 'masters'
const subs = new Set<() => void>()

function read(): string | null {
  try { return sessionStorage.getItem(KEY) ?? localStorage.getItem(KEY) } catch { return null }
}
let email = read()
// Arriving from a Masters switch: always a full sign-in here, whatever was stored before.
if (fromMasters()) clear()

export const useSession = () =>
  useSyncExternalStore(cb => { subs.add(cb); return () => { subs.delete(cb) } }, () => email)

/** Current signed-in email outside React (the walkthrough keys its once-per-login flags on it). */
export const sessionEmail = () => email

export function startSession(user: string, keep: boolean) {
  try { (keep ? localStorage : sessionStorage).setItem(KEY, user) } catch { /* storage blocked: session lasts this page only */ }
  email = user
  subs.forEach(f => f())
}

function clear() {
  try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY) } catch { /* storage blocked */ }
  email = null
}

/** Profile menu Sign out: a fresh start, so bare /login with no ?next - signing back in opens the live staged
    flow (the gate's ?next restore stays for forced session loss, where returning to the same screen is wanted). */
export function signOut() {
  navigate('/login', { replace: true })
  clear()
  subs.forEach(f => f())
}

/** Profile menu Shift to Masters: the same cleanup as Sign out, then Masters with the switch hand-off flag. */
export function switchToMasters() {
  clear()
  location.assign(`${MASTERS_URL}?from=pipeline`)
}

/** Profile menu Shift to Admin: plain navigation - Admin has no sign-in, so this session stays. */
export function shiftToAdmin() {
  location.assign(ADMIN_URL)
}

/** Login banner: true once when the page was opened by a Masters switch; the flag is stripped so a refresh drops it. */
export function consumeFromMasters(): boolean {
  if (!fromMasters()) return false
  const url = new URL(location.href)
  url.searchParams.delete('from')
  history.replaceState(history.state, '', url.pathname + url.search + url.hash)
  return true
}

/** Same-origin relative path only: one leading "/", never "//" or "/\" (protocol-relative) or a scheme. Else home. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !/^\/(?![/\\])/.test(next) || /[\u0000-\u001f]/.test(next)) return '/'
  return next.startsWith('/login') ? '/' : next
}
