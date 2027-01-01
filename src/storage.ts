const LOCAL=import.meta.env.DEV||import.meta.env.MODE==="localonly";
const KEY="elevate-2027-independent-v1";
export type Records=Record<string,any>;
export const localOnly=LOCAL;
function localRead():Records{
 const raw=localStorage.getItem(KEY);
 return raw?JSON.parse(raw):{};
}
async function request(path:string,options?:RequestInit){
 const r=await fetch(path,{...options,cache:"no-store"});
 if(!r.ok){
  let message="Cannot connect to your private records.";
  try{const b=await r.json();if(typeof b.error==="string")message=b.error}catch{}
  throw new Error(message);
 }
 return r.json();
}
export async function loadRecords():Promise<Records>{return LOCAL?localRead():request("/api/records")}
export async function saveRecord(key:string,value:any){
 if(LOCAL){const data=localRead();localStorage.setItem(KEY,JSON.stringify({...data,[key]:value}));return}
 await request("/api/records",{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify({key,value})})
}
export async function importRecords(data:Records):Promise<{inserted:number,skipped:number}>{
 if(LOCAL){const current=localRead();let inserted=0;for(const [key,value] of Object.entries(data)){if(!Object.hasOwn(current,key)){current[key]=value;inserted++}}localStorage.setItem(KEY,JSON.stringify(current));return {inserted,skipped:Object.keys(data).length-inserted}}
 let inserted=0,skipped=0;const entries=Object.entries(data);
 for(let i=0;i<entries.length;i+=25){const r=await request("/api/import",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(Object.fromEntries(entries.slice(i,i+25)))});inserted+=Number(r.inserted);skipped+=Number(r.skipped)}
 return {inserted,skipped}
}
