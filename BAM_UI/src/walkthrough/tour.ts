import { useEffect } from 'react'
import { driver, type DriveStep } from 'driver.js'
import 'driver.js/dist/driver.css'
import './walkthrough.css'
import { sessionEmail } from '../features/login/session'
import { SUBTASKS } from '../tracker/trackerConfig'
import { AFTER_GOAL_TOUR, GLOBAL_TOUR, MASTERS_TOUR, OUTPUTS_TOUR, screenTour } from './screenTours'

// Walkthrough engine. The walkthrough is ONE continuous flow (2 Dec 2026, per user): the opening tour
// auto-starts once per login on the Upload screen; when it finishes, the tour of whatever screen opens
// next (the after-goal draft, then every screen on its first open) starts on its own - each part only
// after the previous one has closed, never overlapping, never behind a step, and each exactly once per
// login. Seen flags live in localStorage, keyed on the signed-in email, and a tour counts as seen the
// moment it starts - a reload, a screen change, or a later sign-in of the same login never re-fires it.
// Every part also replays on demand from the "?" button in the top bar.

const SEEN_KEY = 'bam.walkthrough.seen'
// v3 of the seen keys: the walkthrough content was replaced per user (30 Nov 2026), so the new tours
// auto-fire once more for people who saw the v2 ones. (v2: the expanded control-level tours.)
const SEEN_PREFIX = 'bam.walkthrough.seen3.'

/** Per-login scoping: the same signed-in email never auto-sees a tour twice; a different login on the
    same browser gets its own single auto-start. Unsigned (pre-login) falls back to the bare key. */
const userTag = () => {
  const u = sessionEmail()
  return u ? '.' + u.trim().toLowerCase() : ''
}
const openingKey = () => SEEN_KEY + userTag()
const screenKey = (id: string) => SEEN_PREFIX + id + userTag()

/** An anchor counts only when it is actually on screen: Upload hides the side panes until the goal is sent,
    locked screens draw no action bar, and panes can be collapsed - hidden steps are skipped, not errors. */
const visible = (selector: string) => {
  const el = document.querySelector(selector)
  if (!el) return false
  const r = el.getBoundingClientRect()
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden'
}

const seen = (key: string) => { try { return !!localStorage.getItem(key) } catch { return false } }
const mark = (key: string) => { try { localStorage.setItem(key, '1') } catch { /* private mode: tour simply shows again */ } }

// One tour at a time: starting a tour dismisses whatever is open (dismissing counts as seen, same as closing).
let current: { destroy(): void } | null = null
// Fired when any tour closes, so screen tours waiting on the opening tour can re-check.
const TOUR_CLOSED = 'bam-tour-closed'

/** A layer the user is working in is open: a native <dialog> (the file-selection modal), a fixed
    role=dialog overlay, or a menu (Add files, profile, Admin). No tour starts over one, and one
    opening ends any running tour (2 Dec 2026, per user: the dimmed walkthrough layer stayed up over
    the file-selection dialog and blocked the page, and menu items under a tour step can't be clicked). */
// The driver's own popover has role="dialog": it is the tour, not a blocker.
const blockerOpen = () => !!document.querySelector('dialog[open], [role="dialog"]:not(.driver-popover), [role="alertdialog"], [role="menu"]')

// The moment such a layer appears, dismiss the running tour so its overlay never dims or blocks it.
// The part counts as seen (marked at start); it replays from the ? button.
new MutationObserver(() => { if (current && blockerOpen()) current.destroy() })
  .observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['open'] })

function drive(steps: DriveStep[], seenKey?: string) {
  const avail = steps.filter(s => !s.element || visible(s.element as string))
  if (!avail.length) return false
  current?.destroy()
  document.documentElement.classList.add('bam-touring')
  const d = driver({
    showProgress: true,
    animate: true,
    smoothScroll: true,
    overlayOpacity: 0.55,
    // Clicking the dimmed backdrop closes the tour: no state the page can't escape with one click.
    overlayClickBehavior: 'close',
    stagePadding: 6,
    stageRadius: 8,
    popoverClass: 'bam-tour',
    progressText: '{{current}} of {{total}}',
    nextBtnText: 'Next',
    prevBtnText: 'Back',
    doneBtnText: 'Done',
    steps: avail,
    onDestroyed: () => {
      current = null
      document.documentElement.classList.remove('bam-touring')
      if (seenKey) mark(seenKey)
      window.dispatchEvent(new Event(TOUR_CLOSED))
    },
  })
  current = d
  d.drive()
  // Seen when the tour starts (per user, 30 Nov 2026): a tour shows once and never repeats on a later visit
  // or reload, even one closed halfway. The ? button replay is unaffected (it drives on demand).
  if (seenKey) mark(seenKey)
  return true
}

