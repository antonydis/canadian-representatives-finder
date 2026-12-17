import {createRequire} from "node:module";
import {readFileSync,writeFileSync,mkdirSync,existsSync} from "node:fs";
import {dirname,join} from "node:path";
import vm from "node:vm";
const require=createRequire(import.meta.url);
export function buildPreparationLanguages(root,out){
 const context={};vm.runInNewContext(readFileSync(join(root,"web/static/js/preparation-i18n.js"),"utf8"),context);
 const i18n=context.PreparationI18n;
 const languages=Object.keys(i18n.languages);
 const html=readFileSync(join(root,"web/templates/preparation.html"),"utf8");
 // Render social metadata in the HTTP response: link crawlers need no JavaScript.
 const escape=value=>String(value).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;");
 const shareHead=lang=>{
  const {title,description,url,ogLocale,alternates}=i18n.metadata(lang);
  const meta=(attr,name,value)=>'<meta '+attr+'="'+name+'" content="'+escape(value)+'">';
  return [
   '<title>'+escape(title)+'</title>',meta("name","description",description),
   '<link rel="canonical" href="'+escape(url)+'">',
   meta("property","og:type","website"),meta("property","og:site_name","InfoCivic"),
   meta("property","og:title",title),meta("property","og:description",description),
   meta("property","og:url",url),meta("property","og:locale",ogLocale),
   ...alternates.map(value=>meta("property","og:locale:alternate",value)),
   meta("name","twitter:card","summary"),meta("name","twitter:title",title),
   meta("name","twitter:description",description)
  ].join("\n");
 };
 const localize=(html,lang)=>{
  const dict=i18n[lang];
  html=html.replace(/>([^<>]+)</g,(all,value)=>{const key=value.trim();return dict[key]?">"+value.replace(key,dict[key])+"<":all;});
   html=html.replace(/(aria-label|content)="([^"]+)"/g,(all,attr,value)=>dict[value]?attr+'="'+dict[value]+'"':all);
  if(lang!=="fr"){
   html=html.replace('lang="fr-CA"','lang="'+i18n.tags[lang]+'"').replace('id="language-current">Français','id="language-current">'+i18n.languages[lang]);
   html=html.replace('data-language="fr" aria-current="page"','data-language="fr"').replace('data-language="'+lang+'"','data-language="'+lang+'" aria-current="page"');
  }
  if(lang==="zh")html=html.replace('<script defer src="/static/js/preparation.js"></script>','<script defer src="/static/js/preparation-cjk.js"></script>\n<script defer src="/static/js/preparation.js"></script>');
  return html.replace("<!-- preparation-share-metadata -->",shareHead(lang)).replaceAll('href="/preparation/sources/"','href="/'+lang+'/preparation/sources/"').replaceAll('href="/privacy?lang=fr"','href="/privacy?lang='+lang+'"');
 };
 writeFileSync(join(out,"preparation","numerique","index.html"),localize(html,"fr"));
 for(const lang of languages){
  const dir=join(out,lang,"preparation","numerique");mkdirSync(dir,{recursive:true});
  writeFileSync(join(dir,"index.html"),localize(html,lang));
  const sources=join(out,lang,"preparation","sources");mkdirSync(sources,{recursive:true});
  writeFileSync(join(sources,"index.html"),readFileSync(join(root,"web/templates/preparation-sources"+(lang==="fr"?"":"-"+lang)+".html"),"utf8"));
 }
 // Bundle the source annex bytes with the static page. No public or private data leaves the device when downloading.
 const annex={};for(const lang of languages)annex[lang]=readFileSync(join(root,"web/static/checklists",lang+".pdf")).toString("base64");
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
