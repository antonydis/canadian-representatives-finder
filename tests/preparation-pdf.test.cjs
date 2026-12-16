const assert=require("node:assert/strict");
const fs=require("node:fs");
global.window=global;
const nodes=new Map();
class E {
 constructor(){this.children=[];this.value="";this.handlers={};this.maxLength=100;this.attributes={};this.hidden=false;}
 set id(v){this._id=v;nodes.set(v,this);}
 get id(){return this._id;}
 append(...items){this.children.push(...items);}
 replaceChildren(...items){this.children=items;}
 addEventListener(n,f){const old=this.handlers[n];this.handlers[n]=old?(...args)=>{old(...args);return f(...args);}:f;}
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
const timers=new Map();let timerId=0;
global.setTimeout=(fn,delay)=>{const id=++timerId;timers.set(id,{fn,delay});return id;};
global.clearTimeout=id=>timers.delete(id);
async function flushSearches(){for(const [id,t] of [...timers])if(t.delay===750){timers.delete(id);await t.fn();}}

global.PreparationDirectory={hospital:[{name:"Hôpital B",address:"Adresse B",phone:"514 555-1234",source:"https://www.statcan.gc.ca/"}],clsc:[],police:[]};
require("../web/static/js/preparation-pdf.js");
require("../web/static/js/preparation.js");
(async()=>{
 const byId=id=>document.getElementById(id);
 assert.equal(byId("step-0").hidden,false);assert.equal(byId("step-1").hidden,true);
 byId("skip-location").click();assert.equal(byId("step-1").hidden,false);
 byId("next-1").click();assert.equal(byId("progress-2").attributes["aria-current"],"step");
 assert.equal(nodes.has("contact1-0"),false);assert.equal(nodes.has("medical-0"),false);assert.equal(nodes.has("bank1-0"),false);
 byId("meeting1-0").value="Lieu public";
 byId("back-2").click();byId("next-1").click();assert.equal(byId("meeting1-0").value,"Lieu public");
 byId("progress-0").click();
 byId("postal").value="H7N 1A1";byId("local-only").checked=true;
 global.confirm=()=>true;
 const candidate={name:"Hôpital A",address:"Adresse A",phone:"",source:"https://www.statcan.gc.ca/",distance_km:1.2};
 const requests=[];
 global.fetch=async (url,opts)=>{
  if(url==="/api/preparation/places"){
    const body=JSON.parse(opts.body);requests.push(body);
    if(body.place_id)return {ok:true,json:async()=>({phone:"514 555-4321"})};
    return {ok:true,json:async()=>({places:[{name:"Pharmacie Exemple",address:"123 rue Exemple, Laval",phone:"",place_id:"a".repeat(56),source:"https://www.geoapify.com/"}]})};
  }
  assert.equal(url,"/api/preparation/services");
  assert.deepEqual(JSON.parse(opts.body),{postal_code:"H7N1A1",local_only:true});
  return {ok:true,json:async()=>({location_status:"postal_centroid",places_enabled:true,city:"Laval",candidates:{hospital:[candidate,{...candidate,name:"Hôpital B",address:"Adresse B",phone:"514 555-1234",distance_km:3}]},services:{}})};
 };
 await byId("lookup").handlers.submit({preventDefault(){}});
 assert.equal(byId("step-1").hidden,false);assert.equal(byId("hospital-choices").children.length,3);
 assert.equal(byId("hospital-0").value,"Hôpital A");assert.equal(byId("hospital-choices").value,"0");
 byId("hospital-0").value="Hôp";byId("hospital-0").handlers.input();
 assert.equal(byId("hospital-0-list").children.length,2);
 byId("hospital-0-list").children[1].click();
 assert.equal(byId("hospital-1").value,"Adresse B");assert.equal(byId("hospital-2").value,"514 555-1234");
 assert.equal(requests.length,0);
 assert.equal(byId("places-control-1").hidden,false);
 byId("pharmacy-0").value="Pha";byId("pharmacy-0").handlers.input();
 byId("pharmacy-0").value="Pharmacie";byId("pharmacy-0").handlers.input();assert.equal(requests.length,0);
 await flushSearches();assert.deepEqual(requests,[{query:"Pharmacie",city:"Laval"}]);
 assert.equal(byId("pharmacy-0-list").children.length,1);
 byId("pharmacy-0-list").children[0].click();await Promise.resolve();await Promise.resolve();
 assert.equal(byId("pharmacy-0").value,"Pharmacie Exemple");assert.equal(byId("pharmacy-1").value,"123 rue Exemple, Laval");assert.equal(byId("pharmacy-2").value,"514 555-4321");
 assert.equal(requests.length,2);
 // Address fields support the same search, with accessible keyboard selection.
 byId("pharmacy-1").value="123 rue";byId("pharmacy-1").handlers.input();await flushSearches();
 assert.equal(requests[2].query,"123 rue");
 byId("pharmacy-1").handlers.keydown({key:"ArrowDown",preventDefault(){}});
 assert.equal(byId("pharmacy-1").attributes["aria-activedescendant"],"pharmacy-1-option-0");
 byId("pharmacy-1").handlers.keydown({key:"Enter",preventDefault(){}});
 assert.equal(byId("pharmacy-1").value,"123 rue Exemple, Laval");await Promise.resolve();await Promise.resolve();
 // The synchronized switch prevents sending private text, and cancels pending requests.
 byId("meeting1-1").value="Lieu avant désactivation";byId("meeting1-1").handlers.input();
 byId("places-enabled-1").checked=false;byId("places-enabled-1").handlers.change();
 assert.equal(byId("places-enabled-2").checked,false);
 const sent=requests.length;
 byId("meeting1-1").value="Adresse privée";byId("meeting1-1").handlers.input();await flushSearches();
 assert.equal(requests.length,sent);
 byId("meeting1-1").value="";
 
 byId("hospital-0").value="Mon hôpital";byId("hospital-0").handlers.input();
 byId("change-location").click();await byId("lookup").handlers.submit({preventDefault(){}});
 assert.equal(byId("hospital-0").value,"Mon hôpital");
 byId("progress-3").click();assert.equal(byId("step-3").hidden,false);
 for(const id of ["print","mobile","blank"]){
  document.getElementById(id).click();
  const pdf=Buffer.from(await output.arrayBuffer());
  assert(pdf.toString().startsWith("%PDF-1.4"));
  assert(pdf.toString().includes("%%EOF"));
  const encoded=Buffer.from("Lieu public","latin1").toString("hex");
  assert.equal(pdf.toString().includes(encoded),id!=="blank");
  if(id==="blank")assert(pdf.toString().includes("/Count 2 "));
  assert(pdf.toString().includes(Buffer.from("Proche 1","latin1").toString("hex")));
  if(process.env.PDF_TEST_OUTPUT)fs.writeFileSync(process.env.PDF_TEST_OUTPUT+"-"+id+".pdf",pdf);
 }
 console.log("PDF mobile, print, blank: OK");
})().catch(e=>{console.error(e);process.exitCode=1;});
