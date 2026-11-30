// The ISATVON SOW format (see the approved SOW sample): flat "Requirement N" blocks, each tagged with all
// seven ISATVON fields. The SOW has NO agent/skill grouping; that is applied after approval by a separate
// step (`clusterRequirement`). Status and approval lines are system metadata, not document text.
import { ISATVON, type IsatvonField } from './types.ts'

export type RequirementFields = Record<IsatvonField, string>

/** SOW-format labels, in ISATVON order. */
export const SOW_LABELS: Record<IsatvonField, string> = {
  instructions: 'I — Instructions', sourceData: 'S — Source Data', automation: 'A — Automation', techStack: 'T — Tech Stack',
  variables: 'V — Variables', outcome: 'O — Outcome', notifications: 'N — Next',
}
/** Fields rendered as code in the SOW, like the sample. */
const CODE_FIELDS: IsatvonField[] = ['sourceData', 'automation', 'variables']

/** The grid's Skill > Subskill content (30 Nov 2026, per user): RFQ automation's 10 skills, each with its
 *  subskills, from the RFQ_automation working note "CAM 4.0 RFQ automation in BAM: 10 skills, sub-skills and
 *  steps" (skill order 3-5 per her 18 Nov 2026 instruction). Each subskill is one ISATVON requirement row. */
