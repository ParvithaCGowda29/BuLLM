// Goal screen (4 Nov 2026, approved assistant redesign): one large typeable input with a cycling example as ghost text,
// no dropdown sentence and no What / Who / Where cards. Sending the goal expands it into an ISATVON draft in the chat
// (rows edit in place); that opens the files pane, and adding files opens the outputs pane. No approval step.
// Caret fix (5 Nov 2026, screenshot): the fixed phrase "Build an AI agent that automates " is real text the box starts
// with and the caret starts right after it; typing replaces the cycling example tail.
// ponytail: the expansion is the rule-based mock in lib/goal.ts (no model/RAG is connected); swap expandGoal for the backend call.
import './goal.css'
import { useEffect, useRef, useState } from 'react'
import { setUi } from '../lib/store'
import { KEYS, SECTION, atGoalEntry, continueGoal, expandGoal, getGoal, parseGoal, plain, setGoal, useGoal } from '../lib/goal.ts'
import { Icon } from '../components/ui'
import bull from '../assets/login/bull-head-transparent.png'
import { ChromaticButton } from '../components/chromatic/chromatic-button'

export const GOAL_PREFIX = 'Build an AI agent that automates '
const EXAMPLES = ['Quoting for Sales managers at SMB manufacturers in India', 'RFQ responses for Procurement and sourcing teams in Europe', 'Quality engineering for Plant and maintenance managers in Southeast Asia']
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** The cycling example: types out, holds, deletes, moves to the next. Ghost text only: it is never the input's value. */
function useMarquee(active: boolean): string {
  const [text, setText] = useState(EXAMPLES[0])
  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (!active || reduce) return
    let i = 0, n = 0, dir: 1 | -1 = 1, t: ReturnType<typeof setTimeout>
    const tick = () => {
      const full = EXAMPLES[i]
      n += dir
      setText(full.slice(0, n))
      if (dir === 1 && n >= full.length) { dir = -1; t = setTimeout(tick, 1800); return }
      if (dir === -1 && n <= 0) { dir = 1; i = (i + 1) % EXAMPLES.length; t = setTimeout(tick, 350); return }
      t = setTimeout(tick, dir === 1 ? 38 : 18)
    }
    setText(''); t = setTimeout(tick, 300)
    return () => clearTimeout(t)
  }, [active, reduce])
  return text
}

/** Sends a typed goal: shown as the first chat message and expanded into the ISATVON draft. */
export function sendGoal(raw: string) {
  const text = raw.trim()
  if (!text) return
  const goal = parseGoal(text)
  setGoal({ goal, text, draft: expandGoal(goal), approved: true })
  setUi({ fdeGoals: /^build an ai agent/i.test(text) ? text : GOAL_PREFIX + (/^[A-Z][a-z]/.test(text) ? text.charAt(0).toLowerCase() + text.slice(1) : text) })
}

/** The saved goal normalized for the entry box, prefixed the way sendGoal's fdeGoals line does it. */
const entryText = () => { const t = getGoal().text ?? ''; return !t || t.startsWith(GOAL_PREFIX) ? t || GOAL_PREFIX : GOAL_PREFIX + (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t) }

/** Option A motion: a copy of the goal card flies from the start screen to the chat composer slot (700ms, ease-in-out),
 *  its text crossfading to the composer placeholder; the real composer owns the slot at the end. The workspace starts
 *  fading in 100ms after the hero, so there is never a blank frame. */
function flyCard(box: HTMLElement, text: string, go: () => void) {
  const r = box.getBoundingClientRect(), cs = getComputedStyle(box)
  const fly = document.createElement('div')
  fly.className = 'fs-fly'
  Object.assign(fly.style, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, background: cs.backgroundColor,
    border: cs.border, boxShadow: cs.boxShadow, borderRadius: cs.borderRadius })
  const t = document.createElement('div'), ph = document.createElement('div')
  t.className = 'fs-fly-text'; t.textContent = text
  ph.className = 'fs-fly-ph'; ph.textContent = 'Ask about this output...'
  fly.append(t, ph)
  document.body.append(fly)
  box.style.visibility = 'hidden'
  const ease = 'cubic-bezier(.65,0,.35,1)'
  setTimeout(() => {
    document.documentElement.dataset.fsLanding = '1' // hides the live composer until the card lands
    go() // the workspace takes over underneath (it fades in; the gradient fades out)
    let tries = 0
    const land = () => {
      const c = document.querySelector('.assist .as-composer') as HTMLElement | null
      const tr = c?.getBoundingClientRect()
      if (!tr || !tr.width) { if (++tries < 40) { requestAnimationFrame(land); return } fly.remove(); delete document.documentElement.dataset.fsLanding; return }
      const kf = { left: `${tr.left}px`, top: `${tr.top}px`, width: `${tr.width}px`, height: `${tr.height}px`, borderRadius: '18px' }
      const move = fly.animate([{ left: fly.style.left, top: fly.style.top, width: fly.style.width, height: fly.style.height, borderRadius: cs.borderRadius }, kf],
        { duration: 700, easing: ease, fill: 'forwards' })
      t.animate([{ opacity: 1 }, { opacity: 1, offset: .6 }, { opacity: 0 }], { duration: 700, fill: 'forwards' })
      ph.animate([{ opacity: 0 }, { opacity: 0, offset: .6 }, { opacity: 1 }], { duration: 700, fill: 'forwards' })
      move.onfinish = () => {
        // Hand off to the live composer over 140ms.
        const out = fly.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' })
        out.onfinish = () => { fly.remove(); delete document.documentElement.dataset.fsLanding }
      }
    }
    requestAnimationFrame(() => requestAnimationFrame(land))
  }, 100)
}

