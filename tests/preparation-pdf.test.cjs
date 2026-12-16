const assert=require("node:assert/strict");
const fs=require("node:fs");
global.window=global;
const nodes=new Map();
class E {
 constructor(){this.children=[];this.value="";this.handlers={};this.maxLength=100;}
 set id(v){nodes.set(v,this);}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=items;}
 addEventListener(n,f){this.handlers[n]=f;}
 remove(){}
 click(){this.handlers.click?.();}
}
global.document={createElement:()=>new E(),getElementById:id=>{
 if(!nodes.has(id))nodes.set(id,new E());return nodes.get(id);
},body:new E()};
let output;
global.URL.createObjectURL=blob=>{output=blob;return "blob:test";};
global.URL.revokeObjectURL=()=>{};
global.setTimeout=()=>{};
require("../web/static/js/preparation-pdf.js");
require("../web/static/js/preparation.js");
(async()=>{
 document.getElementById("contact1-0").value="Contact privé";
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
