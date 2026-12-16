import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

// RFC 4180 field parsing; preserves quoted commas, line breaks, and escaped quotes.
export function csvRows(text) {
 const rows=[];let row=[],field="",quoted=false;
 for(let i=0;i<text.length;i++){
  const c=text[i];
  if(c==='"'){if(quoted&&text[i+1]==='"'){field+='"';i++;}else quoted=!quoted;}
  else if(!quoted&&c===","){row.push(field);field="";}
  else if(!quoted&&(c==="\n"||c==="\r")){if(c==="\r"&&text[i+1]==="\n")i++;row.push(field);if(row.some(Boolean))rows.push(row);row=[];field="";}
  else field+=c;
 }
 if(quoted)throw Error("Unclosed CSV quote");
 if(row.length||field){row.push(field);rows.push(row);}
 const headers=rows.shift();
 if(!headers)throw Error("Empty directory");
 return rows.map(r=>{if(r.length!==headers.length)throw Error("CSV column mismatch");return Object.fromEntries(headers.map((h,i)=>[h,r[i]]));});
}
export function buildPreparationData(root="."){
 const read=p=>csvRows(readFileSync(resolve(root,p),"utf8"));
 const directory={
  hospital:read("data/healthcare/odhf/v1.1/hospitals/qc.csv"),
  clsc:read("data/healthcare/odhf/v1.1/qc-clsc.csv"),
  police:read("data/public-safety/qc/police.csv")
 };
 if(directory.hospital.length!==349||directory.clsc.length!==464||directory.police.length!==268)
  throw Error("Unexpected preparation directory counts: update manifest and tests if source changes");
 const current=JSON.parse(readFileSync(resolve(root,"data/healthcare/qc-current/manifest.json"),"utf8"));
 const phoneData=JSON.parse(readFileSync(resolve(root,"data/healthcare/qc-current/phones.json"),"utf8"));
 directory.hospital=read("data/healthcare/qc-current/emergencies.csv");
 directory.clsc=read("data/healthcare/qc-current/clsc.csv");
 if(directory.hospital.length!==current.counts.emergencies||directory.clsc.length!==current.counts.clsc)throw Error("Current health directory count mismatch");
 for(const r of [...directory.hospital,...directory.clsc]){
   r.phone=phoneData.phones[r.id]||"";
   if(r.phone)r.phone_source=phoneData.source;
 }
 const lavalSource="https://www.laval.ca/wp-content/uploads/2025/02/formulaire-plainte-spl.pdf";
 const lavalOffices=[
 ["Service de police de Laval, Comptoir ouest","6500, boulevard Arthur-Sauvé, bureau 500","H7R3X7","450 662-7140"],
 ["Service de police de Laval, Comptoir est","8495, rue Adrien","H7A1J9","450 662-4310"],
 ["Service de police de Laval, Gendarmerie","3225, boulevard Saint-Martin Est","H7E5G8","450 662-3400"]
 ];
 directory.police=directory.police.filter(r=>!(r.city.toLowerCase()==="laval"&&r.name.toLowerCase().includes("service de police de laval")));
 directory.police.push(...lavalOffices.map(([name,address,postal_code,phone])=>({name,address,postal_code,phone,city:"Laval",source:lavalSource,source_type:"comptoir d’accueil"})));
 const supplements=JSON.parse(readFileSync(resolve(root,"data/healthcare/qc-current/verified-supplements.json"),"utf8"));
 for(const r of supplements){
   if(directory.hospital.some(x=>x.id===r.id))throw Error("Duplicate emergency supplement");
   directory.hospital.push(r);
 }
 writeFileSync(resolve(root,"src-worker/preparation.generated.json"),JSON.stringify(directory));
 return directory;
}