type Span = [number, number] | null
/** What / Who / Where spans of the goal sentence as offsets into `value`, split exactly like parseGoal (first
 *  " for ", then " in "); without " for " the whole text is the What, like the draft. Trailing dots/spaces belong
 *  to no part. Drives the three cards under the box (17 Nov 2026, per user): click a card to highlight its part. */
function partSpans(value: string): [Span, Span, Span] {
  const base = value.length - value.replace(/^build an ai agent that automates\s+/i, '').length
  const typed = value.slice(base)
  const end = typed.replace(/[.\s]+$/, '').length
  if (!end) return [null, null, null]
  const m = /^(.*?)\s+for\s+(.*?)(?:\s+in\s+(.+))?$/i.exec(typed.slice(0, end))
  if (!m) return [[base, base + end], null, null]
  const what: Span = m[1] ? [base, base + m[1].length] : null
  const whoStart = m[1].length + (/^\s+for\s+/i.exec(typed.slice(m[1].length))?.[0].length ?? 0)
  const who: Span = m[2] ? [base + whoStart, base + whoStart + m[2].length] : null
  let where: Span = null
  if (m[3] != null) {
    const wEnd = whoStart + m[2].length
    const wStart = wEnd + (/^\s+in\s+/i.exec(typed.slice(wEnd))?.[0].length ?? 0)
    where = m[3] ? [base + wStart, base + wStart + m[3].length] : null
  }
  return [what, who, where]
}
const GOAL_PARTS = [{ label: 'What', hint: 'what it automates' }, { label: 'Who', hint: 'for who' }, { label: 'Where', hint: 'in where' }] as const

