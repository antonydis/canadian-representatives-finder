const assert=require("node:assert/strict");
const fs=require("node:fs");
global.window=global;
const nodes=new Map();
class E {
 constructor(){this.children=[];this.value="";this.handlers={};this.maxLength=100;this.attributes={};this.hidden=false;}
 set id(v){nodes.set(v,this);}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=items;}
 addEventListener(n,f){this.handlers[n]=f;}
 setAttribute(k,v){this.attributes[k]=v;}
 removeAttribute(k){delete this.attributes[k];}
 focus(){}
 scrollIntoView(){}
 remove(){}
 click(){this.handlers.click?.();}
}
global.document={createElement:()=>new E(),createTextNode:text=>text,getElementById:id=>{
 if(!nodes.has(id))nodes.set(id,new E());return nodes.get(id);
},body:new E()};
let output;
global.URL.createObjectURL=blob=>{output=blob;return "blob:test";};
global.URL.revokeObjectURL=()=>{};
global.setTimeout=()=>{};
require("../web/static/js/preparation-pdf.js");
require("../web/static/js/preparation.js");
(async()=>{
 const byId=id=>document.getElementById(id);
 assert.equal(byId("step-0").hidden,false);assert.equal(byId("step-1").hidden,true);
 byId("skip-location").click();assert.equal(byId("step-1").hidden,false);
 byId("next-1").click();assert.equal(byId("progress-2").attributes["aria-current"],"step");
 byId("contact1-0").value="Contact privé";
 byId("back-2").click();byId("next-1").click();assert.equal(byId("contact1-0").value,"Contact privé");
 byId("progress-0").click();
 byId("postal").value="H7N 1A1";byId("local-only").checked=true;
 global.confirm=()=>true;
 const candidate={name:"Hôpital A",address:"Adresse A",phone:"",source:"https://www.statcan.gc.ca/",distance_km:1.2};
 global.fetch=async (url,opts)=>{
  assert.equal(url,"/api/preparation/services");
  assert.deepEqual(JSON.parse(opts.body),{postal_code:"H7N1A1",local_only:true});
  return {ok:true,json:async()=>({location_status:"postal_centroid",candidates:{hospital:[candidate,{...candidate,name:"Hôpital B",distance_km:3}]},services:{}})};
 };
 await byId("lookup").handlers.submit({preventDefault(){}});
 assert.equal(byId("step-1").hidden,false);assert.equal(byId("hospital-choices").children.length,3);
 assert.equal(byId("hospital-0").value,"");byId("hospital-choices").value="0";byId("hospital-choices").handlers.change();
 assert.equal(byId("hospital-0").value,"Hôpital A");
 byId("hospital-0").value="Mon hôpital";byId("hospital-0").handlers.input();
 byId("change-location").click();await byId("lookup").handlers.submit({preventDefault(){}});
 assert.equal(byId("hospital-0").value,"Mon hôpital");
 byId("progress-4").click();assert.equal(byId("step-4").hidden,false);
 for(const id of ["print","mobile","blank"]){
  document.getElementById(id).click();
  const pdf=Buffer.from(await output.arrayBuffer());
  assert(pdf.toString().startsWith("%PDF-1.4"));
  assert(pdf.toString().includes("%%EOF"));
  const encoded=Buffer.from("Contact privé","latin1").toString("hex");
  assert.equal(pdf.toString().includes(encoded),id!=="blank");
  if(id==="blank")assert(pdf.toString().includes("/Count 2 "));
  if(process.env.PDF_TEST_OUTPUT)fs.writeFileSync(process.env.PDF_TEST_OUTPUT+"-"+id+".pdf",pdf);
 }
 console.log("PDF mobile, print, blank: OK");
})().catch(e=>{console.error(e);process.exitCode=1;});
