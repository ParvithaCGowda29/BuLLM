import {useRef,useState} from 'react';
import {RBAC_GROUPS,RBAC_ROLES,DASHBOARD_FEATURES,SKILL_COLS,GR_TYPES,GR_ACTIONS,GR_CHIPS,COST_AREAS,COSTING_NOTE,costingEnabled,loadRbac,saveRbac,loadGuardrails,saveGuardrails,loadCosting,saveCosting,loadLists,saveLists,type Cell,type Guardrail} from './rulesExtraData';

const FOOT='Double-click a cell to edit · Ctrl+Enter to save · Esc to cancel';
const SAVED='Saved in this browser only · No backend connected';
const NEXT:Record<Cell,Cell>={yes:'limited',limited:'no',no:'yes'};
const caps=RBAC_GROUPS.flatMap(g=>g.caps);

function Chips({items,value,onPick}:{items:string[];value:string;onPick:(s:string)=>void}){
 return <div className="rx-chips">{items.map(c=><button type="button" key={c} className={c===value?'on':''} onClick={()=>onPick(c)}>{c}</button>)}</div>;
}
function Foot(){return <div className="rx-foot"><span>{FOOT}</span><span>{SAVED}</span></div>}
function Edit({value,onSave,wide}:{value:string;onSave:(v:string)=>void;wide?:boolean}){
 const[on,setOn]=useState(false);const ref=useRef<HTMLInputElement>(null);
 if(!on)return <span className={wide?'rx-ed rx-wide':'rx-ed'} onDoubleClick={()=>setOn(true)} title="Double-click to edit">{value||'—'}</span>;
 return <input ref={ref} className="rx-in" autoFocus defaultValue={value} aria-label="Edit cell" onBlur={()=>setOn(false)} onKeyDown={e=>{if(e.key==='Escape')setOn(false);else if(e.key==='Enter'||(e.key==='Enter'&&e.ctrlKey)){onSave((e.target as HTMLInputElement).value);setOn(false)}}}/>;
}

const sym=(c:Cell)=>c==='yes'?<span className="rx-y">✔</span>:c==='limited'?<span className="rx-l">Limited</span>:<span className="rx-n">—</span>;

