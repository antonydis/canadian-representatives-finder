import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import vm from "node:vm";
import {createRequire} from "node:module";
const require=createRequire(import.meta.url);
const {PDFDocument}=require("pdf-lib");
const context={TextEncoder,Date,PDFLib:{PDFDocument}};
context.window=context;
for(const name of ["preparation-i18n","preparation-pdf","preparation-annex-data","preparation-appendix"]){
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
