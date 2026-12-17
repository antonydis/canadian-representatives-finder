"use strict";
(() => {
  const P = window.PlanPDF;
  const i18n=window.PreparationI18n;
  const pathLocale=window.location.pathname?.split("/")[1];
  let lang=i18n?.languages?.[pathLocale]?pathLocale:"fr";
  const t=s=>i18n?.t(s,lang)??s;
  const metric=(name,once=false,locale=lang)=>window.PreparationMetrics?.event(name,locale,once);
  const fieldName=(label,id)=>i18n?.fieldLabel?.(label,id,lang)??t(label);
  const fontPromises=new Map();
  const loadFont=(extended=false)=>{
    const name=extended?"preparation-cjk-extended.js":"preparation-cjk.js";
    if(window.PreparationCJK&&(!extended||window.PreparationCJK.extended))return Promise.resolve();
    if(!fontPromises.has(name)){
      const promise=new Promise((resolve,reject)=>{const script=document.createElement("script");script.src="/static/js/"+name;script.onload=resolve;script.onerror=reject;document.head.append(script);});
      fontPromises.set(name,promise);promise.catch(()=>fontPromises.delete(name));
    }
    return fontPromises.get(name);
  };
  if(lang==="zh")void loadFont().catch(()=>{});
  function prepareFont(data,numbers){
    const strings=JSON.stringify([data,numbers,...Object.values(i18n?.[lang]||{})]);
    const chars=Array.from(strings.normalize("NFC")).filter(c=>P.needsUnicode?.(c));
    if(!chars.length)return;
    return loadFont().then(()=>chars.some(c=>!window.PreparationCJK.chars[c.codePointAt(0)])?loadFont(true):undefined).catch(()=>{throw Error("FONT_LOAD_FAILED");});
  }
  const stageText=n=>i18n?.stage?i18n.stage(n+1,lang,stepNames[n]):lang==="en"?"Step "+(n+1)+" of 5: "+t(stepNames[n]):"Étape "+(n+1)+" sur 5 : "+stepNames[n];
  const groups = [
    {title:"Mes services essentiels", hint:"Vérifiez les coordonnées, la présence d’une urgence à l’hôpital et le territoire desservi par la police.", rows:[
      ["hospital","Hôpital","Nom","Adresse","Téléphone"],
      ["clsc","CLSC","Nom","Adresse","Téléphone"],
      ["pharmacy","Pharmacie habituelle","Nom","Adresse","Téléphone"],
      ["police","Police (hors urgence)","Nom","Adresse","Téléphone"],
      ["radio","Radio locale pour les nouvelles","Nom","Fréquence"]]},
    {title:"Mes proches",hint:"Notez les numéros de vos proches, dont une personne hors de votre région.",rows:[
      ["contact1","Proche 1","Nom","Téléphone"],["contact2","Proche 2","Nom","Téléphone"],["contact3","Proche 3","Nom","Téléphone"],["outside","Contact hors région","Nom","Ville","Téléphone"]]},
    {title:"Nos lieux de rassemblement",hint:"Choisissez deux endroits sûrs connus de tous, dont un hors du quartier.",rows:[
      ["meeting1","Près du domicile","Nom","Adresse"],["meeting2","Hors du quartier","Nom","Adresse"]]},
    {title:"Comment rester en contact",hint:"Si les appels ou Internet ne fonctionnent plus, convenez d’un autre moyen de contact (ex. SMS si disponibles) et d’une heure pour réessayer.",rows:[
      ["communication","Notre plan de contact","Autre moyen de contact","Heure pour réessayer"]]},
    {title:"Finances et fournisseurs",hint:"Notez les numéros officiels, sans inscrire de numéro de compte ni de NIP.",rows:[
      ["bank1","Institution financière","Nom","Téléphone"],["bank2","Deuxième banque ou caisse (facultatif)","Nom","Téléphone"],["power","Électricité (pannes)","Nom","Téléphone"],["internet","Internet / téléphonie","Nom","Téléphone"],["insurance","Assurances","Nom","Téléphone"]]},
    {title:"Besoins médicaux",hint:"Prévoyez avec votre professionnel de santé une solution si un appareil ou un service devient indisponible.",rows:[
      ["medical","Besoins particuliers","Médicaments / dose / consignes"],["care","Personne-ressource","Nom","Téléphone"]]}
  ];
  const numbers = [
    ["911","Danger immédiat, incendie, urgence médicale","quebec.ca"],
    ["811, option 1","Conseils de santé non urgents (Info-Santé)","quebec.ca/sante"],
    ["811, option 2","Soutien psychosocial (Info-Social)","quebec.ca/sante"],
    ["511","Conditions routières","quebec511.info"],
    ["311 (si offert)","Services municipaux non urgents","Site de votre municipalité"],
    ["1 888 495-8501","Fraude : Centre antifraude du Canada ; avisez votre banque","antifraudcentre-centreantifraude.ca"],
    ["1 833 292-3788","Cyberincident : Centre canadien pour la cybersécurité","cyber.gc.ca"]
  ];
  const fieldKeys = {"Nom":"name","Adresse":"address","Téléphone":"phone","Fréquence":"frequency"};
  const inputMap=new Map(), sourceMap=new Map(),selectMap=new Map(),origins=new Map(),optionsMap=new Map();
  const manualValues=new Map();
  let manualEditing=false;
  const publicDirectory=window.PreparationDirectory||{};
  const rowMap=new Map(groups.flatMap(g=>g.rows.map(r=>[r[0],r])));
  const onlineGroups=new Set([0,2,4]);
  let searchPostal="",searchCity="",lookupVersion=0;
  let placesAvailable=false,onlinePlaces=true;
  const autocompleteClosers=[];
  const dismissSuggestions=()=>autocompleteClosers.forEach(close=>close());
  function updateOnlineControls(){
    for(const n of [1,2]){
      byId("places-control-"+n).hidden=!placesAvailable;
      byId("places-enabled-"+n).textContent=onlinePlaces?t("Saisie manuelle"):t("Réactiver les suggestions");
      byId("places-enabled-"+n).setAttribute("aria-pressed",String(!onlinePlaces));
    }
  }
  const fold=v=>String(v||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const matching=(id,query)=>{
    const q=fold(query);if(q.length<2)return [];
    const words=q.split(" "), kind=id.startsWith("meeting")?"meeting":id;
    // Meeting places are general public places, not health/police directory records.
    const local=kind==="meeting"?[]:(publicDirectory[kind]||[]);
    const candidates=[...(optionsMap.get(id)||[]).map(o=>o.item),...local];
    const found=new Map();
    for(const item of candidates){
      const name=fold(item.name),address=fold(item.address),full=name+" "+address+" "+fold(displayName(item,"en"));
      if(!words.every(word=>full.includes(word)))continue;
      const key=name+"|"+address;if(found.has(key))continue;
      const sector=(item.postal_code||"").replace(/\s/g,"").slice(0,3);
      const rank=(name.startsWith(q)?0:name.includes(q)?1:2)*10+(searchPostal&&sector===searchPostal.slice(0,3)?0:1);
      found.set(key,{item,rank});
    }
    return [...found.values()].sort((a,b)=>a.rank-b.rank||a.item.name.localeCompare(b.item.name,"fr")).slice(0,6).map(x=>x.item);
  };
  const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
  const byId=id=>document.getElementById(id);
  let currentStep=0, maxStep=0, locationLabel="Non renseignée";
  const steps=["lookup-title","services-title","contacts-title","manual-title","download-title"];
  const stepNames=["Localisation","Services","Rassemblement","À compléter","Téléchargement"];
  const normalizePostal=value=>{
    const postal=String(value||"").trim().toUpperCase().replace(/\s/g,"");
    return /^[GHJ][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9]$/.test(postal)?postal:"";
  };
  const postalLink=postal=>new URL((lang!=="fr"?"/"+lang:window.location.pathname?.startsWith("/fr/")?"/fr":"")+"/preparation/numerique/#postal="+encodeURIComponent(postal),window.location.origin).href;
  function updateShareLink(postal){
    // Only the normalized postcode is shareable; no form fields ever enter the URL.
    byId("share-postal").hidden=!postal;byId("share-info").hidden=!postal;
    byId("share-status").textContent="";byId("share-fallback").hidden=true;
    if(postal&&window.history?.replaceState)window.history.replaceState(null,"",postalLink(postal));
  }
  byId("share-postal").addEventListener("click",async()=>{
    if(!searchPostal)return;
    metric("share_click");
    const url=postalLink(searchPostal),status=byId("share-status");
    byId("share-fallback").hidden=true;status.textContent="";
    if(navigator.share){
      try{await navigator.share({title:t("InfoCivic | Plan d’urgence numérique"),url});return;}
      catch(error){if(error?.name==="AbortError")return;}
    }
    try{await navigator.clipboard.writeText(url);status.textContent=t("Lien copié.");}
    catch{byId("share-fallback").hidden=false;const field=byId("share-url");field.value=url;field.focus();field.select();}
  });
  function updateCompletion(){
    const meter=byId("completion-meter");
    if(!meter)return;
    const fields=[...inputMap.values()];
    const count=fields.filter(input=>input.value.trim()).length+(normalizePostal(byId("postal").value)?1:0);
    const percent=Math.round(100*count/(fields.length+1));
    meter.value=percent;
    byId("completion-value").textContent=percent+" %";
  }
  function showStep(n,focus=true){
    updateCompletion();
    dismissSuggestions();
    currentStep=n;maxStep=Math.max(maxStep,n);
    if(n>0)metric(["","step_services","step_meeting","step_personal","step_download"][n],true);
    byId("mobile-progress").textContent=stageText(n);
    for(let i=0;i<steps.length;i++){
      byId("step-"+i).hidden=i!==n;
      const btn=byId("progress-"+i);
      btn.className=i===n?"active":i<maxStep?"visited":"";
      if(i===n)btn.setAttribute("aria-current","step");else btn.removeAttribute("aria-current");
    }
    if(n===3)renderManualPreview();
    if(n===1)byId("enrich-services").hidden=!searchPostal;
    if(n===4){
      renderNumbers();
      const count=[...inputMap.values()].filter(input=>input.value.trim()).length+manualValues.size;
      byId("review-summary").textContent=count?t("Votre plan contient les renseignements saisis. Les autres espaces sont prêts à être complétés."):t("Votre fiche est prête; vous pouvez écrire les renseignements après impression.");
    }
    if(focus){byId(steps[n]).focus(); byId("editor").scrollIntoView({block:"start",behavior:"instant"});}
  }
  for(let i=0;i<steps.length;i++)byId("progress-"+i).addEventListener("click",()=>showStep(i));
  for(let i=1;i<steps.length;i++)byId("back-"+i).addEventListener("click",()=>showStep(i-1));
  for(let i=1;i<steps.length-1;i++)byId("next-"+i).addEventListener("click",()=>showStep(i+1));
  byId("skip-location").addEventListener("click",()=>{onlinePlaces=false;updateOnlineControls();showStep(1);});
  byId("skip-download").addEventListener("click",()=>showStep(4));
  byId("change-location").addEventListener("click",()=>showStep(0));
  byId("review-services").addEventListener("click",()=>showStep(1));
  for(const n of [1,2])byId("places-enabled-"+n).addEventListener("click",()=>{
    onlinePlaces=!onlinePlaces;
    dismissSuggestions();updateOnlineControls();
  });
  updateOnlineControls();
  function displayName(item,locale=lang){
    const original=String(item.name||"");
    if(locale!=="en")return original;
    // Translate only predictable generic descriptors, never invent an official English name.
    const titleCase=name=>name.toLocaleLowerCase("fr-CA").replace(/(^|[ -])\p{L}/gu,v=>v.toLocaleUpperCase("fr-CA"));
    let english=original;
    const hospital=original.match(/^HÔPITAL (GÉNÉRAL )?(?:DE |DU |DES |D['’])?(.+)$/i);
    if(hospital)english=titleCase(hospital[2])+(hospital[1]?" General Hospital":" Hospital");
    else if(/^CLSC\b/i.test(original))return original+" (local community services centre)";
    else english=original.replace(/^Service de police de (.+?)(?:,\s*(.+))?$/i,(_,city,unit)=>city+" Police"+(unit?", "+unit.replace(/^Poste de quartier/i,"Neighbourhood station").replace(/^Comptoir ouest/i,"West desk").replace(/^Comptoir est/i,"East desk"):""));
    if(english===original)return original;
    return english+" ("+original+")";
  }
  function showSource(id,item){
    const box=sourceMap.get(id),anchor=el("a",item.source==="https://www.geoapify.com/"?"Geoapify":t("Source"));
    if(!box)return;
    try{const u=new URL(item.source);if(u.protocol!=="https:")throw Error();anchor.href=u.href;anchor.target="_blank";anchor.rel="noopener noreferrer";box.replaceChildren(anchor);if(item.source==="https://www.geoapify.com/"){const osm=el("a","© OpenStreetMap");osm.href="https://www.openstreetmap.org/copyright";osm.target="_blank";osm.rel="noopener";box.append(document.createTextNode(" | "),osm);}}
    catch{box.textContent="";}
  }
  function applySuggestion(id,item,historical,explicit=false){
    const row=rowMap.get(id);if(!row)return false;
    const entries=row.slice(2).map((label,j)=>[id+"-"+j,typeof item[fieldKeys[label]]==="string"?(label==="Nom"?displayName(item):item[fieldKeys[label]]).replace(/[—–]/g,"-"):""]);
    if(!explicit&&entries.some(([k])=>inputMap.get(k)?.value.trim()))return false;
    // Selection is an intentional change. Manual edits to a service are preserved when a new postal lookup runs.
    entries.forEach(([key,value])=>{const input=inputMap.get(key);if(input)input.value=value.slice(0,input.maxLength);});
    origins.set(id,{entries:entries.map(([k])=>[k,inputMap.get(k)?.value||""]),source:item.source,historical,edited:false,item});
    showSource(id,item);
    updateCompletion();
    return true;
  }
  async function completePlacePhone(id,item,selection){
    if(item.phone||!item.place_id||!inputMap.has(id+"-2")||id.startsWith("meeting"))return;
    try{
      const res=await fetch("/api/preparation/places",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({place_id:item.place_id})});
      if(!res.ok)return;
      const data=await res.json();
      if(origins.get(id)===selection&&!selection.edited&&typeof data.phone==="string"&&data.phone){
        const phone=inputMap.get(id+"-2");if(phone.value)return;
        phone.value=data.phone;updateCompletion();selection.entries=selection.entries.map(([k,v])=>[k,k===id+"-2"?data.phone:v]);
      }
    }catch{}
  }
  function attachAutocomplete(id,input,label,wrap){
    if(!["hospital","clsc","police","pharmacy","meeting1","meeting2"].includes(id)||!["Nom","Adresse"].includes(label))return;
    const panel=el("div","","autocomplete-panel");panel.hidden=true;
    const list=el("div","","place-results");list.id=input.id+"-list";list.setAttribute("role","listbox");list.setAttribute("aria-label",t("Lieux proposés"));
    const status=el("div","","autocomplete-status");status.setAttribute("role","status");
    const attribution=el("div","","autocomplete-attribution");attribution.hidden=true;
    const geo=el("a","Geoapify");geo.href="https://www.geoapify.com/";geo.target="_blank";geo.rel="noopener";
    const osm=el("a","© OpenStreetMap");osm.href="https://www.openstreetmap.org/copyright";osm.target="_blank";osm.rel="noopener";
    attribution.append(geo,document.createTextNode(" | "),osm);
    panel.append(list,status,attribution);wrap.append(panel);
    input.setAttribute("role","combobox");input.setAttribute("aria-autocomplete","list");input.setAttribute("aria-controls",list.id);input.setAttribute("aria-expanded","false");
    let timer,controller,version=0,local=[],remote=[],shown=[],active=-1;
    function stop(){
      clearTimeout(timer);controller?.abort();controller=null;++version;
    }
    function close(){
      stop();local=[];remote=[];shown=[];active=-1;list.replaceChildren();status.textContent="";attribution.hidden=true;panel.hidden=true;
      input.setAttribute("aria-expanded","false");input.removeAttribute("aria-activedescendant");
    }
    autocompleteClosers.push(close);
    function highlight(index){
      active=index;input.removeAttribute("aria-activedescendant");
      shown.forEach((item,i)=>{const option=list.children[i];option.setAttribute("aria-selected",String(i===active));if(i===active){input.setAttribute("aria-activedescendant",option.id);option.scrollIntoView({block:"nearest"});}});
    }
    function select(item){
      if(!item)return;
      dismissSuggestions();
      if(!applySuggestion(id,item,!item.place_id,true))return;
      if(selectMap.has(id))selectMap.get(id).select.value="";
      if(item.place_id&&onlinePlaces)void completePlacePhone(id,item,origins.get(id));
    }
    function render(message=""){
      const combined=new Map();
      for(const item of [...local,...remote]){
        if(!item?.name||!item?.address)continue;
        const key=fold(item.name)+"|"+fold(item.address);if(!combined.has(key))combined.set(key,item);
      }
      shown=[...combined.values()].slice(0,10);active=-1;input.removeAttribute("aria-activedescendant");list.replaceChildren();
      shown.forEach((item,i)=>{
        const option=el("div","","place-result");option.id=input.id+"-option-"+i;option.setAttribute("role","option");option.setAttribute("aria-selected","false");
        option.append(el("strong",displayName(item)),el("span",item.address));
        option.addEventListener("pointerdown",e=>{if(e.pointerType==="mouse")e.preventDefault();});
        option.addEventListener("click",()=>select(item));list.append(option);
      });
      status.textContent=message;attribution.hidden=!shown.some(item=>item.place_id);
      panel.hidden=!shown.length&&!message;input.setAttribute("aria-expanded",String(!panel.hidden));
    }
    input.addEventListener("input",()=>{
      stop();const current=version,query=input.value.trim();
      local=matching(id,query);remote=[];
      const online=placesAvailable&&onlinePlaces&&query.length>=3;
      render(online?t("Recherche de lieux..."):"");
      if(!online)return;
      timer=setTimeout(async()=>{
        if(current!==version||!onlinePlaces||!placesAvailable)return;
        controller=new AbortController();
        try{
          const res=await fetch("/api/preparation/places",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:query.slice(0,100),city:searchCity}),signal:controller.signal});
          if(current!==version)return;
          if(!res.ok)throw Error();
          const data=await res.json();if(current!==version)return;
          remote=Array.isArray(data.places)?data.places:[];
          render(local.length||remote.length?"":t("Aucun résultat. Votre saisie sera conservée."));
        }catch{if(current===version)render(t("Recherche indisponible. Votre saisie sera conservée."));}
      },750);
    });
    input.addEventListener("keydown",e=>{
      if(e.key==="Escape"){close();return;}
      if(panel.hidden||!shown.length)return;
      if(e.key==="ArrowDown"||e.key==="ArrowUp"){
        e.preventDefault();highlight(e.key==="ArrowDown"?(active+1)%shown.length:(active<=0?shown.length-1:active-1));
      }else if(e.key==="Enter"&&active>=0){e.preventDefault();select(shown[active]);}
      else if(e.key==="Tab"){close();}
    });
    // A suggestion may be tapped on mobile. Let the click settle before hiding it.
    wrap.addEventListener("focusout",e=>{
      if(e.relatedTarget&&wrap.contains(e.relatedTarget))return;
      const current=version;setTimeout(()=>{if(current===version&&!wrap.contains(document.activeElement))close();},180);
    });
  }
  for(const [i,g] of groups.entries()){
    if(!onlineGroups.has(i))continue;
    const section=el("div","","group");
    for(const [id,title,...labels] of g.rows){
      if(i===4&&id!=="power")continue;
      const f=el("fieldset"); f.append(el("legend",t(title)));const fields=el("div","","fields");
      if(["hospital","clsc","police","power"].includes(id)){
        const choice=el("div","","suggestion-choice");choice.hidden=true;
        const label=el("label",t(id==="power"?"Changer de fournisseur":"Changer de lieu"));label.htmlFor=id+"-choices";
        const select=el("select");select.id=id+"-choices";choice.append(label,select);
        selectMap.set(id,{choice,select});
        select.addEventListener("change",()=>{
          dismissSuggestions();
          const option=optionsMap.get(id)?.[Number(select.value)];
          if(select.value===""||!option)return;
          if(!applySuggestion(id,option.item,option.historical,true))select.value="";
          if(id==="power"&&currentStep===4)renderNumbers();
        });
        f.append(choice);
      }
      labels.forEach((label,j)=>{
        const wrap=el("div","","field"), l=el("label",fieldName(label,id)), input=el("input");
        input.id=id+"-"+j;l.htmlFor=input.id;input.maxLength=label==="Adresse"||label==="Nom"||id==="medical"?200:100;input.autocomplete="off";
        input.type=label==="Téléphone"?"tel":"text";inputMap.set(id+"-"+j,input);
        input.addEventListener("input",()=>{
          if(selectMap.has(id))selectMap.get(id).select.value="";
          if(origins.has(id)){const origin=origins.get(id);origin.edited=true;if(origin.source!=="https://www.geoapify.com/")sourceMap.get(id).textContent="";}
          if(id==="power"&&currentStep===4)renderNumbers();
          updateCompletion();
        });
        wrap.append(l,input);attachAutocomplete(id,input,label,wrap);fields.append(wrap);
      });
      const source=el("p","","source");sourceMap.set(id,source);f.append(fields,source);section.append(f);
    }
    byId(i===4?"power-fields":"group-"+i).append(section);
  }
  function usefulNumbers(){
    const name=inputMap.get("power-0")?.value.trim(),phone=inputMap.get("power-1")?.value.trim();
    const powerSource=origins.get("power");
    let site=t("Vérifiez votre facture");
    if(powerSource?.source&&!powerSource.edited){try{site=new URL(powerSource.source).hostname;}catch{}}
    // The electricity contact follows the chosen supplier. A general Hydro-Québec
    // number is shown only as a clearly identified fallback for its own customers.
    const row=name&&phone?[phone,t("Panne d’électricité : ")+name,site]:["1 800 790-2424",t("Panne Hydro-Québec (pour ses clients)"),"pannes.hydroquebec.com"];
    const localize=([n,why,site])=>[t(n),t(why),t(site)];return [...numbers.slice(0,5).map(localize),row,...numbers.slice(5).map(localize)];
  }
  function renderNumbers(){
    const box=byId("numbers");box.replaceChildren();
    for(const [number,reason,site] of usefulNumbers()){
      const r=el("div","","number"),left=el("div"),right=el("div");
      left.append(el("strong",number));right.append(el("div",reason),el("span",site));r.append(left,right);box.append(r);
    }
  }
  const form=byId("lookup"),status=byId("lookup-status"),searchButton=byId("lookup-button");
  function fillChoices(kind,items,ai){
    const entry=selectMap.get(kind);if(!entry)return;
    const choices=(items||[]).slice(0,2).map(item=>({item,historical:!item.data_year||item.data_year<2026}));
    if(ai){
      const same=choices.find(c=>fold(c.item.name)===fold(ai.name)&&fold(c.item.address)===fold(ai.address));
      if(same){if(!same.item.phone&&ai.phone)same.item={...same.item,phone:ai.phone,source:ai.source};same.historical=false;}
      else choices.push({item:ai,historical:false});
    }
    optionsMap.set(kind,choices);
    entry.select.replaceChildren();
    const manual=el("option",t(kind==="power"?"Autre fournisseur (saisie manuelle)":"Autre lieu (saisie manuelle)"));manual.value="";entry.select.append(manual);
    choices.forEach(({item,historical},i)=>{
      let suffix=typeof item.distance_km==="number"?" ("+item.distance_km.toLocaleString(i18n?.tags?.[lang]||lang+"-CA")+" km)":historical?"":t(" (autre suggestion)");
      const option=el("option",displayName(item)+suffix);option.value=String(i);entry.select.append(option);
    });
    entry.choice.hidden=!choices.length;
    if(choices.length&&applySuggestion(kind,choices[0].item,choices[0].historical))entry.select.value="0";
    else entry.select.value="";
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();const postal=normalizePostal(byId("postal").value);
    if(!postal){
      status.textContent=t("Entrez un code postal valide du Québec (ex. H7N 1A1).");return;
    }
    if(origins.size&&!window.confirm(t("Actualiser les suggestions de recherche ? Vos champs modifiés ou remplis à la main seront conservés.")))return;
    searchButton.disabled=true;const version=++lookupVersion;status.textContent=t("Recherche des services à proximité…");
    try{
      const response=await fetch("/api/preparation/services",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({postal_code:postal,local_only:true})});
      if(!response.ok)throw new Error("lookup");
      const data=await response.json(),services=data.services||{},candidates=data.candidates||{};
      if(version!==lookupVersion)return;
      searchPostal=postal;byId("enrich-status").textContent="";byId("enrich-services").hidden=false;searchCity=typeof data.city==="string"?data.city:"";
      dismissSuggestions();if(!placesAvailable)onlinePlaces=true;placesAvailable=Boolean(data.places_enabled);updateOnlineControls();
      // Replace only untouched previous suggestions; a manually edited service stays intact.
      for(const [id,previous] of origins){
        if(previous.edited||id.startsWith("meeting"))continue;
        for(const [key,val] of previous.entries)if(inputMap.get(key).value===val)inputMap.get(key).value="";
        sourceMap.get(id).textContent="";origins.delete(id);
      }
      for(const kind of selectMap.keys())fillChoices(kind,candidates[kind],services[kind]);
      // Services default to the closest public directory option; manual edits are preserved.
      for(const id of ["pharmacy","radio"]){if(services[id])applySuggestion(id,services[id],false);}
      locationLabel=postal.slice(0,3)+" "+postal.slice(3);
      byId("location-summary").textContent=locationLabel;
      byId("postal").value=locationLabel;updateShareLink(postal);
      const distanceNote=t(data.location_status==="postal_centroid"?"Distances estimées à vol d’oiseau depuis le centre du code postal.":"Coordonnées du code postal indisponibles : pistes du secteur, sans distance calculée.");
      const aiNote=data.search_status==="lookup_unavailable"?t(" Certains services n’ont pas pu être trouvés. Vous pouvez les compléter à la main."):"";
      byId("service-status").textContent=distanceNote+aiNote;
      status.textContent=t("Recherche terminée.");
      updateCompletion();
      if(currentStep===0)showStep(1);
      else if(currentStep===3)renderManualPreview();
    }catch{status.textContent=t("La recherche est indisponible. Vous pouvez toujours remplir et télécharger votre plan à la main.");}
    finally{searchButton.disabled=false;}
  });
  byId("enrich-button").addEventListener("click",async()=>{
    if(!searchPostal)return;
    const button=byId("enrich-button"),note=byId("enrich-status"),version=lookupVersion;
    button.disabled=true;note.textContent=t("Recherche en cours…");
    try{
      const res=await fetch("/api/preparation/services",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({postal_code:searchPostal})});
      if(!res.ok)throw Error();
      const data=await res.json();if(version!==lookupVersion)return;
      let count=0;
      for(const [kind,item] of Object.entries(data.services||{})){
        const origin=origins.get(kind),fields=rowMap.get(kind)?.slice(2);
        if(!fields||origin?.edited)continue;
        const existing=inputMap.get(kind+"-0")?.value.trim();
        if(!existing){if(applySuggestion(kind,item,false))count++;continue;}
        // Append verified-source AI alternatives; do not overwrite an existing selection.
        if(selectMap.has(kind)){
          const list=optionsMap.get(kind)||[];
          if(!list.some(x=>fold(x.item.name)===fold(item.name)&&fold(x.item.address)===fold(item.address))){
            list.push({item,historical:false});optionsMap.set(kind,list);
            const option=el("option",displayName(item)+t(" (autre suggestion)"));option.value=String(list.length-1);
            selectMap.get(kind).select.append(option);selectMap.get(kind).choice.hidden=false;count++;
          }else if((fold(existing)===fold(item.name)||fold(existing)===fold(displayName(item)))&&fields.includes("Téléphone")){
            const index=fields.indexOf("Téléphone"),address=inputMap.get(kind+"-1")?.value.trim(),phone=inputMap.get(kind+"-"+index);
            if(phone&&!phone.value&&item.phone&&fold(address)===fold(item.address)){
              phone.value=item.phone;updateCompletion();showSource(kind,item);if(origin){origin.source=item.source;origin.entries=origin.entries.map(([k,v])=>[k,k===kind+"-"+index?item.phone:v]);}count++;
            }
          }
        }
      }
      note.textContent=count?t("Suggestions ajoutées. Vérifiez les renseignements avant de continuer."):t("Aucune autre coordonnée trouvée. Vous pouvez compléter le plan à la main.");
    }catch{note.textContent=t("Recherche indisponible. Vous pouvez continuer sans celle-ci.");}
    finally{button.disabled=false;}
  });
  byId("postal").addEventListener("input",updateCompletion);
  const sourceKeys=new WeakMap();
  function changeLanguage(next){
    if(next===lang||!i18n.languages[next])return;
    dismissSuggestions();
    const old=lang;
    const dictionary=i18n[old]||{};
    const reverse=new Map(Object.entries(dictionary).map(([k,v])=>[v,k]));
    const tr=(value,node)=>{
      const trimmed=value.trim();
      const saved=node&&sourceKeys.get(node);
      const key=saved&&i18n.t(saved,old)===trimmed?saved:(reverse.get(trimmed)||trimmed);
      if(node)sourceKeys.set(node,key);
      const translated=i18n.t(key,next);
      return translated===trimmed?value:value.replace(trimmed,translated);
    };
    const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
    let node;
    while((node=walker.nextNode())){
      if(node.parentElement.closest("#manual-preview,#numbers,.place-result,script,style,.source,option,#location-summary"))continue;
      node.nodeValue=tr(node.nodeValue,node);
    }
    for(const element of document.querySelectorAll("[aria-label]"))element.setAttribute("aria-label",tr(element.getAttribute("aria-label")));
    lang=next;metric("page_view",true);document.documentElement.lang=i18n.tags[lang];
    const meta=i18n.metadata(lang);
    document.title=meta.title;
    const setHead=(selector,attribute,value)=>document.querySelector(selector)?.setAttribute(attribute,value);
    setHead('link[rel="canonical"]',"href",meta.url);
    for(const [name,value] of Object.entries({"description":meta.description,"twitter:title":meta.title,"twitter:description":meta.description}))setHead('meta[name="'+name+'"]',"content",value);
    for(const [name,value] of Object.entries({"og:title":meta.title,"og:description":meta.description,"og:url":meta.url,"og:locale":meta.ogLocale}))setHead('meta[property="'+name+'"]',"content",value);
    document.querySelectorAll('meta[property="og:locale:alternate"]').forEach((element,index)=>element.content=meta.alternates[index]);
    if(lang==="zh")void loadFont().catch(()=>{});
    for(const [id,{select}] of selectMap){
      const opts=optionsMap.get(id)||[];
      if(select.options.length)select.options[0].textContent=t(id==="power"?"Autre fournisseur (saisie manuelle)":"Autre lieu (saisie manuelle)");
      opts.forEach(({item,historical},i)=>{if(select.options[i+1])select.options[i+1].textContent=displayName(item)+(typeof item.distance_km==="number"?" ("+item.distance_km.toLocaleString(i18n?.tags?.[lang]||lang+"-CA")+" km)":historical?"":t(" (autre suggestion)"));});
    }
    document.querySelector("#language-current").textContent=i18n.languages[lang];
    for(const a of document.querySelectorAll("[data-language]")){if(a.dataset.language===lang)a.setAttribute("aria-current","page");else a.removeAttribute("aria-current");}
    document.querySelector(".language-picker").open=false;
    document.querySelector(".language-picker summary").focus();
    for(const [id,origin] of origins)if(!origin.edited){
      if(origin.item){const key=id+"-0",input=inputMap.get(key);if(input){input.value=displayName(origin.item).slice(0,input.maxLength);origin.entries=origin.entries.map(([k,v])=>[k,k===key?input.value:v]);}}
      if(origin.source)showSource(id,origin);
    }
    for(const a of document.querySelectorAll("a[data-local-source]"))a.href="/"+lang+"/preparation/sources/";
    for(const a of document.querySelectorAll("a[data-local-privacy]"))a.href="/privacy?lang="+lang;
    const postal=searchPostal;
    history.replaceState(null,"","/"+lang+"/preparation/numerique/"+(postal?"#postal="+postal:""));
    if(!searchPostal)byId("location-summary").textContent=t("Non renseignée");
    if(!byId("share-fallback").hidden)byId("share-url").value=postalLink(searchPostal);
    updateOnlineControls();showStep(currentStep,false);
  }
  document.querySelectorAll?.("[data-language]").forEach(a=>a.addEventListener("click",event=>{if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;event.preventDefault();changeLanguage(a.dataset.language);}));
  document.querySelector?.(".language-picker")?.addEventListener("keydown",event=>{if(event.key==="Escape"){const picker=event.currentTarget;picker.open=false;picker.querySelector("summary")?.focus();}});
  updateShareLink("");
  metric("page_view",true);
  showStep(0,false);
  // Accept the existing InfoCivic query format as well, then canonicalize to a fragment.
  const linkedPostal=normalizePostal(new URLSearchParams(window.location.hash.slice(1)).get("postal")||new URLSearchParams(window.location.search).get("postal"));
  if(linkedPostal){
    byId("postal").value=linkedPostal.slice(0,3)+" "+linkedPostal.slice(3);
    if(window.history?.replaceState)window.history.replaceState(null,"",postalLink(linkedPostal));
    form.requestSubmit();
  }
  function documentData(){
    return groups.map(g=>({title:g.title,hint:g.hint,rows:g.rows.filter(([id])=>id!=="power").map(([id,title,...labels])=>({
      id,title,fields:labels.map((label,j)=>({label,value:manualValues.get(id+"-"+j)||inputMap.get(id+"-"+j)?.value.trim()||""})),
      source:origins.has(id)&&(!origins.get(id).edited||origins.get(id).source==="https://www.geoapify.com/")&&origins.get(id).source?(origins.get(id).source==="https://www.geoapify.com/"?"Geoapify, © OpenStreetMap (openstreetmap.org/copyright)":new URL(origins.get(id).source).hostname):""
    }))}));
  }
  function renderManualPreview(){
    const data=documentData();
    const box=byId("manual-preview");
    byId("manual-edit").textContent=manualEditing?t("Terminer la saisie"):t("Remplir à l’écran (facultatif)");
    byId("manual-edit").setAttribute("aria-expanded",String(manualEditing));
    byId("manual-hint").hidden=!manualEditing;
    byId("manual-clear").hidden=!manualValues.size;
    box.classList?.toggle("paper-editing",manualEditing);
    // Default is a paper preview; only explicit editing enables local inputs.
    const columns=[[1,2,3],[4,5]].map(indices=>{
      const column=el("div","","paper-column");
      for(const index of indices){
        const group=data[index],section=el("section","","paper-section");
        section.append(el("h4",t(group.title)));
        for(const [rowIndex,row] of group.rows.entries()){
          const id=row.id;
          const block=el("div","","paper-row");block.append(el("h5",t(row.title)));
          for(const [j,field] of row.fields.entries()){
            const wide=field.label==="Médicaments / dose / consignes";
            const line=el("div","","paper-field"+(wide?" paper-field-wide":""));
            const editable=manualEditing&&(index===1||index===3||(index===4&&id!=="power"));
            if(editable){
              const key=id+"-"+j,input=el("input"),label=el("label",fieldName(field.label,id)+(lang==="fr"?" :":":"),"paper-field-label");
              input.id="manual-"+key;label.htmlFor=input.id;
              input.setAttribute("aria-label",t(row.title)+": "+fieldName(field.label,id));
              input.setAttribute("autocomplete","off");input.type=field.label==="Téléphone"?"tel":"text";
              input.maxLength=100;input.value=field.value;
              input.addEventListener("input",()=>{
                const value=input.value.trim();
                if(value)manualValues.set(key,value);else manualValues.delete(key);
                byId("manual-clear").hidden=!manualValues.size;
              });
              line.className+=" paper-edit-field";line.append(label,input);
            }else{
              line.append(el("span",fieldName(field.label,id)+(lang==="fr"?" :":":"),"paper-field-label"),el("span",field.value,"paper-field-value"));
            }
            if(wide&&!field.value)for(let i=0;i<3;i++)line.append(el("span","","paper-field-value"));
            block.append(line);
          }
          section.append(block);
        }
        column.append(section);
      }
      return column;
    });
    box.replaceChildren(...columns);
  }
  byId("manual-edit").addEventListener("click",()=>{
    manualEditing=!manualEditing;renderManualPreview();
  });
  byId("manual-clear").addEventListener("click",()=>{
    if(!confirm(t("Effacer les renseignements saisis dans cet aperçu ?")))return;
    manualValues.clear();renderManualPreview();byId("manual-edit").focus();
  });
  async function download(){
    const downloadLang=lang;
    metric("pdf_click",false,downloadLang);
    try{
      const data=documentData().map(g=>({...g,title:t(g.title),hint:t(g.hint),rows:g.rows.map(r=>({...r,title:t(r.title),fields:r.fields.map(f=>({...f,label:fieldName(f.label,r.id)}))}))}));
      const nums=usefulNumbers();
      const fontTask=prepareFont(data,nums);if(fontTask)await fontTask;
      const personal=P.build(data,nums,downloadLang);
      if(document.documentElement&&!window.PlanAppendix)throw new Error("Official checklist unavailable");
      const bytes=window.PlanAppendix?await window.PlanAppendix.merge(personal,downloadLang):personal;
      const url=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}));
      const a=el("a");a.href=url;a.download=downloadLang==="fr"?"infocivic-plan-urgence.pdf":"infocivic-emergency-plan-"+downloadLang+".pdf";document.body.append(a);a.click();a.remove();
      metric("pdf_generated",false,downloadLang);
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      document.getElementById("download-status").textContent=t("PDF généré. Enregistrez-le sur votre appareil et vérifiez son ouverture hors ligne.");
    }catch(error){metric("pdf_error",false,downloadLang);document.getElementById("download-status").textContent=t(error?.message==="FONT_LOAD_FAILED"?"Certains caractères nécessitent une police supplémentaire. Connectez-vous à Internet et réessayez, ou inscrivez-les sur votre plan imprimé.":error?.message?.startsWith("Unsupported PDF character")?"Certains caractères ne peuvent pas être imprimés. Vous pouvez les inscrire sur votre plan imprimé.":"Impossible de créer le PDF. Réessayez.");}
  }
  document.getElementById("print").addEventListener("click",download);
})();