export function RbacTab(){
 const[chip,setChip]=useState('RBAC matrix');
 const[m,setM]=useState(loadRbac());
 const flip=(r:number,c:number)=>{const n=m.map(x=>[...x]);n[r][c]=NEXT[n[r][c]];setM(n);saveRbac(n)};
 // Skills matrix is a draft scaffold derived from the prompts matrix (not in the source sheet).
 const idx=(n:string)=>caps.indexOf(n);
 const skill=(r:number,k:number):Cell=>{const row=m[r];return [row[idx('Own history')],row[idx('Submit prompts')],row[idx('Policy data')],row[idx('Approve / reject')]][k]};
 return <>
  <Chips items={['RBAC matrix','Dashboard Features','Report List','Report Features','Skills matrix (draft)']} value={chip} onPick={setChip}/>
  <div className="rx-note"><span className="rx-warn">Rule: overrides never bypass hard blocks such as the PII detector.</span><span>{RBAC_ROLES.length} roles · {caps.length} capabilities</span></div>
  {chip==='RBAC matrix'&&<div className="rx-card"><div className="rx-scroll"><table className="rx-t rx-rbac"><thead>
   <tr className="rx-grp"><th/>{RBAC_GROUPS.map(g=><th key={g.name} colSpan={g.caps.length}>{g.name}</th>)}</tr>
   <tr><th>Role</th>{caps.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>
   {RBAC_ROLES.map((r,i)=><tr key={r}><td className="rx-b">{r}</td>{m[i].map((c,j)=><td key={j} className="rx-cell" onDoubleClick={()=>flip(i,j)} title="Double-click to change">{sym(c)}</td>)}</tr>)}
  </tbody></table></div></div>}
  {chip==='Dashboard Features'&&<div className="rx-card rx-pad"><b>Analytics data points</b><ul className="rx-list">{DASHBOARD_FEATURES.map(f=><li key={f}>{f}</li>)}</ul></div>}
  {(chip==='Report List'||chip==='Report Features')&&<div className="rx-card rx-pad rx-mut">{chip} is not loaded yet. Upload your policy sheet to fill it. The REPEL RBAC sheet tab for this chip was not available when this screen was built.</div>}
  {chip==='Skills matrix (draft)'&&<><div className="rx-note"><span className="rx-warn">Draft: scaffolded from the prompts matrix, pending confirmation.</span></div><div className="rx-card"><div className="rx-scroll"><table className="rx-t"><thead><tr><th>Role</th>{SKILL_COLS.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>
   {RBAC_ROLES.map((r,i)=><tr key={r}><td className="rx-b">{r}</td>{SKILL_COLS.map((_,k)=><td key={k} className="rx-cell">{sym(skill(i,k))}</td>)}</tr>)}</tbody></table></div></div></>}
  {chip==='RBAC matrix'?<Foot/>:null}
 </>;
}

const ACT_CLS:Record<string,string>={'Block Prompt':'blk','Redact':'red','Warn User':'wrn','Send Notification':'ntf'};
export function GuardrailsTab(){
 const[chip,setChip]=useState('Templates');
 const[rows,setRows]=useState<Guardrail[]>(loadGuardrails());
 const[lists,setLists]=useState(loadLists());
 const up=(next:Guardrail[])=>{setRows(next);saveGuardrails(next)};
 const patch=(i:number,p:Partial<Guardrail>)=>up(rows.map((r,k)=>k===i?{...r,...p}:r));
 const add=()=>{const id=String(Math.max(0,...rows.map(r=>+r.id||0))+1);up([...rows,{id,name:'New guardrail',priority:'50',status:'Active',type:GR_TYPES[0],action:GR_ACTIONS[0],keywords:''}])};
 const fileRef=useRef<HTMLInputElement>(null);
 const onUpload=async(f:File|undefined)=>{if(!f)return;const t=await f.text();const words=t.split(/[\r\n,;]+/).map(s=>s.trim()).filter(Boolean);const n={...lists,[chip==='Templates'?'Company lists':chip]:[...(lists[chip==='Templates'?'Company lists':chip]||[]),...words]};setLists(n);saveLists(n);if(chip==='Templates')setChip('Company lists')};
 const chips=lists['Company lists']?[...GR_CHIPS,'Company lists']:GR_CHIPS;
 return <>
  <Chips items={chips} value={chip} onPick={setChip}/>
  <div className="rx-note"><span>Built-in template library · customers add their own templates and lists on top</span><span>{rows.length} templates</span></div>
  <div className="rx-card"><div className="rx-bar"><span>{rows.length} of {rows.length} templates</span><div><button className="rx-btn rx-acc" type="button" onClick={add}>+ Add template</button><button className="rx-btn" type="button" onClick={()=>fileRef.current?.click()}>Upload company lists</button><input ref={fileRef} type="file" accept=".csv,.txt" hidden onChange={e=>{onUpload(e.target.files?.[0]);e.target.value=''}}/></div></div>
  {chip==='Templates'?<div className="rx-scroll"><table className="rx-t"><thead><tr><th>Rule ID</th><th>Guardrail Name</th><th>Priority</th><th>Status</th><th>Rule Type</th><th>Action</th><th>Enforced Keywords / Patterns</th></tr></thead><tbody>
   {rows.map((r,i)=><tr key={r.id}><td>{r.id}</td><td className="rx-b"><Edit value={r.name} onSave={v=>patch(i,{name:v})}/></td><td><Edit value={r.priority} onSave={v=>patch(i,{priority:v})}/></td>
   <td><button type="button" className={'rx-st '+(r.status==='Active'?'on':'off')} onClick={()=>patch(i,{status:r.status==='Active'?'Inactive':'Active'})}>{r.status}</button></td>
   <td><select className="rx-sel" aria-label="Rule type" value={r.type} onChange={e=>patch(i,{type:e.target.value})}>{GR_TYPES.map(t=><option key={t}>{t}</option>)}</select></td>
   <td><select className={'rx-sel rx-act '+ACT_CLS[r.action]} aria-label="Action" value={r.action} onChange={e=>patch(i,{action:e.target.value})}>{GR_ACTIONS.map(t=><option key={t}>{t}</option>)}</select></td>
   <td className="rx-mut"><Edit value={r.keywords} onSave={v=>patch(i,{keywords:v})} wide/></td></tr>)}</tbody></table></div>
  :<div className="rx-pad">{(lists[chip]||[]).length?<div className="rx-words">{lists[chip].map((w,i)=><span key={i}>{w}</span>)}</div>:<span className="rx-mut">No {chip} list loaded yet. Use Upload company lists (.csv or .txt, one word or phrase per line) to add one.</span>}</div>}
  </div>
  <Foot/>
 </>;
}

export function CostingTab(){
 const[chip,setChip]=useState('Box Build');
 const[data,setData]=useState(loadCosting());
 if(!costingEnabled())return <div className="rx-card rx-pad rx-mut">Costing is a Premium feature and is not enabled for this customer.</div>;
 const t=data[chip];
 const up=(rows:string[][])=>{const n={...data,[chip]:{...t,rows}};setData(n);saveCosting(n)};
 const setCell=(r:number,c:number,v:string)=>up(t.rows.map((x,i)=>i===r?x.map((y,j)=>j===c?v:y):x));
 return <>
  <Chips items={COST_AREAS} value={chip} onPick={setChip}/>
  <div className="rx-note"><span className="rx-warn">{COSTING_NOTE}</span><span>{COST_AREAS.length} process areas</span></div>
  <div className="rx-card"><div className="rx-bar"><span>{t.rows.length} of {t.rows.length} rules</span><div><button className="rx-btn rx-acc" type="button" disabled={!t.cols.length} onClick={()=>up([...t.rows,t.cols.map(()=>'')])}>+ Add rule</button></div></div>
  {t.cols.length?<div className="rx-scroll"><table className="rx-t"><thead><tr>{t.cols.map(c=><th key={c}>{c}</th>)}<th>Actions</th></tr></thead><tbody>
   {t.rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j} className={j===0?'rx-b':''}><Edit value={v} onSave={x=>setCell(i,j,x)}/></td>)}<td><button type="button" className="rx-link" onClick={()=>{const el=document.querySelectorAll('.rx-t tbody tr')[i]?.querySelector('.rx-ed') as HTMLElement|null;el?.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}))}}>Edit</button> <button type="button" className="rx-link rx-del" onClick={()=>{if(confirm('Delete this rule?'))up(t.rows.filter((_,k)=>k!==i))}}>Delete</button></td></tr>)}</tbody></table></div>
  :<div className="rx-pad rx-mut">The {chip} rule table has no columns loaded yet. It comes from the "Triode - Costing Rules Master Admin Tabs" sheet, which was not available when this screen was built.</div>}
  </div>
  <Foot/>
 </>;
}
