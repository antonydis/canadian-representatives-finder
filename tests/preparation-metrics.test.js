import test from "node:test";
import assert from "node:assert/strict";
import vm from "node:vm";
import {readFileSync} from "node:fs";
import {preparationMetrics} from "../src-worker/preparation-metrics.js";

const url="https://infocivic.ca/api/preparation/metrics";
const request=(data,headers={},method="POST",target=url)=>new Request(target,{method,headers:{origin:"https://infocivic.ca","content-type":"application/json",...headers},...(method==="POST"?{body:JSON.stringify(data)}:{})});
const setup=()=>{
 const rows=[],keys=[];
 return {rows,keys,env:{PREP_METRICS:{writeDataPoint:p=>rows.push(p)},PREP_METRICS_LIMIT:{limit:async p=>{keys.push(p);return {success:true};}}}};
};
test("metrics writes only whitelisted language and event, no identifying data",async()=>{
 const {rows,keys,env}=setup();
 const r=await preparationMetrics(request({event:"pdf_generated",lang:"zh"},{"cf-connecting-ip":"192.0.2.1","referer":"https://infocivic.ca/#postal=H7R4X5","cookie":"private=sample"}),env);
 assert.equal(r.status,204);
 assert.deepEqual(rows,[{indexes:["zh:pdf_generated"],blobs:["zh","pdf_generated"],doubles:[1]}]);
 assert.deepEqual(keys,[{key:"preparation"}]);
});
test("rejects malformed, unexpected, oversized or cross-origin events and honors privacy signals",async()=>{
 const {rows,env}=setup();
 for(const [req,status] of [
  [request({event:"pdf_click",lang:"es",postal:"H7R4X5"}),400],
  [request({event:"private name",lang:"fr"}),400],
  [request({event:"page_view",lang:"ru"}),400],
  [request({event:"page_view",lang:"x".repeat(500)}),400],
  [request({event:"page_view",lang:"tl"},{origin:"https://evil.example"}),403],
  [request({event:"page_view",lang:"fr"},{}, "POST",url+"?postal=H7R4X5"),403],
  [request({event:"page_view",lang:"fr"},{"sec-gpc":"1"}),204],
  [request({event:"page_view",lang:"fr"},{"dnt":"1"}),204],
  [request({},{},"GET"),405],
 ])assert.equal((await preparationMetrics(req,env)).status,status);
 assert.equal(rows.length,0);
});
test("analytics fails closed without binding and is limited independently from core APIs",async()=>{
 const req=()=>request({event:"page_view",lang:"en"});
 assert.equal((await preparationMetrics(req(),{})).status,503);
 const {rows,env}=setup();
 env.PREP_METRICS_LIMIT.limit=async()=>({success:false});
 assert.equal((await preparationMetrics(req(),env)).status,429);
 assert.equal(rows.length,0);
});
function browser({choice="yes",gpc=false,online=true,throwFetch=false}={}){
 const requests=[];
 const root={navigator:{globalPrivacyControl:gpc,onLine:online},localStorage:{getItem:()=>choice},
  fetch:(...args)=>{requests.push(args);return throwFetch?Promise.reject(new Error("offline")):Promise.resolve();}};
 vm.runInNewContext(readFileSync("web/static/js/preparation-metrics.js","utf8"),{window:root});
 return {requests,event:root.PreparationMetrics.event};
}
test("browser sends only two fixed fields with no cookies or referrer, deduplicates views",()=>{
 const {requests,event}=browser();
 event("page_view","es",true);event("page_view","es",true);event("page_view","en",true);event("pdf_click","en");event("pdf_click","en");
 assert.equal(requests.length,4);
 for(const [url,init] of requests){
  assert.equal(url,"/api/preparation/metrics");assert.equal(init.credentials,"omit");assert.equal(init.referrerPolicy,"no-referrer");
  assert.deepEqual(Object.keys(JSON.parse(init.body)).sort(),["event","lang"]);
 }
});
test("browser counts by default and honors opt-out, GPC and offline mode",()=>{
 const normal=browser({choice:null});normal.event("page_view","en",true);assert.equal(normal.requests.length,1);
 for(const flags of [{choice:"no"},{gpc:true},{online:false}]){
  const {requests,event}=browser(flags);event("pdf_click","en");assert.equal(requests.length,0);
 }
 const {event}=browser({throwFetch:true});assert.doesNotThrow(()=>event("pdf_generated","en"));
});
