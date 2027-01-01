"use client";
import {useState} from "react";
import {Plus,Pencil,Check,Target,Archive,RotateCcw,Sunrise,Moon,Sparkles,Bike,Coins,CalendarDays} from "lucide-react";
export type Records=Record<string,any>;
type Save=(key:string,value:any)=>void;
type GoalType="Goal"|"Want"|"Need";
export type CustomGoal={id:string,title:string,type:GoalType,category:string,why:string,due:string,budget:string,funded:string,progress:number,notes:string,archived?:boolean};
const newGoal:Omit<CustomGoal,"id">={title:"",type:"Goal",category:"Personal",why:"",due:"",budget:"",funded:"",progress:0,notes:""};
const initialGoals:CustomGoal[]=[
 {...newGoal,id:"bike",title:"Buy a bike",type:"Want",category:"Lifestyle",why:"Explore new places, enjoy rides and live life fully."},
 {...newGoal,id:"gold",title:"Buy gold for marriage",type:"Want",category:"Family / Marriage",why:"Prepare for marriage and future family needs."}
];
const amt=(n:number)=>"₹"+n.toLocaleString("en-IN",{maximumFractionDigits:0});
export function getCustomGoals(data:Records):CustomGoal[]{
 const records=new Map(initialGoals.map(g=>[g.id,g]));
 Object.entries(data).forEach(([k,v])=>{if(k.startsWith("goal:custom-")&&v?.id)records.set(v.id,v)});
 return [...records.values()];
}
export function GoalPlanner({data,save,loaded}:{data:Records,save:Save,loaded:boolean}){
 const [draft,setDraft]=useState<CustomGoal|null>(null),[filter,setFilter]=useState("All"),[showArchived,setShowArchived]=useState(false);
 const goals=getCustomGoals(data),active=goals.filter(g=>!g.archived);
 const visible=goals.filter(g=>showArchived?g.archived:!g.archived).filter(g=>filter==="All"||g.type===filter);
 const edit=(g:CustomGoal)=>setDraft({...g});
 const field=(k:keyof CustomGoal,v:string|number)=>setDraft(d=>d?{...d,[k]:v}:d);
 const saveGoal=(g:CustomGoal)=>save("goal:custom-"+g.id,g);
 return <section className="card personal-planner">
 <div className="card-head"><div><h2>My flexible goals</h2><p className="muted">Dreams, wants & needs — on your own terms.</p></div><button className="primary small-button" disabled={!loaded} onClick={()=>edit({...newGoal,id:crypto.randomUUID()})}><Plus size={18}/> Add goal</button></div>
 <div className="planner-summary"><div><small>Active goals</small><b>{active.length}</b></div><div><small>Completed</small><b>{active.filter(g=>g.progress===100).length}</b></div><div><small>Wants / needs</small><b>{active.filter(g=>g.type==="Want").length} / {active.filter(g=>g.type==="Need").length}</b></div></div>
 {draft&&<form className="edit-panel" onSubmit={e=>{e.preventDefault();if(!draft.title.trim()||!loaded)return;saveGoal({...draft,title:draft.title.trim()});setDraft(null)}}>
 <div className="card-head"><h3>{goals.some(g=>g.id===draft.id)?"Edit goal":"Add a new goal"}</h3><button type="button" className="plain" onClick={()=>setDraft(null)}>Cancel</button></div>
 <label className="field">Goal title<input required maxLength={120} value={draft.title} placeholder="E.g. Buy a motorcycle" onChange={e=>field("title",e.target.value)}/></label>
 <div className="form-grid"><label className="field">Type<select value={draft.type} onChange={e=>field("type",e.target.value)}><option>Goal</option><option>Want</option><option>Need</option></select></label><label className="field">Category<input value={draft.category} onChange={e=>field("category",e.target.value)} placeholder="Career, family, lifestyle…"/></label></div>
 <label className="field">Why it matters<textarea rows={2} value={draft.why} onChange={e=>field("why",e.target.value)} placeholder="What will this bring to my life?"/></label>
 <div className="form-grid"><label className="field">Target date (optional)<input type="date" min="2027-01-01" max="2027-12-31" value={draft.due} onChange={e=>field("due",e.target.value)}/></label><label className="field">Estimated budget ₹ (optional)<input type="number" min="0" step="1" placeholder="Not decided" value={draft.budget} onChange={e=>field("budget",e.target.value)}/></label></div>
 <label className="field">Amount set aside ₹ (optional)<input type="number" min="0" step="1" placeholder="Not decided" value={draft.funded} onChange={e=>field("funded",e.target.value)}/><small className="muted">This is planning only; it does not change your savings ledger.</small></label>
 <label className="range"><span>Progress <b>{draft.progress}%</b></span><input type="range" min="0" max="100" step="5" value={draft.progress} onChange={e=>field("progress",Number(e.target.value))}/></label>
 <label className="field">Notes / next step<textarea rows={2} value={draft.notes} onChange={e=>field("notes",e.target.value)} placeholder="Research, next step, or change of plan…"/></label>
 <button className="primary" disabled={!loaded}><Check size={17}/> Save goal</button></form>}
 <div className="filter-row">{["All","Goal","Want","Need"].map(f=><button key={f} className={filter===f?"selected":""} onClick={()=>setFilter(f)}>{f==="All"?"All":f+"s"}</button>)}<button className={"archive-filter "+(showArchived?"selected":"")} onClick={()=>setShowArchived(!showArchived)}><Archive size={15}/>{showArchived?"Show active":"Archived"}</button></div>
 <div className="personal-grid">{visible.map(g=>{const Icon=g.id==="bike"?Bike:g.id==="gold"?Coins:Target;const budget=Number(g.budget),funded=Number(g.funded);return <article className="personal-goal" key={g.id}>
 <div className="goal-top"><span className={"goal-icon "+(g.type==="Want"?"gold":g.type==="Need"?"rose":"green")}><Icon size={22}/></span><span className={"type-label "+g.type.toLowerCase()}>{g.type}</span><button className="icon-button" aria-label={"Edit "+g.title} disabled={!loaded} onClick={()=>edit(g)}><Pencil size={17}/></button></div>
 <h3>{g.title}</h3><p className="muted">{g.category}{g.due?" · Due "+g.due:""}</p>{g.why&&<p className="goal-reason">{g.why}</p>}
 <div className="goal-progress-label"><span>{g.archived?"Archived":g.progress===100?"Completed":"Progress"}</span><b>{g.progress}%</b></div><div className="progress"><i style={{width:g.progress+"%"}}/></div>
 {(g.budget!==""||g.funded!=="")&&<div className="budget-box"><small>Set aside / target budget</small><b>{g.funded!==""?amt(funded):"—"} / {g.budget!==""?amt(budget):"Undecided"}</b>{budget>0&&<div className="progress"><i style={{width:Math.min(100,Math.max(0,funded/budget*100))+"%"}}/></div>}</div>}
 {g.notes&&<p className="goal-reason">{g.notes}</p>}
 <div className="goal-actions">{!g.archived&&<button className="secondary" disabled={!loaded} onClick={()=>saveGoal({...g,progress:g.progress===100?0:100})}>{g.progress===100?<RotateCcw size={15}/>:<Check size={15}/>} {g.progress===100?"Reopen":"Mark complete"}</button>}<button className="plain" disabled={!loaded} onClick={()=>{saveGoal({...g,archived:!g.archived});if(draft?.id===g.id)setDraft(null)}}>{g.archived?"Restore":"Archive"}</button></div>
 </article>})}</div>{!visible.length&&<p className="muted empty-state">No {showArchived?"archived ":""}{filter==="All"?"goals":filter.toLowerCase()+"s"} here. {showArchived?"":"Add one whenever you're ready."}</p>}
 </section>
}
export type AffirmationSettings={morning:string[],night:string[],morningEnabled:boolean,nightEnabled:boolean};
export const defaultAffirmations:AffirmationSettings={
 morningEnabled:true,nightEnabled:true,
 morning:["I am building the skills and confidence to create a global career.","I take care of my health through consistent, small actions.","I communicate with confidence, and every conversation helps me grow.","I create financial security through thoughtful choices and disciplined saving.","I make space for adventure, meaningful relationships and a life I enjoy.","I work towards my bike, gold and travel goals while protecting my financial security."],
 night:["I am proud of the progress I made today, however small.","I am worthy of a loving, respectful and meaningful partnership.","I care for my family while making room for my own dreams.","I release what I cannot control and prepare for a fresh start tomorrow."]
};
export function affirmSettings(data:Records):AffirmationSettings{return {...defaultAffirmations,...data["settings"]?.affirmations}}
export function AffirmationPanel({data,save,loaded,day,updateDay,compact=false,onOpen}:{data:Records,save:Save,loaded:boolean,day:any,updateDay:(patch:any)=>void,compact?:boolean,onOpen?:()=>void}){
 const settings=affirmSettings(data),[editing,setEditing]=useState(false),[draft,setDraft]=useState<AffirmationSettings|null>(null),[session,setSession]=useState<"morning"|"night">("morning");
 const enabled=(["morning","night"] as const).filter(s=>settings[s+"Enabled" as "morningEnabled"|"nightEnabled"]);
 const current=enabled.includes(session)?session:enabled[0],checks=day.affirmations||{};
 const done=enabled.filter(s=>checks[s]).length;
 const toggle=(s:"morning"|"night")=>updateDay({affirmations:{...checks,[s]:!checks[s]}});
 if(compact)return <section className="card affirm-preview"><div className="card-head"><div className="affirm-title"><span className="goal-icon gold"><Sparkles size={22}/></span><div><h2>Daily affirmations</h2><p className="muted">{done}/{enabled.length} sessions practiced</p></div></div><button className="secondary small-button" onClick={onOpen}>Open</button></div><div className="session-toggle-row">{enabled.map(s=><button disabled={!loaded} className={checks[s]?"session-toggle complete":"session-toggle"} key={s} onClick={()=>toggle(s)}>{s==="morning"?<Sunrise size={19}/>:<Moon size={19}/>}<span>{s==="morning"?"Morning":"Before sleep"}</span>{checks[s]?<Check size={19}/>:<span className="empty-check"/>}</button>)}</div>{enabled.length===0&&<p className="muted">No sessions enabled. Open affirmations to customize.</p>}</section>;
 return <><section className="card affirmation-card"><div className="card-head"><div><h2>Your affirmation ritual</h2><p className="muted">Slow down. Read each line intentionally. Focus on one action.</p></div><button className="secondary small-button" disabled={!loaded} onClick={()=>{setDraft({...settings,morning:[...settings.morning],night:[...settings.night]});setEditing(true)}}><Pencil size={16}/> Edit</button></div>
 {editing&&draft?<form className="edit-panel" onSubmit={e=>{e.preventDefault();save("settings",{...data.settings,affirmations:{...draft,morning:draft.morning.map(s=>s.trim()).filter(Boolean),night:draft.night.map(s=>s.trim()).filter(Boolean)}});setEditing(false);setDraft(null)}}>
 <h3>Customize your practice</h3><div className="schedule-choose"><label><input type="checkbox" checked={draft.morningEnabled} onChange={e=>setDraft({...draft,morningEnabled:e.target.checked})}/> Morning</label><label><input type="checkbox" checked={draft.nightEnabled} onChange={e=>setDraft({...draft,nightEnabled:e.target.checked})}/> Before sleep</label></div>
 {(["morning","night"] as const).map(s=><label className="field" key={s}>{s==="morning"?"Morning affirmations":"Night affirmations"} <small className="muted">One affirmation per line. Add, edit or delete any line.</small><textarea aria-label={s+" affirmations"} rows={6} value={draft[s].join("\n")} onChange={e=>setDraft({...draft,[s]:e.target.value.split("\n")})}/></label>)}
 <div className="edit-actions"><button className="primary" disabled={!loaded}><Check size={17}/> Save affirmations</button><button type="button" className="secondary" onClick={()=>setDraft({...defaultAffirmations,morning:[...defaultAffirmations.morning],night:[...defaultAffirmations.night]})}>Reset draft</button><button type="button" className="plain" onClick={()=>{setEditing(false);setDraft(null)}}>Cancel</button></div></form>:<>{enabled.length?<><div className="session-toggle-row">{enabled.map(s=><button className={"session-toggle "+(current===s?"active-session":"")} key={s} onClick={()=>setSession(s)}>{s==="morning"?<Sunrise size={20}/>:<Moon size={20}/>}<span>{s==="morning"?"Morning":"Before sleep"}</span>{checks[s]&&<Check size={18}/>}</button>)}</div><div className={"affirm-reading "+(current==="night"?"night-reading":"")}><div className="reading-head">{current==="morning"?<Sunrise size={25}/>:<Moon size={25}/>}<span>{current==="morning"?"Set your intention":"Release & reflect"}</span></div>{settings[current].length?settings[current].map((t,i)=><p key={i}>“{t}”</p>):<p>Nothing here yet. Add your own affirmations using Edit.</p>}</div><button className={checks[current]?"secondary":"primary"} disabled={!loaded} onClick={()=>toggle(current)}><Check size={18}/>{checks[current]?"Practiced — undo":"Mark session practiced"}</button></>:<p className="muted empty-state">Enable morning or night practice in Edit.</p>}</>}
 </section><section className="card"><h2>Make it a daily habit</h2><div className="ritual-grid"><div><Sunrise size={22}/><h3>Morning · 2–3 min</h3><p>Take a calm breath, read your affirmations, then choose one action for the day.</p></div><div><Moon size={22}/><h3>Before sleep · 2–3 min</h3><p>Reflect on a small win, read your affirmations, and let go of the day's stress.</p></div></div><p className="muted">These are reminders of your intentions, not guarantees. Progress comes from the actions you take.</p></section></>
}
export type Step={id:string,text:string};
export type PlanSettings={name:string,desc:string,steps:Step[]};
export function PlanEditor({value,onSave,onCancel,loaded}:{value:PlanSettings,onSave:(v:PlanSettings)=>void,onCancel:()=>void,loaded:boolean}){
 const [draft,setDraft]=useState<PlanSettings>({...value,steps:value.steps.map(s=>({...s}))});
 return <form className="edit-panel plan-editor" onSubmit={e=>{e.preventDefault();if(draft.name.trim())onSave({...draft,name:draft.name.trim(),steps:draft.steps.filter(s=>s.text.trim()).map(s=>({...s,text:s.text.trim()}))})}}>
 <label className="field">Goal name<input required value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
 <label className="field">Goal description<input value={draft.desc} onChange={e=>setDraft({...draft,desc:e.target.value})}/></label>
 <h3>Milestones</h3><p className="muted">Edit, add or remove milestones. Remaining checks keep their history.</p>
 {draft.steps.map((s,i)=><div className="step-edit" key={s.id}><input aria-label={"Milestone "+(i+1)} value={s.text} onChange={e=>setDraft({...draft,steps:draft.steps.map(a=>a.id===s.id?{...a,text:e.target.value}:a)})}/><button type="button" className="plain" aria-label={"Remove milestone "+(i+1)} onClick={()=>setDraft({...draft,steps:draft.steps.filter(a=>a.id!==s.id)})}>Remove</button></div>)}
 <button className="secondary" type="button" onClick={()=>setDraft({...draft,steps:[...draft.steps,{id:crypto.randomUUID(),text:""}]})}><Plus size={16}/> Add milestone</button>
 <div className="edit-actions"><button className="primary" disabled={!loaded}><Check size={17}/> Save changes</button><button className="plain" type="button" onClick={onCancel}>Cancel</button></div></form>
}
