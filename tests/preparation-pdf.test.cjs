const assert=require("node:assert/strict");
const fs=require("node:fs");
global.window=global;
global.location={origin:"https://infocivic.ca",hash:"#postal=h7n1a1",search:""};
let replacedUrl="",submitted=0,sharedUrl="";
global.history={replaceState:(_state,_title,url)=>{replacedUrl=url;}};
Object.defineProperty(global,"navigator",{configurable:true,value:{clipboard:{writeText:async url=>{sharedUrl=url;}}}});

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
 click(){return this.handlers.click?.();}
 requestSubmit(){submitted++;}
 select(){}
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

global.PreparationDirectory={hospital:[{name:"Hôpital B",address:"Adresse B",phone:"514 555-1234",source:"https://www.statcan.gc.ca/"}],clsc:[{name:"CLSC de Latulipe",address:"5 rue du Carrefour Nord",source:"https://www.statcan.gc.ca/"}],police:[]};
require("../web/static/js/preparation-pdf.js");
require("../web/static/js/preparation.js");
(async()=>{
 const byId=id=>document.getElementById(id);
 assert.equal(submitted,1);assert.equal(byId("postal").value,"H7N 1A1");assert.equal(replacedUrl,"https://infocivic.ca/preparation/numerique/#postal=H7N1A1");
 assert.equal(byId("step-0").hidden,false);assert.equal(byId("step-1").hidden,true);
 byId("skip-location").click();assert.equal(byId("step-1").hidden,false);
 byId("next-1").click();assert.equal(byId("progress-2").attributes["aria-current"],"step");
 assert.equal(nodes.has("contact1-0"),false);assert.equal(nodes.has("medical-0"),false);assert.equal(nodes.has("bank1-0"),false);
 // The same Letter PDF is available when all fields are left blank.
 byId("progress-4").click();byId("print").click();
 const blank=Buffer.from(await output.arrayBuffer());
 assert(blank.toString().includes("/Count 2 "));
 if(process.env.PDF_TEST_OUTPUT)fs.writeFileSync(process.env.PDF_TEST_OUTPUT+"-blank.pdf",blank);
 byId("progress-2").click();
 byId("meeting1-0").value="Lieu public";
 byId("back-2").click();byId("next-1").click();assert.equal(byId("meeting1-0").value,"Lieu public");
 byId("progress-0").click();
 byId("postal").value="H7N 1A1";
 global.confirm=()=>true;
 const candidate={name:"Hôpital A",address:"Adresse A",phone:"",source:"https://www.statcan.gc.ca/",distance_km:1.2};
 const requests=[];
 global.fetch=async (url,opts)=>{
  if(url==="/api/preparation/places"){
    const body=JSON.parse(opts.body);requests.push(body);
    if(body.place_id)return {ok:true,json:async()=>({phone:"514 555-4321"})};
    if(body.query==="Carrefour")return {ok:true,json:async()=>({places:[{name:"Carrefour Laval",address:"3035 boulevard le Carrefour, Laval",phone:"",place_id:"b".repeat(56),source:"https://www.geoapify.com/"}]})};
    if(body.query==="Lieu personnalisé")return {ok:true,json:async()=>({places:[]})};
    return {ok:true,json:async()=>({places:[{name:"Pharmacie Exemple",address:"123 rue Exemple, Laval",phone:"",place_id:"a".repeat(56),source:"https://www.geoapify.com/"}]})};
  }
  assert.equal(url,"/api/preparation/services");
  assert.deepEqual(JSON.parse(opts.body),{postal_code:"H7N1A1",local_only:true});
  return {ok:true,json:async()=>({location_status:"postal_centroid",places_enabled:true,city:"Laval",candidates:{hospital:[candidate,{...candidate,name:"Hôpital B",address:"Adresse B",phone:"514 555-1234",distance_km:3}],power:[{name:"Hydro-Québec",phone:"1 800 790-2424",source:"https://pannes.hydroquebec.com/pannes/en-cas-de-panne/"}]},services:{}})};
 };
 await byId("lookup").handlers.submit({preventDefault(){}});
 assert.equal(byId("step-1").hidden,false);assert.equal(byId("hospital-choices").children.length,3);
 assert.equal(byId("share-postal").hidden,false);
 assert.equal(byId("mobile-progress").textContent,"Étape 2 sur 5 : Services");
 await byId("share-postal").click();assert.equal(sharedUrl,"https://infocivic.ca/preparation/numerique/#postal=H7N1A1");
 assert.equal(byId("share-status").textContent,"Lien copié.");
 global.navigator.share=async()=>{const e=new Error();e.name="AbortError";throw e;};
 sharedUrl="";await byId("share-postal").click();assert.equal(sharedUrl,"");
 delete global.navigator.share;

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
 // Meeting places never search hospital/CLSC/police lists; user entries survive without selecting a result.
 byId("next-1").click();
 byId("meeting1-0").value="Carrefour";byId("meeting1-0").handlers.input();
 assert.equal(byId("meeting1-0-list").children.length,0);
 await flushSearches();
 assert.equal(byId("meeting1-0-list").children.length,1);
 assert.equal(byId("meeting1-0-list").children[0].children[0].textContent,"Carrefour Laval");
 byId("meeting1-0-list").children[0].click();
 assert.equal(byId("meeting1-1").value,"3035 boulevard le Carrefour, Laval");
 byId("meeting2-0").value="Lieu personnalisé";byId("meeting2-0").handlers.input();await flushSearches();
 assert.equal(byId("meeting2-0").value,"Lieu personnalisé");
 assert.equal(byId("meeting2-0-list").children.length,0);
 assert.equal(nodes.has("municipality-0"),false);
 byId("meeting1-0").value="Lieu public";byId("meeting1-0").handlers.input();
 // The synchronized switch prevents sending private text, and cancels pending requests.
 byId("meeting1-1").value="Lieu avant désactivation";byId("meeting1-1").handlers.input();
 byId("places-enabled-2").click();
 assert.equal(byId("places-enabled-1").attributes["aria-pressed"],"true");
 const sent=requests.length;
 byId("meeting1-1").value="Adresse privée";byId("meeting1-1").handlers.input();await flushSearches();
 assert.equal(requests.length,sent);
 byId("meeting1-1").value="";
 
 byId("progress-1").click();
 byId("hospital-0").value="Mon hôpital";byId("hospital-0").handlers.input();
 byId("change-location").click();await byId("lookup").handlers.submit({preventDefault(){}});
 assert.equal(byId("hospital-0").value,"Mon hôpital");
 byId("progress-3").click();assert.equal(byId("step-3").hidden,false);
 assert.equal(byId("power-0").value,"Hydro-Québec");assert.equal(byId("power-1").value,"1 800 790-2424");
 const preview=byId("manual-preview");
 const previewText=node=>[node.textContent||"",...node.children.map(previewText)].join(" ");
 assert.equal(preview.children.length,2);
 for(const label of ["Mes proches","Proche 3","Contact hors région","Lieu public","Lieu personnalisé","Finances et fournisseurs","Deuxième banque ou caisse (facultatif)","Comment rester en contact","Besoins médicaux","Médicaments / dose / consignes"])assert(previewText(preview).includes(label));
 const blankLine=preview.children[0].children[0].children[1].children[1].children[1];
 assert.equal(blankLine.className,"paper-field-value");assert(!blankLine.textContent);
 assert.equal(nodes.has("medical-0"),false);assert.equal(nodes.has("paper-0"),false);assert.equal(nodes.has("offline-0"),false);
 // Optional local editing: no data or searches leave the page; medical information stays on paper.
 assert.equal(nodes.has("manual-contact1-0"),false);
 const beforeEdit=requests.length;
 byId("manual-edit").click();
 assert.equal(byId("manual-edit").attributes["aria-expanded"],"true");
 assert.equal(nodes.has("manual-medical-0"),false);
 assert.equal(nodes.has("manual-care-0"),false);
 byId("manual-contact1-0").value="Contact Exemple";byId("manual-contact1-0").handlers.input();
 byId("manual-bank1-0").value="Banque Exemple";byId("manual-bank1-0").handlers.input();
 await flushSearches();assert.equal(requests.length,beforeEdit);
 byId("manual-edit").click();assert(previewText(preview).includes("Contact Exemple"));
 byId("progress-4").click();byId("print").click();
 const edited=Buffer.from(await output.arrayBuffer()).toString();
 assert(edited.includes(Buffer.from("Contact Exemple","latin1").toString("hex")));
 assert(edited.includes(Buffer.from("Banque Exemple","latin1").toString("hex")));
 await byId("share-postal").click();assert.equal(sharedUrl,"https://infocivic.ca/preparation/numerique/#postal=H7N1A1");
 byId("progress-3").click();byId("manual-clear").click();
 assert(!previewText(preview).includes("Contact Exemple"));
 assert(!previewText(preview).includes("Hydro-Québec"));
 assert.equal(requests.length,beforeEdit);
 byId("next-3").click();assert.equal(byId("step-4").hidden,false);
 byId("print").click();
 const pdf=Buffer.from(await output.arrayBuffer());
 assert(pdf.toString().startsWith("%PDF-1.4"));
 assert(pdf.toString().includes("%%EOF"));
 assert(pdf.toString().includes("/Count 2 "));
 for(const value of ["Lieu public","Lieu personnalisé","Proche 1","Infocivic","Hydro-Québec","Besoins médicaux","Quel numéro appeler ?"]){
  assert(pdf.toString().includes(Buffer.from(value,"latin1").toString("hex")));
 }
 for(const value of ["Information municipale","Mes réflexes en cas de crise","Documents essentiels","Sauvegardes hors ligne"]){
  assert(!pdf.toString().includes(Buffer.from(value,"latin1").toString("hex")));
 }
 const pos=value=>pdf.toString().indexOf(Buffer.from(value,"latin1").toString("hex"));
 assert(pos("Mes proches")<pos("Mes services essentiels"));assert(pos("Mes services essentiels")<pos("Quel numéro appeler ?"));
 if(process.env.PDF_TEST_OUTPUT)fs.writeFileSync(process.env.PDF_TEST_OUTPUT+"-print.pdf",pdf);
 byId("progress-3").click();
 byId("power-0").value="Hydro-Test";byId("power-0").handlers.input();
 byId("power-1").value="514 555-1234";byId("power-1").handlers.input();assert(!previewText(preview).includes("Hydro-Test"));assert(!previewText(preview).includes("514 555-1234"));byId("next-3").click();byId("print").click();
 assert(byId("numbers").children.some(x=>x.children[1].children[0].textContent==="Panne d’électricité : Hydro-Test"));
 // Legal-sized fields can wrap; no data is silently truncated by the writer.
 byId("hospital-0").value="Long établissement ".repeat(5);
 byId("hospital-1").value="Une adresse très longue à conserver ".repeat(4);
 byId("meeting1-0").value="Long lieu de rassemblement ".repeat(4);
 byId("meeting1-1").value="Une adresse très longue à conserver ".repeat(4);
 byId("print").click();
 const long=Buffer.from(await output.arrayBuffer());
 assert(long.toString().includes("/Count 2 "));
 if(process.env.PDF_TEST_OUTPUT)fs.writeFileSync(process.env.PDF_TEST_OUTPUT+"-long.pdf",long);
 console.log("PDF Letter, manual entries, blank and extended content: OK");
})().catch(e=>{console.error(e);process.exitCode=1;});
