import { useEffect } from 'react'
import { driver, type DriveStep } from 'driver.js'
import 'driver.js/dist/driver.css'
import './walkthrough.css'
import { sessionEmail } from '../features/login/session'
import { SUBTASKS } from '../tracker/trackerConfig'
import { GLOBAL_TOUR, MASTERS_TOUR, screenTour } from './screenTours'

// Walkthrough engine. The opening tour auto-starts ONCE PER LOGIN on the Upload screen (2 Dec 2026, per
// user: "for a particular login the walkthrough must be only once" - it kept re-firing: a chain of
// opening + per-screen + outputs + after-goal auto-tours, and a new auto-tour on every screen opened).
// No other tour auto-starts anymore: every screen's tour (and Masters, Outputs, the after-goal draft)
// still replays on demand from the "?" button in the top bar. Seen flags live in localStorage, keyed on
// the signed-in email, and a tour counts as seen the moment it starts - a reload, a screen change, or a
// later sign-in of the same login never re-fires it.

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

/** First-run hook: starts the opening tour once per login, the first time the Upload screen is ready.
    This is the ONLY auto-starting tour (2 Dec 2026, per user); screen/outputs/after-goal/Masters tours
    are on-demand via the "?" button. */
export function useAutoWalkthrough(ready: boolean) {
  useEffect(() => {
    if (!ready || seen(openingKey())) return
    const t = window.setTimeout(() => startWalkthrough(), 700)
    return () => window.clearTimeout(t)
  }, [ready])
}
