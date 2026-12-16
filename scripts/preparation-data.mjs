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
 writeFileSync(resolve(root,"src-worker/preparation.generated.json"),JSON.stringify(directory));
 return directory;
}
