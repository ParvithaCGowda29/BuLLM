// Built-in sample content for the Rules > RBAC / Guardrails / Costing sub-tabs.
// Browser-only storage, like the rest of the Masters app.
export type Cell='yes'|'no'|'limited';
export const RBAC_GROUPS:{name:string;caps:string[]}[]=[
 {name:'Prompts',caps:['Unchecked AI','Submit prompts','Own history','Team prompts']},
 {name:'Approval',caps:['Req. approval','Approve / reject','Appr. queue','Override']},
 {name:'Reports & policy',caps:['Audit export','Org analytics','Detail logs','Policy data']},
];
export const RBAC_ROLES=['End User / Subordinate','Power User / Senior Engineer','Manager / Line Lead','Security / Compliance Officer','System Admin / IT Ops','CISO / Chief Compliance','CEO / Business Head','External Auditor (time-bound)'];
const Y:Cell='yes',N:Cell='no',L:Cell='limited';
export const RBAC_DEFAULT:Cell[][]=[
 [N,Y,Y,N, Y,N,N,N, N,N,N,N],
 [N,Y,Y,Y, Y,N,N,N, N,N,N,N],
 [N,Y,Y,Y, Y,Y,Y,L, L,Y,N,N],
 [N,Y,Y,Y, Y,Y,Y,Y, Y,Y,Y,Y],
 [N,N,N,N, Y,N,N,N, Y,Y,Y,N],
 [N,N,Y,Y, Y,Y,Y,Y, Y,Y,Y,L],
 [N,N,Y,Y, N,N,N,N, N,Y,N,N],
 [N,N,N,Y, Y,N,N,N, Y,Y,Y,N],
];
export const DASHBOARD_FEATURES=['Prompt volume','Decision breakdown','Violation heatmap','User / department risk','Approval workflow','PII / secrets trends','Rule trigger analytics','LLM usage','Cost estimation'];
export const SKILL_COLS=['View','Run','Edit','Approve'];

export const GR_TYPES=['Mask Specific Words','Abusive Words'] as const;
export const GR_ACTIONS=['Block Prompt','Redact','Warn User','Send Notification'] as const;
export type Guardrail={id:string;name:string;priority:string;status:string;type:string;action:string;keywords:string};
const g=(id:number,name:string,priority:number,type:string,action:string,keywords:string):Guardrail=>({id:String(id),name,priority:String(priority),status:'Active',type,action,keywords});
const M='Mask Specific Words',A='Abusive Words';
export const GUARDRAILS_DEFAULT:Guardrail[]=[
 g(1,'Block Competitor Names',50,M,'Block Prompt','CompetX, RivalCorp'),
 g(2,'Redact Internal Codes',95,M,'Redact','ALPHA-MKT, BETA-CAMP'),
 g(3,'Block Credit Info',90,M,'Block Prompt','card number, CVV'),
 g(4,'Warn External Emails',85,M,'Warn User','@gmail.com, @yahoo.com'),
 g(6,'Redact Client Names',75,M,'Redact','ClientA, ClientB'),
 g(7,'Block Passwords',95,M,'Block Prompt','password:, pwd:'),
 g(8,'Warn Urgency Spam',70,A,'Send Notification','URGENT!!!, ACT NOW'),
 g(9,'Block SSN',100,M,'Block Prompt','SSN:, social security'),
 g(10,'Redact Campaign Codes',65,M,'Redact','CAMP2024, PROMO2024'),
 g(11,'Block API Keys',100,M,'Block Prompt','api_key, secret_key'),
 g(12,'Warn ALL CAPS',60,A,'Send Notification','SHOUTING, ALL CAPS'),
 g(13,'Block Personal Addresses',85,M,'Block Prompt','home address:, lives at'),
 g(14,'Redact Revenue Info',70,M,'Redact','revenue $, profit $'),
];
export const GR_CHIPS=['Templates','Negative Words','Financial Keywords','Fortune 500','Customer list','Supplier list','PII/Secrets','HR Policy','IT Policy'];

export type CostTable={cols:string[];rows:string[][]};
export const COST_AREAS=['Box Build','PCB','Components','DFM','QA','NRE','FAI','Packaging'];
export const COSTING_DEFAULT:Record<string,CostTable>={
 'Box Build':{cols:['Assembly Class','Enclosure Complexity','Manual Labor (mins)','Torque & Testing','Base Labor Rate ($/hr)'],rows:[
  ['BB-SIMPLE','Low (1-5 screws, snap-fit)','8.5 mins','Visual inspection','$32.00'],
  ['BB-MEDIUM','Medium (internal harness, gasket)','22.0 mins','Torque check (1.2 Nm)','$38.00'],
  ['BB-HIGH','High (IP67 waterproof, potting)','55.0 mins','Pressure & leak test','$45.00']]},
 'NRE':{cols:['NRE Type','Charge Category','Default Rate ($)','Waived At Volume','Approval Level'],rows:[]},
};
export const COSTING_NOTE='Premium: costing rules are enabled per customer, at the sales decision.';
// Per-customer premium flag. Product decides the real mechanism later; localStorage 'bullm.costingEnabled'='false' turns it off.
export function costingEnabled():boolean{try{return localStorage.getItem('bullm.costingEnabled')!=='false'}catch{return true}}
function load<T>(k:string,d:T):T{try{const s=localStorage.getItem(k);return s?JSON.parse(s) as T:d}catch{return d}}
function save(k:string,v:unknown){try{localStorage.setItem(k,JSON.stringify(v))}catch{/* ignore */}}
export const loadRbac=()=>load<Cell[][]>('bullm.rbac',RBAC_DEFAULT);
export const saveRbac=(v:Cell[][])=>save('bullm.rbac',v);
export const loadGuardrails=()=>load<Guardrail[]>('bullm.guardrails',GUARDRAILS_DEFAULT);
export const saveGuardrails=(v:Guardrail[])=>save('bullm.guardrails',v);
export const loadCosting=()=>{const s=load<Record<string,CostTable>>('bullm.costing',{});return Object.fromEntries(COST_AREAS.map(a=>[a,s[a]||COSTING_DEFAULT[a]||{cols:[],rows:[]}])) as Record<string,CostTable>};
export const saveCosting=(v:Record<string,CostTable>)=>save('bullm.costing',v);
export const loadLists=()=>load<Record<string,string[]>>('bullm.guardrailLists',{});
export const saveLists=(v:Record<string,string[]>)=>save('bullm.guardrailLists',v);
