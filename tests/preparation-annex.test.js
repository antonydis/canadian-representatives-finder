import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import vm from "node:vm";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const {PDFDocument}=require("pdf-lib");
const context={TextEncoder,Uint8Array,atob,Date,PDFLib:{PDFDocument}};
context.window=context;
for(const name of ["preparation-i18n","preparation-cjk","preparation-pdf","preparation-annex-data","preparation-appendix"]){
 vm.runInNewContext(readFileSync("dist/static/js/"+name+".js","utf8"),context);
}
const orig={fr:["00cf64b6c28aa448aef4ff7ac34b1291606d08a3d217048182f3b8b55a2bc0b4",3],en:["28c42e22a36410ce9162ac431c13d5281812b157a33c6496f75c17e59d7f0271",2]};
for(const lang of ["fr","en"])test("Official "+lang+" annex and localized route",async()=>{
 const [hash,count]=orig[lang],source=Buffer.from(context.PreparationAnnexes[lang],"base64");
 assert.equal(createHash("sha256").update(source).digest("hex"),hash);
 assert.equal((await PDFDocument.load(source)).getPageCount(),count);
 const group={title:context.PreparationI18n.t("Mes proches",lang),hint:"",rows:[{title:"Contact",fields:[{label:"Name",value:""}]}]};
 const personal=context.PlanPDF.build(Array(6).fill(group),[],lang);
 const merged=await context.PlanAppendix.merge(personal,lang);
 assert.equal((await PDFDocument.load(merged)).getPageCount(),2+count);
 const html=readFileSync("dist/"+lang+"/preparation/numerique/index.html","utf8");
 assert(html.includes('lang="'+lang+'-CA"'));
 assert(html.includes(lang==="en"?"My digital emergency plan":"Mon plan d’urgence numérique"));
 assert(html.includes("preparation-annex-data.js"));
});

const src=readFileSync("web/static/js/preparation.js","utf8");
const rawGroups=vm.runInNewContext(src.match(/const groups = (\[[\s\S]*?\n  \]);/)[1]);
const rawNumbers=vm.runInNewContext(src.match(/const numbers = (\[[\s\S]*?\n  \]);/)[1]);
for(const lang of ["es","pt","tl","zh"])test("Complete translated checklist and plan: "+lang,async()=>{
 const i=context.PreparationI18n,t=k=>i.t(k,lang);
 assert.deepEqual(Object.keys(i[lang]).sort(),Object.keys(i.en).sort());
 const html=readFileSync("dist/"+lang+"/preparation/numerique/index.html","utf8");
 assert(html.includes('lang="'+i.tags[lang]+'"'));
 assert(html.includes(t("Mon plan d’urgence numérique")));
 for(const l of Object.keys(i.languages))assert(html.includes('data-language="'+l+'"'));
 const source=Buffer.from(context.PreparationAnnexes[lang],"base64");
 assert.equal((await PDFDocument.load(source)).getPageCount(),2);
 const groups=rawGroups.map(g=>({title:t(g.title),hint:t(g.hint),rows:g.rows.filter(r=>r[0]!=="power").map(([id,title,...labels])=>({id,title:t(title),fields:labels.map(label=>({label:t(label),value:id==="hospital"&&label==="Nom"?"Hôpital de Saint-Eustache":lang==="zh"&&id==="contact1"&&label==="Nom"?"张伟":""}))}))}));
 const numbers=rawNumbers.map(r=>r.map(t));numbers.splice(5,0,["1 800 790-2424",t("Panne Hydro-Québec (pour ses clients)"),"pannes.hydroquebec.com"]);
 const personal=context.PlanPDF.build(groups,numbers,lang);
 const count=(await PDFDocument.load(personal)).getPageCount();
 assert(count>=2&&count<=3,"Personal page count: "+count);
 const merged=await context.PlanAppendix.merge(personal,lang);
 assert.equal((await PDFDocument.load(merged)).getPageCount(),count+2);
 if(process.env.PDF_TEST_OUTPUT){
   const {writeFileSync}=await import("node:fs");writeFileSync(process.env.PDF_TEST_OUTPUT+"-"+lang+".pdf",merged);
 }
});

test("English directory names are descriptive and preserve the exact official name",()=>{
 const display=vm.runInNewContext("("+src.match(/function displayName\(item,locale=lang\)\{[\s\S]*?\n  \}/)[0]+")");
 for(const [name,label] of [
  ["HÔPITAL DE SAINT-EUSTACHE","Saint-Eustache Hospital"],
  ["HÔPITAL GÉNÉRAL DU LAKESHORE","Lakeshore General Hospital"],
  ["Service de police de Laval, Comptoir ouest","Laval Police, West desk"]
 ]){
  assert.equal(display({name},"en"),label+" ("+name+")");
  for(const l of ["fr","es","pt","tl","zh"])assert.equal(display({name},l),name);
 }
 assert.equal(display({name:"CLSC DE L’OUEST-DE-L’ÎLE"},"en"),"CLSC DE L’OUEST-DE-L’ÎLE (local community services centre)");
});
