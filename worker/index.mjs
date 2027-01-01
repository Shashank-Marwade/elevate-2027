import {createRemoteJWKSet,jwtVerify} from "jose";
import {validateRecord,parseBackup,MAX_BACKUP_BYTES,MAX_RECORD_BYTES} from "./records.mjs";
const jwksCache=new Map();
const json=(value,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
export async function verifyOwner(request,env){
 // Origin-auth headers alone are NOT trusted. Validate signed Cloudflare Access JWT.
 const domain=env.ACCESS_TEAM_DOMAIN, audience=env.ACCESS_AUD, owner=env.OWNER_EMAIL;
 if(typeof domain!=="string"||!/^([a-z0-9-]+)\.cloudflareaccess\.com$/.test(domain)||domain.startsWith("REPLACE")||!audience||audience.startsWith("REPLACE")||!owner||owner.startsWith("REPLACE"))return null;
 const token=request.headers.get("Cf-Access-Jwt-Assertion");
 if(!token)return null;
 const issuer="https://"+domain;
 try{
  if(!jwksCache.has(issuer))jwksCache.set(issuer,createRemoteJWKSet(new URL(issuer+"/cdn-cgi/access/certs")));
  const {payload}=await jwtVerify(token,jwksCache.get(issuer),{issuer,audience,algorithms:["RS256"],requiredClaims:["exp","iat","email","sub"]});
  if(typeof payload.email!=="string"||payload.email.toLowerCase()!==owner.toLowerCase())return null;
  // Stable single owner, independent of the original ChatGPT ID.
  return "owner";
 }catch{return null}
}
function update(db,owner,key,value){
 return db.prepare("INSERT INTO life_records (user_id,key,value,updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id,key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at").bind(owner,key,JSON.stringify(value),new Date().toISOString());
}
async function readBody(req,max){
 const declared=Number(req.headers.get("content-length")||0);
 if(declared>max)throw new Error("Request too large.");
 if(!req.headers.get("content-type")?.startsWith("application/json"))throw new Error("JSON body required.");
 const reader=req.body?.getReader();
 if(!reader)throw new Error("Body required.");
 const chunks=[]; let bytes=0;
 while(true){const {value,done}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>max){await reader.cancel();throw new Error("Request too large.")}chunks.push(value)}
 const content=new Uint8Array(bytes);let offset=0;for(const chunk of chunks){content.set(chunk,offset);offset+=chunk.length}
 return JSON.parse(new TextDecoder().decode(content));
}
export async function handleApi(req,env,authenticate=verifyOwner){
 const path=new URL(req.url).pathname,method=req.method;
 const owner=await authenticate(req,env);
 if(!owner)return json({error:"Access denied. Sign in through Cloudflare Access using the configured owner account."},401);
 if(method!=="GET"&&req.headers.get("origin")!==new URL(req.url).origin)return json({error:"Invalid origin."},403);
 if(path==="/api/records"&&method==="GET"){
  const {results}=await env.DB.prepare("SELECT key,value FROM life_records WHERE user_id=?").bind(owner).all();
  return json(Object.fromEntries(results.map(r=>[r.key,JSON.parse(r.value)])));
 }
 if(path==="/api/records"&&method==="PUT"){
  let body;try{body=await readBody(req,MAX_RECORD_BYTES+1024)}catch(e){return json({error:"Invalid JSON or oversized record."},400)}
  if(!body||!validateRecord(body.key,body.value))return json({error:"Invalid record."},400);
  await update(env.DB,owner,body.key,body.value).run();return json({ok:true});
 }
 if(path==="/api/import"&&method==="POST"){
  let entries;try{entries=parseBackup(await readBody(req,MAX_BACKUP_BYTES))}catch(e){return json({error:e.message||"Invalid backup."},400)}
  // Preserve all pre-existing keys; imported entries fill missing records. Existing data is never overwritten.
  if(entries.length>25)return json({error:"Import at most 25 records per request."},400);
  const rows=entries.map(([key,value])=>env.DB.prepare("INSERT INTO life_records (user_id,key,value,updated_at) VALUES (?,?,?,?) ON CONFLICT(user_id,key) DO NOTHING").bind(owner,key,JSON.stringify(value),new Date().toISOString()));
  let inserted=0;
  // Keep batches small and restart-safe (existing records are skipped).
  for(let i=0;i<rows.length;i+=50){const result=await env.DB.batch(rows.slice(i,i+50));inserted+=result.reduce((sum,r)=>sum+Number(r.meta?.changes||0),0)}
  return json({ok:true,inserted,skipped:rows.length-inserted});
 }
 return json({error:"Not found."},404);
}
export default {
 async fetch(req,env){
  if(!new URL(req.url).pathname.startsWith("/api/")){
   if(!await verifyOwner(req,env))return new Response("Private app. Configure Cloudflare Access and sign in as the owner.",{status:401,headers:{"Cache-Control":"no-store"}});
   return env.ASSETS.fetch(req);
  }
  try{return await handleApi(req,env)}catch(e){console.error("Elevate API failure",e?.name);return json({error:"Server error. Try again."},500)}
 }
};