type SubskillRow = { skill: string; sub: string; fields: RequirementFields }
const hitl = (role: string) => ({ automation: 'HITL_APPROVAL', techStack: 'FastMCP, DBHub', variables: `approver_role: ${role}` })
const hook = (prev: string) => ({ automation: 'JSON_TO_PYTHON_JINJA2', techStack: 'Temporal, PostgreSQL', variables: `hook: ${prev}` })
const SUBSKILLS: SubskillRow[] = [
  { skill: 'Input Standardization', sub: 'Ingest and register', fields: { instructions: 'Receive the RFQ package (BOM, mechanical drawings or Gerber files), scan and validate it, send back the missing-details list, then create or sync the project in CRM and link the package to the record.',
    sourceData: 's3://client-bucket/rfq/inbox/', automation: 'UNSTRUCTURED_TO_SOW_LLM', techStack: 'FastMCP, ClamAV, PostgreSQL',
    variables: 'max_attachments: 25; accepted_types: pdf,xlsx,csv,step', outcome: 'RfqPackage JSON: package_id, attachments[], received_at, crm_record_key',
    notifications: 'Post to #rfq-intake on receipt' } },
  { skill: 'Input Standardization', sub: 'Identify and read', fields: { instructions: 'Identify each file as BOM, drawing or Gerber using the file-type admin master, then read the content with OCR for scanned PDFs.',
    sourceData: 's3://client-bucket/rfq/inbox/', automation: 'UNSTRUCTURED_TO_SOW_LLM', techStack: 'Context Engine, Pydantic',
    variables: 'classes: bom,drawing,gerber; min_confidence: 0.8', outcome: 'ClassifiedDocument[] JSON with class, confidence and extracted text',
    notifications: 'Alert on unclassified file' } },
  { skill: 'Input Standardization', sub: 'Normalize', fields: { instructions: 'Map the identified content into the unified RFQ format, validated, with the RFQ ID attached to every record.',
    sourceData: 'db://bam/rfq_packages', automation: 'JSON_TO_PYTHON_JINJA2', techStack: 'Pydantic',
    variables: 'schema: unified_rfq_v1', outcome: 'NormalizedRfq JSON keyed by RFQ ID',
    notifications: 'Webhook on normalize complete' } },
  { skill: 'Input Standardization', sub: 'Review', fields: { instructions: 'Confirm the normalized package before the hook passes it to Feature Extraction.',
    sourceData: 'db://bam/rfq_packages', ...hitl('intake_lead'),
    outcome: 'ReviewDecision JSON: rfq_id, decision, reviewer', notifications: 'HITL sign-off by intake lead' } },
  { skill: 'Feature Extraction', sub: 'Receive and query', fields: { instructions: 'Read the normalized drawings for this RFQ ID, started by the hook from Input Standardization.',
    sourceData: 'db://bam/rfq_packages', ...hook('input_standardization.done'),
    outcome: 'ExtractionJob JSON per drawing', notifications: 'Webhook on job start' } },
  { skill: 'Feature Extraction', sub: 'Extract', fields: { instructions: 'Run extraction on geometry, title block and drawing text with the open-source extractor.',
    sourceData: 's3://client-bucket/rfq/drawings/', automation: 'CAD_STEP_TOLERANCE_EXTRACTOR', techStack: 'CadQuery, OpenCascade',
    variables: 'tolerance_class: medium', outcome: 'MechanicalAttributeSet JSON per assembly',
    notifications: 'Alert on extraction failure' } },
  { skill: 'Feature Extraction', sub: 'Map to the checklist', fields: { instructions: 'Map extracted values to the Capture Checklist and flag gaps; nothing is silently skipped.',
    sourceData: 'db://bam/capture_checklist', automation: 'DYNAMIC_CONTEXT_VERIFIER', techStack: 'Context Engine, Pandas',
    variables: 'checklist_version: v3', outcome: 'MappedChecklist JSON with gaps flagged',
    notifications: 'Post gaps to #rfq-engineering' } },
  { skill: 'Feature Extraction', sub: 'Review', fields: { instructions: 'Check the extracted attributes before the hook passes them to Distributor & Source Selection.',
    sourceData: 'db://bam/attribute_sets', ...hitl('mechanical_lead'),
    outcome: 'AttributeReview JSON: decision, reviewer', notifications: 'HITL sign-off by mechanical lead' } },
  { skill: 'Distributor & Source Selection', sub: 'Receive and query', fields: { instructions: 'Read the BOM lines, attributes and preferred-distributor lists, started by the hook from Feature Extraction.',
    sourceData: 'db://bam/bom_lines', ...hook('feature_extraction.done'),
    outcome: 'SourcingJob JSON per RFQ', notifications: 'Webhook on job start' } },
  { skill: 'Distributor & Source Selection', sub: 'Scan', fields: { instructions: 'Scan the preferred-distributor lists and reliable online sources for candidate suppliers.',
    sourceData: 'db://masters/preferred_distributors', automation: 'UNSTRUCTURED_TO_SOW_LLM', techStack: 'DBHub, Pandas',
    variables: 'sources: preferred,online', outcome: 'CandidateSupplier[] JSON with source reliability',
    notifications: 'Alert on source failure' } },
  { skill: 'Distributor & Source Selection', sub: 'Select', fields: { instructions: 'Select the most reliable suppliers per part or commodity, scored on reliability.',
    sourceData: 'db://bam/supplier_candidates', automation: 'JSON_TO_PYTHON_JINJA2', techStack: 'Pandas, DuckDB',
    variables: 'min_reliability: 0.7', outcome: 'SelectedSuppliers JSON per part or commodity',
    notifications: 'Post shortlist to #rfq-sourcing' } },
  { skill: 'Distributor & Source Selection', sub: 'Review', fields: { instructions: 'Review the supplier selection before the hook passes it to Supplier RFQ/Quoting Tools.',
    sourceData: 'db://bam/supplier_selection', ...hitl('sourcing_lead'),
    outcome: 'SelectionReview JSON: decision, reviewer', notifications: 'HITL sign-off by sourcing lead' } },
  { skill: 'Supplier RFQ/Quoting Tools', sub: 'Receive and query', fields: { instructions: 'Read the selected suppliers and the parts to quote, started by the hook from Distributor & Source Selection.',
    sourceData: 'db://bam/supplier_selection', ...hook('source_selection.done'),
    outcome: 'QuotingJob JSON per RFQ', notifications: 'Webhook on job start' } },
  { skill: 'Supplier RFQ/Quoting Tools', sub: 'Prepare', fields: { instructions: 'Prepare the sub-component RFQs per supplier, one pack per supplier.',
    sourceData: 'db://bam/bom_lines', automation: 'SOW_TO_EXCEL_MCP', techStack: 'OpenPyXL, Jinja2',
    variables: 'pack_per: supplier', outcome: 'SupplierRfqPack[] Excel files',
    notifications: 'Webhook on pack ready' } },
  { skill: 'Supplier RFQ/Quoting Tools', sub: 'Send and track', fields: { instructions: 'Send the RFQs by email and QuoteWin and track the replies.',
    sourceData: 'db://bam/supplier_rfqs', automation: 'JSON_TO_PYTHON_JINJA2', techStack: 'FastMCP, DBHub',
    variables: 'channel: email,quotewin; reminder_days: 3', outcome: 'QuoteTracking JSON per supplier',
    notifications: 'Remind suppliers on day 3' } },
  { skill: 'Supplier RFQ/Quoting Tools', sub: 'Collect and review', fields: { instructions: 'Review the responses brought into one place before the hook passes them to Feasibility & Risk.',
    sourceData: 'db://bam/supplier_quotes', ...hitl('sourcing_lead'),
    outcome: 'CollectedQuotes JSON with review decision', notifications: 'HITL sign-off by sourcing lead' } },
  { skill: 'Feasibility & Risk', sub: 'Receive and query', fields: { instructions: 'Read attributes, BOM lines, machine-constraint and lead-time/EOL data, started by the hook from Supplier RFQ/Quoting Tools.',
    sourceData: 'db://bam/attribute_sets', ...hook('quoting_tools.done'),
    outcome: 'FeasibilityJob JSON per RFQ', notifications: 'Webhook on job start' } },
  { skill: 'Feasibility & Risk', sub: 'Compare', fields: { instructions: 'Compare design complexity with each machine constraint, giving a can-build verdict with a reason per constraint.',
    sourceData: 'db://masters/machine_constraints', automation: 'DYNAMIC_CONTEXT_VERIFIER', techStack: 'Pandas, DuckDB',
    variables: 'verdict: can_build,conditional,cannot', outcome: 'FeasibilityVerdict JSON with reason per constraint',
    notifications: 'Alert on cannot-build verdict' } },
  { skill: 'Feasibility & Risk', sub: 'Flag risks', fields: { instructions: 'Flag long-lead-time and EOL parts and high-tolerance fits, with risk flags per RFQ.',
    sourceData: 'db://masters/lead_time_eol', automation: 'JSON_TO_PYTHON_JINJA2', techStack: 'Pandas',
    variables: 'lead_time_weeks_max: 16', outcome: 'RiskFlags JSON per RFQ',
    notifications: 'Post risk flags to #rfq-engineering' } },
  { skill: 'Feasibility & Risk', sub: 'Review', fields: { instructions: 'Review the feasibility verdict and the risk flags together before the hook passes them to SAP/API Cost Extraction.',
    sourceData: 'db://bam/feasibility', ...hitl('engineering_manager'),
    outcome: 'FeasibilityReview JSON: decision, reviewer', notifications: 'HITL sign-off by engineering manager' } },
  { skill: 'SAP/API Cost Extraction', sub: 'Receive and query', fields: { instructions: 'Read the parts and processes that need an internal cost, started by the hook from Feasibility & Risk.',
    sourceData: 'db://bam/bom_lines', ...hook('feasibility_risk.done'),
    outcome: 'CostingJob JSON per RFQ', notifications: 'Webhook on job start' } },
  { skill: 'SAP/API Cost Extraction', sub: 'Pull', fields: { instructions: 'Pull current inventory pricing and historical labor rates from ERP/SAP.',
    sourceData: 'db://erp/pricing.price_list', automation: 'JSON_TO_PYTHON_JINJA2', techStack: 'DBHub, PostgreSQL',
    variables: 'price_source: inventory,labor_history', outcome: 'InternalPrice[] JSON per part and process',
    notifications: 'Alert on ERP read failure' } },
  { skill: 'SAP/API Cost Extraction', sub: 'Baseline', fields: { instructions: 'Build the internal cost baseline per part and process.',
    sourceData: 'db://erp/pricing.price_list', automation: 'PCBA_COSTING_ENGINE', techStack: 'DuckDB, Pandas',
    variables: 'baseline: material,labor,overhead', outcome: 'CostBaseline JSON per part and process',
    notifications: 'Webhook on baseline ready' } },
  { skill: 'SAP/API Cost Extraction', sub: 'Review', fields: { instructions: 'Review the baseline before the hook passes it to Quote Validation & Comparison.',
    sourceData: 'db://bam/cost_baseline', ...hitl('cost_lead'),
    outcome: 'BaselineReview JSON: decision, reviewer', notifications: 'HITL sign-off by cost lead' } },
  { skill: 'Quote Validation & Comparison', sub: 'Receive and query', fields: { instructions: 'Read the vendor quotes and the internal baseline, started by the hook from SAP/API Cost Extraction.',
    sourceData: 'db://bam/supplier_quotes', ...hook('cost_extraction.done'),
    outcome: 'ValidationJob JSON per RFQ', notifications: 'Webhook on job start' } },
  { skill: 'Quote Validation & Comparison', sub: 'Validate', fields: { instructions: 'Validate each quote and run the price checks; rejects are auto-quarantined.',
    sourceData: 'db://bam/supplier_quotes', automation: 'DYNAMIC_CONTEXT_VERIFIER', techStack: 'Pydantic, Pandas',
    variables: 'reject_policy: quarantine', outcome: 'ValidatedQuote[] JSON with quarantined rejects',
    notifications: 'Alert on quarantined quote' } },
  { skill: 'Quote Validation & Comparison', sub: 'Compare', fields: { instructions: 'Line up the validated bids and build the comparison matrix, marking the most cost-effective path.',
    sourceData: 'db://bam/cost_baseline', automation: 'PCBA_COSTING_ENGINE', techStack: 'DuckDB, Pandas',
    variables: 'matrix: price,lead_time,reliability', outcome: 'PriceComparisonMatrix JSON per RFQ',
    notifications: 'Post matrix to #rfq-quotes' } },
  { skill: 'Quote Validation & Comparison', sub: 'Review', fields: { instructions: 'Review the matrix and clear the quarantined rejects before the hook passes them to Costed BOM.',
    sourceData: 'db://bam/quote_matrix', ...hitl('commercial_manager'),
    outcome: 'MatrixReview JSON with quarantine cleared', notifications: 'HITL sign-off by commercial manager' } },
  { skill: 'Costed BOM', sub: 'Receive and query', fields: { instructions: 'Read chosen prices, baseline, BOM, risk flags and the feasibility verdict, started by the hook from Quote Validation & Comparison.',
    sourceData: 'db://bam/quote_matrix', ...hook('quote_validation.done'),
    outcome: 'CostedBomJob JSON per RFQ', notifications: 'Webhook on job start' } },
  { skill: 'Costed BOM', sub: 'Consolidate', fields: { instructions: 'Build the multi-level costed BOM covering material, labor and overhead, with 100% auditable price points.',
    sourceData: 'db://bam/bom_lines', automation: 'PCBA_COSTING_ENGINE', techStack: 'DuckDB, Pandas',
    variables: 'levels: multi; audit: full', outcome: 'CostedBOM JSON with auditable price points',
    notifications: 'Webhook on BOM ready' } },
  { skill: 'Costed BOM', sub: 'Push to BullMind', fields: { instructions: 'Push the costed BOM data to BullMind as clean data for reporting.',
    sourceData: 'db://bam/costed_bom', automation: 'JSON_TO_PYTHON_JINJA2', techStack: 'BullM DMR, DBHub',
    variables: 'target: bullmind_reporting', outcome: 'BullMindSync JSON with record counts',
    notifications: 'Alert on sync failure' } },
  { skill: 'Costed BOM', sub: 'Review', fields: { instructions: 'Check the costed BOM before the hook passes it to Reporting via BullMind.',
    sourceData: 'db://bam/costed_bom', ...hitl('cost_lead'),
    outcome: 'CostedBomReview JSON: decision, reviewer', notifications: 'HITL sign-off by cost lead' } },
  { skill: 'Reporting via BullMind', sub: 'Receive and query', fields: { instructions: 'Read the costed BOM and earlier-stage data, started by the hook from Costed BOM.',
    sourceData: 'db://bam/costed_bom', ...hook('costed_bom.done'),
    outcome: 'ReportingJob JSON per RFQ', notifications: 'Webhook on job start' } },
  { skill: 'Reporting via BullMind', sub: 'Excel reports', fields: { instructions: 'Generate the 16 CAM reports as Excel from one ISATVON manifest.',
    sourceData: 'db://bam/costed_bom', automation: 'SOW_TO_EXCEL_MCP', techStack: 'OpenPyXL',
    variables: 'reports: 16_cam_reports', outcome: 'CAMReports[] Excel files',
    notifications: 'Post report links to #rfq-reporting' } },
  { skill: 'Reporting via BullMind', sub: 'Dashboards and Q&A', fields: { instructions: 'Serve Superset dashboards and answer questions via DBHub for on-demand management answers.',
    sourceData: 'db://bullmind/reporting', automation: 'JSON_TO_PYTHON_JINJA2', techStack: 'Apache Superset, DBHub',
    variables: 'dashboards: management,cost', outcome: 'DashboardLinks JSON with Q&A endpoint',
    notifications: 'Alert on dashboard refresh failure' } },
  { skill: 'Reporting via BullMind', sub: 'Review', fields: { instructions: 'Review the reports before they are used, then pass them to Sales Quote.',
    sourceData: 'db://bam/reports', ...hitl('program_manager'),
    outcome: 'ReportReview JSON: decision, reviewer', notifications: 'HITL sign-off by program manager' } },
  { skill: 'Sales Quote', sub: 'Receive and query', fields: { instructions: 'Read the costed BOM and the report data, started by the hook from Reporting via BullMind.',
    sourceData: 'db://bam/costed_bom', ...hook('reporting.done'),
    outcome: 'SalesQuoteJob JSON per RFQ', notifications: 'Webhook on job start' } },
  { skill: 'Sales Quote', sub: 'Build the quote', fields: { instructions: 'Add FAI, NRE, assembly charges, taxes and buffers with commercial formatting and internal approvals.',
    sourceData: 'db://bam/costed_bom', automation: 'PCBA_COSTING_ENGINE', techStack: 'Pandas, DuckDB',
    variables: 'adders: fai,nre,assembly,taxes,buffer; buffer_pct: 8', outcome: 'CostedQuote JSON with commercial adders',
    notifications: 'Webhook on quote built' } },
  { skill: 'Sales Quote', sub: 'Compose', fields: { instructions: 'Draft the quote email: cover letter in the editor, costing as the Excel attachment.',
    sourceData: 'db://bam/costed_quote', automation: 'UNSTRUCTURED_TO_SOW_LLM', techStack: 'Jinja2, OpenPyXL',
    variables: 'cover_letter: editor; attachment: costing_xlsx', outcome: 'QuoteEmail draft JSON',
    notifications: 'Draft ready notice to #rfq-sales' } },
  { skill: 'Sales Quote', sub: 'Approve and send', fields: { instructions: 'Approve the quote; the quote email goes to the client. Last step of the last skill, human.',
    sourceData: 'db://bam/quote_emails', ...hitl('sales_manager'),
    outcome: 'SentQuote JSON: quote_id, sent_at, client', notifications: 'HITL sign-off by sales manager' } },
]
/** Illustrative LLM output for the RFQ workflow, in requirement order (no grouping). */
export const RFQ_REQUIREMENTS: RequirementFields[] = SUBSKILLS.map(s => s.fields)

