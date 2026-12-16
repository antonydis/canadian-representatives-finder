import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import directory from "../src-worker/preparation.generated.json" with {type:"json"};
import {localCandidates,parseResponse,preparationServices} from "../src-worker/preparation.js";
import worker from "../src-worker/index.js";
const postal="H7N1A1";
const request=(body)=>new Request("https://infocivic.ca/api/preparation/services",{method:"POST",headers:{"content-type":"application/json","CF-Connecting-IP":"192.0.2.1"},body:JSON.stringify(body)});
const source="https://www.quebec.ca/sante/hopital";
const validRow={type:"hospital",name:"Hôpital Exemple",address:"1 rue Exemple",phone:"514 555-1234",source,emergency_department:true};
const apiResponse=(row,url=source)=>({status:"completed",output:[{type:"web_search_call",status:"completed"},{type:"message",content:[{type:"output_text",text:JSON.stringify([row]),annotations:[{type:"url_citation",url}]}]}]});
test("directory: health candidates and police jurisdictions remain unverified",()=>{
 assert.equal(directory.hospital.length,349);assert.equal(directory.clsc.length,464);assert.equal(directory.police.length,268);
 assert.ok(directory.police.every(r=>!Object.hasOwn(r,"prenom")&&!Object.hasOwn(r,"nom")));
 const results=localCandidates(postal,directory);
 assert.ok(results.police.some(r=>r.name.includes("Laval")));
 assert.ok(results.police.every(r=>r.jurisdiction==="unknown"));
 for(const kind of ["hospital","clsc"])assert.ok(results[kind].every(r=>r.data_year===2020&&r.emergency_department==="unknown"&&!r.phone));
 assert.deepEqual(localCandidates("Z9Z9Z9",directory),{hospital:[],clsc:[],police:[]});
});
test("AI accepts exact URL citation from official health source and confirmed emergency only",()=>{
 assert.equal(parseResponse(apiResponse(validRow)).hospital.verification,"review_required");
 assert.deepEqual(parseResponse(apiResponse({...validRow,emergency_department:false})),{});
 assert.deepEqual(parseResponse(apiResponse(validRow,"https://other.example/")), {});
 assert.deepEqual(parseResponse(apiResponse({...validRow,source:"https://other.example/"},"https://other.example/")), {});
 assert.deepEqual(parseResponse({status:"completed",output:[]}),{});
});
test("manual/local route works without OpenAI and never sends private plan fields",async()=>{
 const cannotFetch=()=>{throw Error("no network expected");};
 const res=await preparationServices(request({postal_code:postal,local_only:true}),{},directory,cannotFetch);
 const local=await res.json();
 assert.equal(local.search_status,"local_only");assert.ok(local.candidates.police.length);assert.deepEqual(local.services,{});
 const privateData=await preparationServices(request({postal_code:postal,contact:"Confidential"}),{},directory,cannotFetch);
 assert.equal(privateData.status,400);
 assert.equal((await preparationServices(request({postal_code:"M5V1A1"}),{},directory,cannotFetch)).status,400);
});
test("AI cannot call API without key and both rate limit bindings; allowed request uses bounded web search",async()=>{
 let calls=0;const fakeFetch=async(url,opts)=>{calls++;assert.equal(url,"https://api.openai.com/v1/responses");const p=JSON.parse(opts.body);assert.equal(p.model,"gpt-6-luna");assert.equal(p.store,false);assert.equal(p.max_tool_calls,3);assert.deepEqual(p.tools,[{type:"web_search"}]);assert.equal(p.tool_choice,"required");assert.deepEqual(p.include,["web_search_call.action.sources"]);assert.equal(p.text.format.type,"json_schema");return Response.json(apiResponse(validRow));};
 const rate={limit:async()=>({success:true})};
 const rejected={limit:async()=>({success:false})};
 const res=await preparationServices(request({postal_code:postal}),{OPENAI_API_KEY:"test"},directory,fakeFetch);
 assert.equal((await res.json()).search_status,"lookup_unavailable");
 const capped=await preparationServices(request({postal_code:postal}),{OPENAI_API_KEY:"test",PREP_USER_LIMIT:rejected,PREP_GLOBAL_LIMIT:rate},directory,fakeFetch);
 assert.equal((await capped.json()).search_status,"lookup_unavailable");assert.equal(calls,0);
 const allowed=await preparationServices(request({postal_code:postal}),{OPENAI_API_KEY:"test",PREP_USER_LIMIT:rate,PREP_GLOBAL_LIMIT:rate},directory,fakeFetch);
 assert.equal((await allowed.json()).services.hospital.name,"Hôpital Exemple");assert.equal(calls,1);
});
test("Worker routes and static build are wired without altering other routes",async()=>{
 const res=await worker.fetch(new Request("https://infocivic.ca/api/preparation/services",{method:"POST",body:JSON.stringify({postal_code:postal,local_only:true})}),{});
 assert.equal((await res.json()).search_status,"local_only");
 const redirect=await worker.fetch(new Request("https://infocivic.ca/preparation"),{});
 assert.equal(redirect.headers.get("location"),"https://infocivic.ca/preparation/numerique/");
 assert.match(readFileSync("dist/preparation/numerique/index.html","utf8"),/Crises numériques/);
 const health=await worker.fetch(new Request("https://infocivic.ca/api/health"),{});
 assert.equal((await health.json()).platform,"cloudflare");
});

test("structured result accepts only exact returned web source metadata, never an invented URL",()=>{
 const res={status:"completed",output:[
  {type:"web_search_call",status:"completed",action:{sources:[{type:"url",url:source}]}},
  {type:"message",content:[{type:"output_text",text:JSON.stringify({services:[validRow]}),annotations:[]}]}
 ]};
 assert.equal(parseResponse(res).hospital.verification,"review_required");
 res.output[0].action.sources=[];
 assert.deepEqual(parseResponse(res),{});
});