/** Middle pane on Upload while the thread is empty and no goal is expanded yet. */
export function GoalCapture() {
  const PLEN = GOAL_PREFIX.length
  // The box starts with the fixed phrase as real text; the caret starts right after it (5 Nov 2026) and never goes inside it.
  // Fresh entry with a saved goal: the box starts with that goal instead, so Enter continues the saved project.
  const [value, setValue] = useState(() => atGoalEntry() ? entryText() : GOAL_PREFIX)
  const [focus, setFocus] = useState(false)
  const [exit, setExit] = useState(false)
  const leaving = useRef(false)
  const ta = useRef<HTMLTextAreaElement>(null)
  // The examples cycle after the fixed phrase until the person types; they stop then and never write into the box.
  const example = useMarquee(value === GOAL_PREFIX)
  useEffect(() => { const e = ta.current; if (e) { e.focus(); e.setSelectionRange(PLEN, PLEN) } }, []) // focus when the goal pane first appears
  useEffect(() => { const e = ta.current; if (e) { e.style.height = 'auto'; e.style.height = `${Math.min(e.scrollHeight, 160)}px` } }, [value])
  const typed = value.slice(PLEN)
  const empty = !typed.trim()
  const spans = partSpans(value)
  /** Click a What/Who/Where card: select its span in the box (the highlight); a part not written yet lands the caret at the end. */
  const highlightPart = (span: Span) => {
    const e = ta.current
    if (!e) return
    e.focus()
    e.setSelectionRange(span ? span[0] : e.value.length, span ? span[1] : e.value.length)
  }
  const boxRef = useRef<HTMLDivElement>(null)
  const send = () => {
    if (empty || leaving.current) return
    // Fresh entry, saved goal sent unchanged: continue the saved draft as is - never re-expand it (in-place edits survive).
    const resume = atGoalEntry() && !!getGoal().draft && value.trim() === entryText()
    const go = () => { if (!resume) sendGoal(value); continueGoal() }
    // Fade & Settle (5 Nov 2026, option A): the hero fades out while the goal card flies to the chat composer slot and
    // docks there as the workspace fades in around it - nothing vanishes in a hard cut. Reduced motion skips it.
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !boxRef.current) { go(); return }
    leaving.current = true
    setExit(true)
    flyCard(boxRef.current, value, go)
  }
  return <div className={`goal${exit ? ' goal-exit' : ''}`}>
    <h3 className="goal-head">Name the agent and let the <img src={bull} alt="BuLLM" className="goal-bull" /> build it</h3>
    <p className="goal-lede">Type the goal. BuLLM does the rest.</p>
    <div className="goal-box" ref={boxRef} data-tour="goal">
      {value === GOAL_PREFIX && <div className="goal-ghost" aria-hidden><span className="goal-ghost-pre">{GOAL_PREFIX}</span><span className="goal-ghost-tail">{example}</span></div>}
      <textarea ref={ta} className="goal-input" rows={1} value={value} aria-label="Agent goal"
        onChange={e => {
          if (e.target.value.startsWith(GOAL_PREFIX)) { setValue(e.target.value); return }
          // An edit landed inside the fixed phrase (drop, spell-check, autofill): restore it and put the caret after it.
          requestAnimationFrame(() => ta.current?.setSelectionRange(PLEN, PLEN))
        }}
        onSelect={e => { const t = e.currentTarget; if (t.selectionStart < PLEN || t.selectionEnd < PLEN) t.setSelectionRange(Math.max(t.selectionStart, PLEN), Math.max(t.selectionEnd, PLEN)) }}
        onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
        onKeyDown={e => {
          const t = e.currentTarget
          if (e.key === 'Backspace' && t.selectionStart <= PLEN && t.selectionEnd <= PLEN) { e.preventDefault(); return }
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() }
        }} />
      <ChromaticButton type="button" className="goal-send" data-tour="goal-send" aria-label="Send goal" aria-disabled={empty || undefined} disabled={empty} onClick={send}><Icon name="tb-arrow-right" size={18} /></ChromaticButton>
    </div>
    <div className="goal-parts" role="group" aria-label="What, who and where in your goal" data-tour="goal-cards">
      {GOAL_PARTS.map((p, i) => { const span = spans[i]; const text = span ? value.slice(span[0], span[1]) : ''
        return <button type="button" key={p.label} className={`goal-part${span ? '' : ' goal-part-empty'}`}
          aria-label={text ? `${p.label}: ${text}. Highlight it in the goal.` : `${p.label} is not in the goal yet. Go to the end of the goal.`}
          onClick={() => highlightPart(span)}>
          <span className="goal-part-label">{p.label}</span>
          <span className="goal-part-value">{text || p.hint}</span>
        </button> })}
    </div>
  </div>
}

/** The goal and its ISATVON draft as the first chat messages. Rows edit in place; nothing here needs approving. */
export function GoalExpansion() {
  const draft = useGoal(s => s.draft), text = useGoal(s => s.text) || ''
  if (!draft) return null
  const save = (k: typeof KEYS[number], v: string) => setGoal(s => s.draft && plain(s.draft.sections[k]) !== v.trim() ? { draft: { ...s.draft, sections: { ...s.draft.sections, [k]: esc(v.trim()) } } } : {})
  return <>
    <div className="as-urow"><div className="as-uline"><div className="as-msg as-user"><p>{text || draft.goal.what}</p></div></div></div>
    <div className="as-arow"><span className="as-avatar" aria-hidden><img src={bull} alt="" /></span><div className="as-abody"><div className="as-msg as-bot goal-draft" key={draft.rev} data-tour="draft">
      <p className="goal-draft-title"><strong>{draft.title}</strong><span>{draft.subtitle}</span></p>
      <dl className="goal-rows">{KEYS.map(k => <div key={k} className="goal-row" data-tour={`draft-${k.toLowerCase()}`}><dt><code>{k}</code>{k === 'N' ? 'Notify' : SECTION[k]}</dt>
        <dd contentEditable suppressContentEditableWarning spellCheck role="textbox" aria-label={`${k === 'N' ? 'Notify' : SECTION[k]} (editable)`}
          onBlur={e => save(k, e.currentTarget.innerText)}>{plain(draft.sections[k])}</dd></div>)}</dl>
      <p>Add your files on the left and I'll take it from there.</p>
      <p className="goal-badge-row">
        <span className="goal-badge">Powered by <b>ISATVON</b></span>
        <a className="goal-badge-link" href="https://isatvon.ai" target="_blank" rel="noopener noreferrer">isatvon.ai<Icon name="link" size={12} /></a>
      </p>
    </div></div></div>
  </>
}