/** The opening tour (first sign-in for a login). Auto-starts once per login; the "?" button replays it. */
export function startWalkthrough() {
  drive(GLOBAL_TOUR, openingKey())
}

/** Replay the tour of one screen (? button). */
export function startScreenTour(id: string) {
  const item = SUBTASKS.find(s => s.id === id)
  if (!item) { startWalkthrough(); return }
  drive(screenTour(id, item.label, item.description), screenKey(id))
}

export function startMastersTour() {
  drive(MASTERS_TOUR, screenKey('masters'))
}

/** First-run hook: starts the opening tour once per login, the first time the Upload screen is ready. */
export function useAutoWalkthrough(ready: boolean) {
  useEffect(() => {
    if (!ready || seen(openingKey())) return
    const t = window.setTimeout(() => startWalkthrough(), 700)
    return () => window.clearTimeout(t)
  }, [ready])
}

/** Gate every follow-up part of the flow: it may start only when the opening tour has run (its flag is
    marked at start) AND no tour is on screen right now - so a next part never starts behind or before
    the previous one is Done. Listeners re-check on TOUR_CLOSED, and a slow poll covers anchors that
    appear later (the draft, the outputs pane). */
const canStart = (key: string) => seen(openingKey()) && !seen(key) && !current && !blockerOpen()

/** Per-screen tours: auto-start the first time a screen (or Masters) opens, in sequence after whatever
    tour ran before it. Each screen's tour fires once per login. */
export function useScreenWalkthrough(ready: boolean, screenId: string | undefined, isMasters: boolean) {
  useEffect(() => {
    if (!ready) return
    const key = isMasters ? screenKey('masters') : screenId ? screenKey(screenId) : undefined
    if (!key || seen(key)) return
    let t: number | undefined
    const tryStart = () => {
      if (!canStart(key)) {
        if (!seen(key)) t = window.setTimeout(tryStart, 1200) // opening (or another part) still running
        return
      }
      // Upload after the goal is sent: the after-goal tour (useAfterGoalWalkthrough) owns that auto-start.
      if (screenId === '1.1' && !visible('[data-tour="goal"]')) return
      t = window.setTimeout(() => {
        if (!canStart(key)) return
        // Grid: the tour also explains inline editing, so it waits for the extracted rows to be on screen.
        if (screenId === '3.2' && !visible('[data-tour="grid-table"]')) { t = window.setTimeout(tryStart, 1500); return }
        if (isMasters) drive(MASTERS_TOUR, key)
        else if (screenId) {
          const item = SUBTASKS.find(s => s.id === screenId)
          if (item) drive(screenTour(screenId, item.label, item.description), key)
        }
      }, 800)
    }
    // The previous part may still be running: re-check when it (or any tour) closes.
    tryStart()
    window.addEventListener(TOUR_CLOSED, tryStart)
    return () => { window.clearTimeout(t); window.removeEventListener(TOUR_CLOSED, tryStart) }
  }, [ready, screenId, isMasters])
}

/** After the goal is sent: the draft page's part of the flow starts once the opening tour is Done and
    the draft is on screen - one step for the whole ISATVON draft, then Add files. Once per login. */
export function useAfterGoalWalkthrough(ready: boolean, onUpload: boolean) {
  useEffect(() => {
    if (!ready || !onUpload) return
    const key = screenKey('1.1-after')
    if (seen(key)) return
    let t: number | undefined
    const iv = window.setInterval(() => {
      if (!canStart(key) || !visible('[data-tour="draft"]')) return
      window.clearInterval(iv)
      t = window.setTimeout(() => { if (canStart(key)) drive(AFTER_GOAL_TOUR, key) }, 700)
    }, 600)
    return () => { window.clearInterval(iv); window.clearTimeout(t) }
  }, [ready, onUpload])
}

/** Upload's third pane: Outputs is hidden until the first files land, then its part of the flow explains
    it once - again only after no other part is running. */
export function useOutputsWalkthrough(ready: boolean, onUpload: boolean) {
  useEffect(() => {
    if (!ready || !onUpload) return
    const key = screenKey('upload-outputs')
    if (seen(key)) return
    // Pane already open (files from an earlier visit) and the opening tour has run: nothing new to explain.
    if (seen(openingKey()) && !current && visible('[data-tour="workspace"]')) { mark(key); return }
    let t: number | undefined
    const iv = window.setInterval(() => {
      if (!canStart(key) || !visible('[data-tour="workspace"]')) return
      window.clearInterval(iv)
      // Let the pane settle into its final size before highlighting it.
      t = window.setTimeout(() => { if (canStart(key)) drive(OUTPUTS_TOUR, key) }, 700)
    }, 600)
    return () => { window.clearInterval(iv); window.clearTimeout(t) }
  }, [ready, onUpload])
}
