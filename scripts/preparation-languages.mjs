import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs";
import {dirname,join} from "node:path";
import vm from "node:vm";
const require=createRequire(import.meta.url);
export function buildPreparationLanguages(root,out){
 const context={};vm.runInNewContext(readFileSync(join(root,"web/static/js/preparation-i18n.js"),"utf8"),context);
 const en=context.PreparationI18n.en;
 const html=readFileSync(join(root,"web/templates/preparation.html"),"utf8");
 const localize=(html,lang)=>{
  if(lang==="en"){
   html=html.replace(/>([^<>]+)</g,(all,value)=>{const key=value.trim();return en[key]?">"+value.replace(key,en[key])+"<":all;});
   html=html.replace(/(aria-label|content)="([^"]+)"/g,(all,attr,value)=>en[value]?attr+'="'+en[value]+'"':all);
   html=html.replace('lang="fr-CA"','lang="en-CA"').replace('id="language-current">Français','id="language-current">English');
   html=html.replace('data-language="fr" aria-current="page"','data-language="fr"').replace('data-language="en"','data-language="en" aria-current="page"');
  }
  return html.replaceAll('href="/preparation/sources/"','href="/'+lang+'/preparation/sources/"').replaceAll('href="/privacy?lang=fr"','href="/privacy?lang='+lang+'"');
 };
 for(const lang of ["fr","en"]){
  const dir=join(out,lang,"preparation","numerique");mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,"index.html"),localize(html,lang));
  const sources=join(out,lang,"preparation","sources");mkdirSync(sources,{recursive:true});
  writeFileSync(join(sources,"index.html"),readFileSync(join(root,"web/templates/preparation-sources"+(lang==="en"?"-en":"")+".html"),"utf8"));
 }
 // Bundle the source annex bytes with the static page. No public or private data leaves the device when downloading.
 const annex={};for(const lang of ["fr","en"])annex[lang]=readFileSync(join(root,"web/static/checklists",lang+".pdf")).toString("base64");
 writeFileSync(join(out,"static/js/preparation-annex-data.js"),"window.PreparationAnnexes="+JSON.stringify(annex)+";");
 const packageDir=dirname(require.resolve("pdf-lib/package.json"));
 const umd=join(packageDir,"dist/pdf-lib.min.js");
 // npm's published package includes the browser UMD. The test environment may provide only CJS.
 if(existsSync(umd)){writeFileSync(join(out,"static/js/preparation-pdf-lib.js"),readFileSync(umd));}
 else{
  const ids=new Map(),modules=[];
  function bundle(path){
   if(ids.has(path))return ids.get(path);
   const id=modules.length;ids.set(path,id);modules.push("");
   const resolver=createRequire(path);
   let source=readFileSync(path,"utf8");
   if(path.endsWith(".json"))source="module.exports="+source;
   else source=source.replace(/\brequire\((["'])([^"']+)\1\)/g,(_,quote,name)=>"require("+bundle(resolver.resolve(name))+")");
   modules[id]="function(module,exports,require){\n"+source+"\n}";return id;
  }
  const entry=bundle(require.resolve("pdf-lib"));
  writeFileSync(join(out,"static/js/preparation-pdf-lib.js"),"(function(){const m=["+modules.join(",")+"],c={};function r(i){if(c[i])return c[i].exports;const x=c[i]={exports:{}};m[i](x,x.exports,r);return x.exports;}window.PDFLib=r("+entry+");})();");
 }
}
