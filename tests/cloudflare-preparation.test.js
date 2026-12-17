import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import directory from "../src-worker/preparation.generated.json" with {type:"json"};
import {localCandidates,geocodePostal,distance,parseResponse,preparationServices} from "../src-worker/preparation.js";
import {powerCandidates} from "../src-worker/preparation-power.js";
import {preparationPlaces} from "../src-worker/preparation-places.js";
import worker from "../src-worker/index.js";
const postal="H7N1A1";
const request=(body)=>new Request("https://infocivic.ca/api/preparation/services",{method:"POST",headers:{"content-type":"application/json","CF-Connecting-IP":"192.0.2.1"},body:JSON.stringify(body)});
const source="https://www.quebec.ca/sante/hopital";
const validRow={type:"hospital",name:"Hôpital Exemple",address:"1 rue Exemple",phone:"514 555-1234",source,emergency_department:true};
const apiResponse=(row,url=source)=>({status:"completed",output:[{type:"web_search_call",status:"completed"},{type:"message",content:[{type:"output_text",text:JSON.stringify([row]),annotations:[{type:"url_citation",url}]}]}]});
test("directory: health candidates and police jurisdictions remain unverified",()=>{
 assert.equal(directory.hospital.length,120);assert.equal(directory.clsc.length,511);assert.ok(directory.police.length>250);
 assert.ok(directory.police.every(r=>!Object.hasOwn(r,"prenom")&&!Object.hasOwn(r,"nom")));
 const results=localCandidates(postal,directory);
 assert.ok(results.police.some(r=>r.name.includes("Laval")));
 assert.ok(results.police.every(r=>r.jurisdiction==="unknown"));
 for(const kind of ["hospital","clsc"])assert.ok(results[kind].every(r=>r.data_year===2026&&(kind==="hospital"?r.emergency_department==="listed":r.emergency_department==="unknown")));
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
 assert.equal(local.search_status,"local_only");assert.ok(local.candidates.police.length);assert.equal(local.services.radio,undefined);
 const privateData=await preparationServices(request({postal_code:postal,contact:"Confidential"}),{},directory,cannotFetch);
 assert.equal(privateData.status,400);
 assert.equal((await preparationServices(request({postal_code:"M5V1A1"}),{},directory,cannotFetch)).status,400);
});
test("AI cannot call API without key and both rate limit bindings; allowed request uses bounded web search",async()=>{
 let calls=0;const fakeFetch=async(url,opts)=>{calls++;assert.equal(url,"https://api.openai.com/v1/responses");const p=JSON.parse(opts.body);assert.equal(p.model,"gpt-6-luna");assert.equal(p.store,false);assert.equal(p.max_tool_calls,2);assert.deepEqual(p.tools,[{type:"web_search"}]);assert.equal(p.tool_choice,"required");assert.deepEqual(p.include,["web_search_call.action.sources"]);assert.equal(p.text.format.type,"json_schema");return Response.json(apiResponse(validRow));};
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
 assert.match(readFileSync("dist/preparation/numerique/index.html","utf8"),/Mon plan d’urgence numérique/);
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
 assert.ok(result.candidates.hospital.length<=2);assert.ok(result.candidates.clsc.every(x=>typeof x.distance_km==="number"));assert.ok(result.candidates.police.length<=2);assert.equal(result.candidates.power[0].name,"Hydro-Québec");
 const limited=await preparationServices(request({postal_code:postal,local_only:true}),{...env,PREP_GEO_USER_LIMIT:{limit:async()=>({success:false})}},directory,()=>{throw Error("no calls");});
 assert.equal((await limited.json()).location_status,"postal_sector");
});

test("private form data is absent and public search index is generated locally",()=>{
 const template=readFileSync("dist/preparation/numerique/index.html","utf8");
 assert.match(template,/preparation-directory.js/);
 for(const i of [1,3,4,5])assert.ok(!template.includes('id="group-'+i+'"'));
 assert.ok(!template.includes("—"));
 const script=readFileSync("dist/static/js/preparation-directory.js","utf8");
 const indexed=JSON.parse(script.slice("window.PreparationDirectory=".length,-1));
 assert.ok(indexed.hospital.length>0&&indexed.hospital.length<349);
 assert.ok(indexed.police.every(x=>Object.keys(x).every(k=>["name","address","postal_code","phone","source"].includes(k))));
});