const esc = (s: string) => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
const unesc = (s: string) => s.replace(/&(amp|lt|gt|quot|#39|nbsp);/g, (_, e: string) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'", nbsp: ' ' })[e]!)
const text = (html: string) => unesc(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim()

export const reqPassage = (n: number) => `req-${n}`

export function renderSowHtml(reqs: RequirementFields[], notes: string[] = []) {
  const field = (k: IsatvonField, v: string) => {
    const body = CODE_FIELDS.includes(k) ? `<code>${esc(v)}</code>` : esc(k === 'notifications' ? `PARSED · ${v}` : v)
    return `<li><p><strong>${SOW_LABELS[k]}:</strong> ${body}</p></li>`
  }
  return [
    '<h1>Statement of Work — RFQ automation</h1>',
    '<blockquote><p><strong>Note on this document:</strong> this SOW contains individually ISATVON-tagged requirements only, in the order they occur. ' +
      'It has no skill or subskill grouping; that is applied after approval by a separate step.</p></blockquote>',
    ...reqs.flatMap((r, i) => [
      `<h2 data-passage="${reqPassage(i + 1)}">Requirement ${i + 1}</h2>`,
      `<ul>${ISATVON.map(c => field(c.key, r[c.key])).join('')}</ul>`,
    ]),
    '<h2>Approval</h2>',
    '<p>This Statement of Work is reviewed and approved by the client stakeholder following FDE review and editing in the SOW editor. ' +
      'Any material change to scope requires a change order and re-approval before implementation proceeds.</p>',
    ...(notes.length ? ['<h2>Revision notes</h2>', ...notes.map(n => `<p>Addressed review request: ${esc(n)}</p>`)] : []),
  ].join('')
}

export interface ParsedRequirement { n: number; passageId: string; fields: RequirementFields }

/** Read the ISATVON blocks back out of (possibly human-edited) SOW HTML. Missing fields come back empty. */
export function parseRequirements(html: string): ParsedRequirement[] {
  const heads = [...html.matchAll(/<h2[^>]*>\s*Requirement\s+(\d+)\s*<\/h2>/gi)]
  return heads.map(h => {
    // A requirement runs until the next <h2> (the next requirement, Approval, or Revision notes).
    const start = h.index! + h[0].length
    const rel = html.slice(start).search(/<h2[\s>]/i)
    const chunk = html.slice(start, rel < 0 ? html.length : start + rel)
    const fields = Object.fromEntries(ISATVON.map(c => [c.key, ''])) as RequirementFields
    for (const m of chunk.matchAll(/<strong>\s*([ISATVON])\s*[—–-][^<:]*:?\s*<\/strong>([\s\S]*?)<\/p>/g)) {
      const key = ISATVON.find(c => c.letter === m[1])!.key
      let v = text(m[2]).replace(/^:\s*/, '')
      if (key === 'automation') v = v.match(/[A-Z][A-Z0-9_]{2,}/)?.[0] ?? v
      if (key === 'notifications') v = v.replace(/^PARSED\s*[·—–-]\s*/, '')
      fields[key] = v
    }
    return { n: Number(h[1]), passageId: reqPassage(Number(h[1])), fields }
  })
}

export interface DynamicSowContext {
  fdeGoals?: string
  releasedFiles?: string[]
  verifiedChecks?: Array<{
    category: string
    question: string
    answer: string
    citations?: Array<{ label: string; s3: string }>
  }>
  notes?: string[]
}

/** Generates rich, ultra-contextual ISATVON requirements dynamically from verified preflight facts, FDE goals, and files. */
export function generateDynamicRequirements(ctx: DynamicSowContext = {}): RequirementFields[] {
  const goals = (ctx.fdeGoals ?? '').trim()
  // One requirement per subskill, in RFQ_automation's Skill > Subskill order: the approved SOW
  // extracts straight into the full skills grid (30 Nov 2026, per user).

  // Identify any custom checks from the questionnaire
  const customChecks = (ctx.verifiedChecks ?? []).filter(c =>
    !c.question.includes('17-4PH') &&
    !c.question.includes('MPW-4421') &&
    !c.question.includes('Rev C') &&
    !c.question.includes('payment terms') &&
    !c.question.includes('tenant certifications') &&
    !c.question.includes('costing standards') &&
    !c.question.includes('FastMCP agents') &&
    !c.question.includes('ISATVON 1.4')
  )

  const reqs: RequirementFields[] = SUBSKILLS.map((row, i) => ({
    ...row.fields,
    instructions: i === 0 && goals ? `${row.fields.instructions} Align with FDE Intake Directives: "${goals}".` : row.fields.instructions,
  }))

  for (const cc of customChecks) {
    reqs.push({
      instructions: `Validate custom client requirement: "${cc.question}". Contextual findings: "${cc.answer}".`,
      sourceData: cc.citations?.map(c => c.s3).join('; ') || 's3://bam-intake/rfq-2026-0147/',
      automation: 'DYNAMIC_CONTEXT_VERIFIER',
      techStack: 'Context Engine, FastMCP, Pydantic',
      variables: `category: "${cc.category}"; custom_rule: true; min_confidence: 0.90`,
      outcome: `CustomRequirementVerification JSON: status: verified, category: "${cc.category}"`,
      notifications: 'Alert FDE on custom requirement anomaly or mismatch',
    })
  }

  return reqs
}

export function produceDynamicSowHtml(ctx: DynamicSowContext = {}): string {
  const reqs = generateDynamicRequirements(ctx)
  return renderSowHtml(reqs, ctx.notes)
}

// Post-approval clustering (stand-in for the separate LLM call): requirement → agent and a short skill name.
// Extraction groups the parsed requirements as Skill > Subskill (30 Nov 2026, per user; the renamed Agent > Skill).
const CLUSTERS: [agent: string, name: string][] = SUBSKILLS.map(s => [s.skill, s.sub])

export function clusterRequirement(n: number, fields: RequirementFields): { agent: string; name: string } {
  const known = CLUSTERS[n - 1]
  if (known) return { agent: known[0], name: known[1] }
  const words = fields.instructions.split(/\s+/).slice(0, 3).join(' ').replace(/[^\w\s-]/g, '')
  return { agent: 'Custom checks', name: words || `Custom requirement ${n}` }
}
