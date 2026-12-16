import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import directory from "../src-worker/preparation.generated.json" with {type:"json"};
import {localCandidates,geocodePostal,distance,parseResponse,preparationServices} from "../src-worker/preparation.js";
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

test("full postal centroid ranks nearby facilities by Haversine distance even across postal sectors",async()=>{
 const fake=async(url)=>{assert.match(url,/postcodes\/H7N1A1\//);return Response.json({code:"H7N1A1",province:"QC",city:"Laval",centroid:{type:"Point",coordinates:[-73.7,45.5]}})};
 const loc=await geocodePostal(postal,fake);assert.deepEqual(loc,{center:[45.5,-73.7],city:"Laval"});
 const h=(name,lat,pc)=>({name,latitude:lat,longitude:-73.7,city:"Laval",postal_code:pc,source_type:"Hôpitaux"});
 const hospital=[h("Hôpital secteur",45.65,postal),h("Hôpital proche",45.51,"H7M1A1"),h("Hôpital deuxième",45.52,"H7L1A1"),h("Centre temporaire Days Inn",45.501,postal)];
 const police=[{name:"Poste de quartier A",city:"Laval",postal_code:"H7N1A2"},{name:"Poste de quartier B",city:"Laval",postal_code:"H7L1A2"}];
 const sample={hospital,clsc:[],police};
 const ranked=localCandidates(postal,sample,loc,new Map([["H7L1A2",[45.51,-73.7]]]));
 assert.deepEqual(ranked.hospital.map(x=>x.name),["Hôpital proche","Hôpital deuxième"]);
 assert.equal(ranked.hospital[0].distance_km,1.1);
 assert.equal(ranked.police[0].name,"Poste de quartier B");assert.equal(ranked.police[1].distance_km,null);
 assert.ok(Math.abs(distance([45.5,-73.7],[45.51,-73.7])-1.112)<0.01);
 assert.deepEqual(localCandidates(postal,sample).hospital.map(x=>[x.name,x.distance_km]),[["Hôpital secteur",null]]);
 assert.equal(await geocodePostal(postal,async()=>Response.json({code:"H7N1A2",province:"QC",centroid:{type:"Point",coordinates:[-73.7,45.5]}})),null);
});
test("optional local lookup geocodes postal code with bounded rate limits and retains manual fallback",async()=>{
 const rate={limit:async()=>({success:true})};
 let calls=0;
 const env={PREP_GEO_USER_LIMIT:rate,PREP_GEO_GLOBAL_LIMIT:rate};
 const fake=async(url)=>{calls++;assert.match(url,/^https:\/\/represent.opennorth.ca\/postcodes\//);const pc=url.split("/")[4];return Response.json({code:pc,province:"QC",city:"Laval",centroid:{type:"Point",coordinates:[-73.7,45.5]}});};
 const res=await preparationServices(request({postal_code:postal,local_only:true}),env,directory,fake);
 const result=await res.json();assert.equal(result.location_status,"postal_centroid");assert.ok(calls>=1&&calls<=5);
 assert.ok(result.candidates.hospital.length<=2);assert.ok(result.candidates.clsc.every(x=>typeof x.distance_km==="number"));assert.ok(result.candidates.police.length<=2);
 const limited=await preparationServices(request({postal_code:postal,local_only:true}),{...env,PREP_GEO_USER_LIMIT:{limit:async()=>({success:false})}},directory,()=>{throw Error("no calls");});
 assert.equal((await limited.json()).location_status,"postal_sector");
});