test("Geoapify is opt-in and fails closed without a secret, strips unrelated result fields and retrieves only the selected phone",async()=>{
 const post=body=>new Request("https://infocivic.ca/api/preparation/places",{method:"POST",body:JSON.stringify(body)});
 const rate={limit:async()=>({success:true})},env={GEOAPIFY_API_KEY:"test-only",PREP_PLACES_USER_LIMIT:rate,PREP_PLACES_GLOBAL_LIMIT:rate};
 const id="a".repeat(56),fixture={name:"Bibliothèque",formatted:"1 rue Exemple, Laval, Québec",country_code:"ca",state:"Québec",result_type:"amenity",place_id:id,postcode:"H7N 1A1",lat:45,lon:-73,private_key:"not returned"};
 let calls=0;
 const fetcher=async url=>{
  calls++;const u=new URL(url);assert.equal(u.hostname,"api.geoapify.com");assert.equal(u.searchParams.get("apiKey"),"test-only");
  if(u.pathname.endsWith("autocomplete")){assert.equal(u.searchParams.get("text"),"Bibliothèque, Laval, Québec, Canada");return Response.json({results:[fixture,{...fixture,country_code:"us"}]});}
  assert.equal(u.searchParams.get("id"),id);assert.equal(u.searchParams.get("features"),"details");
  return Response.json({features:[{properties:{feature_type:"details",place_id:"b".repeat(56),contact:{phone:"514 555-0000"}}},{properties:{feature_type:"details",place_id:id,contact:{phone:"514 555-1234"}}}]});
 };
 assert.equal((await preparationPlaces(post({query:"Bibliothèque"}),{},fetcher)).status,503);
 assert.equal((await preparationPlaces(post({query:"Bibliothèque",medical:"private"}),env,fetcher)).status,400);
 assert.equal(calls,0);
 const search=await (await preparationPlaces(post({query:"Bibliothèque",city:"Laval"}),env,fetcher)).json();
 assert.equal(search.places.length,1);assert.equal(search.places[0].name,"Bibliothèque");assert.equal(search.places[0].phone,"");assert.ok(!Object.hasOwn(search.places[0],"private_key"));
 const detail=await(await preparationPlaces(post({place_id:id}),env,fetcher)).json();assert.equal(detail.phone,"514 555-1234");
 assert.equal(calls,2);
 const limited=await preparationPlaces(post({query:"Bibliothèque"}),{...env,PREP_PLACES_USER_LIMIT:{limit:async()=>({success:false})}},fetcher);assert.equal(limited.status,429);assert.equal(calls,2);
});

test("power providers use official city-level candidates and leave unknown cities blank",()=>{
 assert.equal(powerCandidates("Laval")[0].name,"Hydro-Québec");
 assert.equal(powerCandidates("Westmount")[0].phone,"514 989-5201");
 assert.deepEqual(powerCandidates("Saguenay").map(r=>r.name),["Hydro-Québec","Hydro-Jonquière"]);
 assert.equal(powerCandidates("Saint-Jean-Baptiste")[0].phone,"1 800 267-5583");
 assert.equal(powerCandidates("Rougemont").length,2);
 assert.equal(powerCandidates("").length,0);
 assert.ok(powerCandidates("Alma")[0].phone.includes("418 669-5155"));
 assert.ok(powerCandidates("Alma")[0].phone.includes("418 669-5060"));
});

test("current health lookup avoids unlisted hospitals and gives sourced Laval numbers without AI",async()=>{
 const rate={limit:async()=>({success:true})};
 const fetcher=async url=>{assert.match(url,/represent.opennorth.ca/);const pc=url.split("/")[4];return Response.json({code:pc,province:"QC",city:"Laval",centroid:{type:"Point",coordinates:[-73.73,45.60]}});};
 const env={PREP_GEO_USER_LIMIT:rate,PREP_GEO_GLOBAL_LIMIT:rate,PREP_USER_LIMIT:rate,PREP_GLOBAL_LIMIT:rate,OPENAI_API_KEY:"mock"};
 const d=await(await preparationServices(request({postal_code:postal,local_only:true}),env,directory,fetcher)).json();
 assert.equal(d.search_status,"local_only");
 assert.ok(d.candidates.hospital.every(r=>r.emergency_department==="listed"));
 assert.ok(d.candidates.hospital.some(r=>r.name.includes("CITÉ-DE-LA-SANTÉ")&&r.phone==="450 668-1010"));
 assert.equal(d.services.radio.frequency,"95,1 FM");
 assert.ok(d.candidates.police.every(r=>r.source.includes("laval.ca")));
});

test("known municipality excludes other towns and RCMP from police defaults; specialty-only CLSCs excluded",()=>{
 const d={hospital:[],clsc:[{name:"Maison de naissance",city:"Fermont",postal_code:"G0G1J0",latitude:52.8,longitude:-67.1},{name:"CLSC local",city:"Fermont",postal_code:"G0G1J0",latitude:52.81,longitude:-67.1}],police:[{name:"Police de Naskapis",city:"Kawawachikamach",postal_code:"G0G2Z0"},{name:"GRC, détachement",city:"Fermont",postal_code:"G0G1J0"},{name:"Sûreté du Québec",city:"Fermont",postal_code:"G0G1J0"}]};
 const r=localCandidates("G0G1J0",d,{city:"Fermont",center:[52.8,-67.1]});
 assert.deepEqual(r.police.map(x=>x.name),["Sûreté du Québec"]);
 assert.deepEqual(r.clsc.map(x=>x.name),["CLSC local"]);
});
