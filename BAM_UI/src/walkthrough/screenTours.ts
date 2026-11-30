import type { DriveStep } from 'driver.js'

// Walkthrough content. The opening tour covers the whole shell once; every screen then has its own tour
// (CUSTOM / screenTour) that auto-starts the first time the screen opens and replays from the "?" button.
// Tours go control by control: every pane, button and action that is on screen gets its own step. Steps
// whose anchor is hidden are skipped at runtime (see visible() in tour.ts), so a tour adapts to the
// screen's current state and never errors on a collapsed pane or a locked screen.

export const GLOBAL_TOUR: DriveStep[] = [
  {
    popover: {
      title: 'Welcome to the BAM Workbench',
      description: 'This is the guided pipeline from discovery document to deployed skill. Four stages - Ingestion, Context, Workbench and Validation - with an approval gate at every step that matters. Let me show you around.',
    },
  },
  {
    element: '[data-tour="goal"]',
    popover: {
      title: 'First, name the agent',
      description: 'Type what the agent should do, for whom and where. BuLL expands it into the full scope and opens the pipeline for you.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '[data-tour="goal-cards"]',
    popover: {
      title: 'What, Who and Where',
      description: 'As you type, BuLL picks the What, Who and Where out of your goal into these cards. Click a card to highlight that part of your sentence and fix it.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '[data-tour="nav"]',
    popover: {
      title: 'Navigate the pipeline',
      description: 'The four stages live here, each with its screens. A stage shows Waiting, In progress or Done; open one to see its steps. A person chip means the step waits for a human; the bull chip means it runs on its own.',
      side: 'right',
      align: 'start',
    },
  },
  {
    element: '[data-tour="nav-search"]',
    popover: {
      title: 'Search the workflow',
      description: 'Type here to jump straight to any step by name - no need to remember which stage holds it.',
      side: 'right',
      align: 'start',
    },
  },
  {
    element: '[data-tour="add-files"]',
    popover: {
      title: 'Start by adding files',
      description: 'Every run begins in Ingestion. Send the agent\'s goal in the chat, then add the source documents here: choose a folder, bulk upload or drop a zip.',
      side: 'right',
      align: 'start',
    },
  },
  {
    element: '[data-tour="workspace"]',
    popover: {
      title: 'Results & edits',
      description: 'The current screen\'s work happens here: review what the pipeline produced, edit where the screen allows it, and approve when it is right.',
      side: 'left',
      align: 'start',
    },
  },
  {
    element: '[data-tour="action"]',
    popover: {
      title: 'One primary action',
      description: 'Each screen pins its single next action at the bottom, like Start ingestion. Nothing moves forward without it, so you always know what happens next.',
      side: 'top',
      align: 'center',
    },
  },
  {
    element: '[data-tour="sync"]',
    popover: {
      title: 'Saved, always',
      description: 'Every change is saved to the backend the moment you make it. This line confirms the last sync - if the backend is ever unreachable, it says so here.',
      side: 'bottom',
      align: 'end',
    },
  },
  {
    element: '[data-tour="env"]',
    popover: {
      title: 'FDE and Staging views',
      description: 'Switch between the FDE workspace (blue) and the Staging view (orange) to see the app the way each side sees it. This changes the view, not what is deployed.',
      side: 'bottom',
      align: 'end',
    },
  },
  {
    element: '[data-tour="theme"]',
    popover: {
      title: 'Dark or light',
      description: 'Switch the whole app between the dark and light theme, whatever is easier on your eyes.',
      side: 'bottom',
      align: 'end',
    },
  },
  {
    element: '[data-tour="profile"]',
    popover: {
      title: 'Your profile',
      description: 'See who is signed in, switch to the Masters view, or sign out.',
      side: 'bottom',
      align: 'end',
    },
  },
  {
    element: '[data-tour="assistant"]',
    popover: {
      title: 'BuLLM Assistant',
      description: 'Ask the assistant anything about the current screen. It keeps the conversation while you move through the pipeline.',
      side: 'left',
      align: 'start',
    },
  },
  {
    popover: {
      title: 'You are all set',
      description: 'That is the whole layout. Every screen has its own step-by-step tour the first time you open it, and the ? button in the top bar replays the tour of the screen you are on. Now send a goal and add your first documents.',
    },
  },
]

// Upload's third pane (Outputs) is hidden until the first files land; this runs when it opens, and walks
// every control in it one by one.
export const OUTPUTS_TOUR: DriveStep[] = [
  // The upload screen once files are in (per user, 30 Nov 2026): the left-pane steps together, then discard
  // and replace, then discard all, then the action button - and the walkthrough ends there for this screen.
  {
    element: '[data-tour="nav"]',
    popover: {
      title: 'Your workflow, step by step',
      description: 'The left pane maps the whole run. Ingestion: Upload, Standardize, Parse, Review. Context: Sync, Index, Placeholder, Verify. Workbench: Scope, Grid, Template, Translate. Validation: Sandbox, Check, Certify, Commit. Each step lights up as the run reaches it; a person chip means it waits for a human, the bull chip means it runs on its own.',
      side: 'right',
      align: 'start',
    },
  },
  {
    element: '[data-tour="up-attn"]',
    popover: {
      title: 'Discard and replace',
      description: 'A file that cannot be used lands in Needs attention with the reason and the fix: Replace swaps it for a good copy, Discard removes it from the run.',
      side: 'left',
      align: 'start',
    },
  },
  {
    element: '[data-tour="up-discard-all"]',
    popover: {
      title: 'Discard all',
      description: 'Clears every file in the Needs attention list at once.',
      side: 'left',
      align: 'start',
    },
  },
  {
    element: '[data-tour="action"]',
    popover: {
      title: 'Start ingestion',
      description: 'When the files you need are uploaded, this starts the ingestion run: standardize, parse, then your review. That is the walkthrough for this screen.',
      side: 'top',
      align: 'center',
    },
  },
]

export const MASTERS_TOUR: DriveStep[] = [
  {
    element: '[data-tour="workspace"]',
    popover: {
      title: 'Masters',
      description: 'The master data grids that feed Context sync: agents, assistants and the other masters. Edits here are global - they are not tied to one pipeline run.',
      side: 'left',
      align: 'start',
    },
  },
]

// Custom tours. Per user (30 Nov 2026): later screens explain only the action button; a screen with sample
// questions also explains the sample questions; a screen with inline editing also explains inline editing,
// and that ends its tour. Everything else falls through to screenTour() below.
const CUSTOM: Record<string, DriveStep[]> = {
  // Upload's own tours are picked at runtime by uploadTour() below.
  '1.1': [],
  // Standardize.
  '1.8': [
    {
      element: '[data-tour="action"]',
      popover: {
        title: 'The next action',
        description: 'Standardize runs on its own once ingestion starts; if anything needs you, the pinned action here says what.',
        side: 'top',
        align: 'center',
      },
    },
  ],
  // Verify: the action button, then the sample questions (per user, 30 Nov 2026).
  '2.3': [
    {
      element: '[data-tour="action"]',
      popover: {
        title: 'The next action',
        description: 'Start tests the context with the sample questions; when they pass, Approve here opens the Scope.',
        side: 'top',
        align: 'center',
      },
    },
    {
      element: '[data-tour="cq-samples"]',
      popover: {
        title: 'The sample questions',
        description: 'These sample questions test the context before the SOW is generated: each one runs against the graph and shows what it found. A failed answer says why and can be retried; questions you ask the assistant appear here too.',
        side: 'left',
        align: 'start',
      },
    },
  ],
  // Scope: the action button, then inline editing, and the tour ends there (per user, 30 Nov 2026).
  '3.1': [
    {
      element: '[data-tour="sow-approve"]',
      popover: {
        title: 'Approve the Scope',
        description: 'Approving locks this version, unlocks the Grid and starts subskill extraction from exactly this text. Reopening later invalidates the approval and everything built on it.',
        side: 'top',
        align: 'end',
      },
    },
    {
      element: '[data-tour="sow-doc"]',
      popover: {
        title: 'Inline editing',
        description: 'Click into the text and edit it in place. Every edit is saved and versioned on its own; nothing is final until you approve, and approving locks exactly this text.',
        side: 'left',
        align: 'start',
      },
    },
  ],
  // Grid: the action button, then inline editing, and the tour ends there (per user, 30 Nov 2026).
  '3.2': [
    {
      element: '[data-tour="grid-approve"]',
      popover: {
        title: 'Approve the grid',
        description: 'Approving marks the grid reviewed and generates the manifest template from it. Reopening later marks the later steps stale, so approve only when the rows are right.',
        side: 'top',
        align: 'end',
      },
    },
    {
      element: '[data-tour="grid-table"]',
      popover: {
        title: 'Inline editing',
        description: 'Double-click a cell or just start typing to edit in place; Tab or Enter saves, Esc cancels, Ctrl+Z undoes. Press Enter on a skill name to open its full editor, Shift+Enter to see the SOW passage it came from.',
        side: 'top',
        align: 'start',
      },
    },
  ],
  // Template.
  '4.2': [
    {
      element: '[data-tour="action"]',
      popover: {
        title: 'The next action',
        description: 'The pinned action generates the manifest from the approved grid, or approves it once the checks pass.',
        side: 'top',
        align: 'center',
      },
    },
  ],
  // Translate.
  '4.3': [
    {
      element: '[data-tour="action"]',
      popover: {
        title: 'The next action',
        description: 'The pinned action starts the translation or approves the result so Validation can begin.',
        side: 'top',
        align: 'center',
      },
    },
  ],
  // Sandbox.
  '4.8': [
    {
      element: '[data-tour="action"]',
      popover: {
        title: 'The next action',
        description: 'The pinned action creates and runs the sandbox. The results appear on Check.',
        side: 'top',
        align: 'center',
      },
    },
  ],
  // Check.
  '4.4': [
    {
      element: '[data-tour="action"]',
      popover: {
        title: 'The next action',
        description: 'The pinned action moves a passing result on to Certify, or re-runs what failed.',
        side: 'top',
        align: 'center',
      },
    },
  ],
  // Certify.
  '4.5': [
    {
      element: '[data-tour="action"]',
      popover: {
        title: 'The next action',
        description: 'The pinned action certifies the artifact. Commit to BAM_db is the separate step that follows.',
        side: 'top',
        align: 'center',
      },
    },
  ],
  // Commit.
  '4.6': [
    {
      element: '[data-tour="action"]',
      popover: {
        title: 'The next action',
        description: 'The pinned action commits to BAM_db and starts the Staging deploy.',
        side: 'top',
        align: 'center',
      },
    },
  ],
}

// Before the goal is sent: only the controls on the hero screen, starting straight at the goal box (per user,
// 24 Nov 2026: no overview popup on this screen), plus the FDE toggle in the top bar (per user, 25 Nov 2026).
const UPLOAD_BEFORE: DriveStep[] = [
  {
    element: '[data-tour="goal"]',
    popover: {
      title: 'Name the agent',
      description: 'Type what the agent should do, for whom and where, in this box.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '[data-tour="goal-cards"]',
    popover: {
      title: 'What, Who and Where cards',
      description: 'As you type, BuLL reads the What, Who and Where out of your sentence into these cards. Click a card to highlight that part of your sentence and fix it.',
      side: 'bottom',
      align: 'center',
    },
  },
  {
    element: '[data-tour="goal-send"]',
    popover: {
      title: 'Send the goal',
      description: 'Press this blue arrow (or Enter) when the sentence reads right.',
      side: 'left',
      align: 'center',
    },
  },
  {
    element: '[data-tour="env"]',
    popover: {
      title: 'The FDE toggle',
      description: 'Flip between the FDE workspace (blue) and the Staging view (orange) to see the app the way each side sees it. This changes the view, not what is deployed.',
      side: 'bottom',
      align: 'end',
    },
  },
]
// After the goal is sent (per user, 24 Nov 2026): only what is on this screen - Add files, the workflow
// menu, the draft and each of its lettered sections, and the chat controls. No later-screen details.
// When the Outputs third pane is open, uploadTour() continues this tour into the pane (per user, 25 Nov
// 2026), so its controls stay replayable from the ? button after the one-time auto-start has run.
// After the goal is sent (per user, 30 Nov 2026): exactly two steps. One step explains ALL ISATVON fields
// together (no per-field steps), the second points at Add files to continue. Auto-starts once via
// useAfterGoalWalkthrough; the ? button replays it through uploadTour().
export const AFTER_GOAL_TOUR: DriveStep[] = [
  {
    element: '[data-tour="draft"]',
    popover: {
      title: "Your agent's draft",
      description: 'BuLLM read your goal and drafted the agent: its name, a one-line scope and the seven ISATVON sections. I - Instructions: what the agent must do. S - Source data: the inputs and reference data it works from. A - Automation: how the work flows from input to delivery. T - Tech Stack: the approved tools it may use. V - Variables: limits, thresholds and retry bounds. O - Outcome: what the finished result contains. N - Notify: who is told, and when. Click any section to edit it in place - it saves on its own.',
      side: 'left',
      align: 'start',
    },
  },
  {
    element: '[data-tour="add-files"]',
    popover: {
      title: 'Add files to continue',
      description: 'Add the source documents here to continue: Choose folder takes a whole folder, Bulk upload lets you pick files, Upload zip takes an archive.',
      side: 'right',
      align: 'start',
    },
  },
]
// The hero goal box only exists before the goal is sent; that is the state line between the two variants.
function uploadTour(): DriveStep[] {
  const el = document.querySelector('[data-tour="goal"]')
  const preGoal = !!el && el.getBoundingClientRect().width > 0
  if (preGoal) return UPLOAD_BEFORE
  const out = document.querySelector('[data-tour="up-lanes"]')
  const outputsOpen = !!out && out.getBoundingClientRect().width > 0
  return outputsOpen ? [...AFTER_GOAL_TOUR, ...OUTPUTS_TOUR] : AFTER_GOAL_TOUR
}

// Generic screen tour: what the screen is (its registry description) plus its pinned action when visible.
// On a locked screen the action bar is not drawn, so only the first step shows - which doubles as the
// "what this screen does and how it unlocks" explanation.
export function screenTour(id: string, label: string, description: string): DriveStep[] {
  if (id === '1.1') return uploadTour()
  if (CUSTOM[id]) return CUSTOM[id]
  return [
    {
      element: '[data-tour="action"]',
      popover: {
        title: 'The next action',
        description: `The one action for ${label} is pinned here. Nothing moves forward without it.`,
        side: 'top',
        align: 'center',
      },
    },
  ]
}
