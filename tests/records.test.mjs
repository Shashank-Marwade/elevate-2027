import {test} from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import fs from "node:fs";
import {generateKeyPair,exportJWK,SignJWT} from "jose";
import {parseBackup,validateRecord} from "../worker/records.mjs";
import {handleApi,verifyOwner} from "../worker/index.mjs";
function fakeDB(){
 const sqlite=new DatabaseSync(":memory:");
 sqlite.exec(fs.readFileSync(new URL("../migrations/0001_records.sql",import.meta.url),"utf8"));
 return {prepare(sql){return {bind(...args){return {all:async()=>({results:sqlite.prepare(sql).all(...args)}),run:async()=>({meta:{changes:Number(sqlite.prepare(sql).run(...args).changes)}})}}}},batch:async statements=>{let result=[];sqlite.exec("BEGIN");try{for(const statement of statements)result.push(await statement.run());sqlite.exec("COMMIT");return result}catch(e){sqlite.exec("ROLLBACK");throw e}}};
}
const origin="https://elevate.example";
const req=(path,method="GET",body,extra={})=>new Request(origin+path,{method,headers:{origin,"Content-Type":"application/json",...extra},...(body===undefined?{}:{body:JSON.stringify(body)})});
test("legacy export validation, invalid dates and key formats",()=>{
 const backup={"day:2027-01-01":{habits:{move:true},notes:"first day",affirmations:{morning:true}},"goal:custom-bike":{id:"bike",title:"Bike",type:"Want",progress:25},"settings":{monthlyFocus:Array(12).fill("focus"),affirmations:{morning:["a"],night:["b"],morningEnabled:true,nightEnabled:false}}};
 assert.equal(parseBackup(backup).length,3);
 assert.equal(validateRecord("day:2027-02-30",{}),false);
 assert.equal(validateRecord("goal:custom-bike",{id:"bad",title:"Bike",type:"Want",progress:25}),false);
 assert.throws(()=>parseBackup({"__invalid__":{}}));
 assert.throws(()=>parseBackup({"settings":{affirmations:{morning:[5]}}}));
});
test("API rejects unauthenticated and cross-origin operations",async()=>{
 const env={DB:fakeDB()};
 assert.equal((await handleApi(req("/api/records"),env,async()=>null)).status,401);
 assert.equal((await handleApi(req("/api/records","PUT",{key:"day:2027-01-01",value:{}},{origin:"https://evil.example"}),env,async()=>"owner")).status,403);
 assert.equal((await handleApi(req("/api/records","PUT",{key:"bad",value:{}}),env,async()=>"owner")).status,400);
});
test("D1-style storage saves, reads and imports non-destructively",async()=>{
 const env={DB:fakeDB()},auth=async()=>"owner";
 const original={habits:{move:true},notes:"keep this"};
 assert.equal((await handleApi(req("/api/records","PUT",{key:"day:2027-01-01",value:original}),env,auth)).status,200);
 const backup={"day:2027-01-01":{notes:"do not overwrite"},"day:2027-01-02":{notes:"new day"},"goal:custom-bike":{id:"bike",title:"Bike",type:"Want",progress:25}};
 const imp=await handleApi(req("/api/import","POST",backup),env,auth);
 assert.deepEqual(await imp.json(),{ok:true,inserted:2,skipped:1});
 const records=await (await handleApi(req("/api/records"),env,auth)).json();
 assert.deepEqual(records["day:2027-01-01"],original);
 assert.equal(records["goal:custom-bike"].title,"Bike");
 const repeat=await (await handleApi(req("/api/import","POST",backup),env,auth)).json();
 assert.equal(repeat.inserted,0);
 assert.equal(repeat.skipped,3);
 const unrelated=await (await handleApi(req("/api/records"),env,async()=>"another-owner")).json();
 assert.deepEqual(unrelated,{});
});
test("Cloudflare Access authentication validates signature, claims and owner",async()=>{
 const {privateKey,publicKey}=await generateKeyPair("RS256");
 const jwk=await exportJWK(publicKey);jwk.kid="test";jwk.alg="RS256";jwk.use="sig";
 const env={ACCESS_TEAM_DOMAIN:"test-elevate.cloudflareaccess.com",ACCESS_AUD:"test-audience",OWNER_EMAIL:"owner@example.test"};
 const issuer="https://"+env.ACCESS_TEAM_DOMAIN;
 const originalFetch=globalThis.fetch;
 globalThis.fetch=async input=>{assert.equal(String(input),issuer+"/cdn-cgi/access/certs");return Response.json({keys:[jwk]})};
 try{
  const sign=(email,aud="test-audience",exp="5m")=>new SignJWT({email}).setProtectedHeader({alg:"RS256",kid:"test"}).setIssuer(issuer).setAudience(aud).setSubject("test-sub").setIssuedAt().setExpirationTime(exp).sign(privateKey);
  const token=await sign(env.OWNER_EMAIL);
  assert.equal(await verifyOwner(req("/api/records","GET",undefined,{"Cf-Access-Jwt-Assertion":token}),env),"owner");
  assert.equal(await verifyOwner(req("/api/records","GET",undefined,{"Cf-Access-Authenticated-User-Email":env.OWNER_EMAIL}),env),null);
  for(const t of [await sign("intruder@example.test"),await sign(env.OWNER_EMAIL,"wrong"),await sign(env.OWNER_EMAIL,"-1m"),token.slice(0,-12)+"xxxxxxxxxxxx"])assert.equal(await verifyOwner(req("/api/records","GET",undefined,{"Cf-Access-Jwt-Assertion":t}),env),null);
 } finally{globalThis.fetch=originalFetch}
});
