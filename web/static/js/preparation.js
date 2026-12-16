"use strict";
(() => {
  const P = window.PlanPDF;
  const groups = [
    {title:"Mes services essentiels", hint:"Vérifiez les coordonnées, la présence d’une urgence à l’hôpital et le territoire desservi par la police.", rows:[
      ["hospital","Hôpital","Nom","Adresse","Téléphone"],
      ["clsc","CLSC","Nom","Adresse","Téléphone"],
      ["pharmacy","Pharmacie habituelle","Nom","Adresse","Téléphone"],
      ["police","Police (hors urgence)","Nom","Adresse","Téléphone"],
      ["municipality","Information municipale en cas d’urgence","Nom","Adresse","Téléphone"],
      ["radio","Radio locale pour les nouvelles","Nom","Fréquence"]]},
    {title:"Mes proches",hint:"Notez les numéros de vos proches, dont une personne hors de votre région.",rows:[
      ["contact1","Proche 1","Nom","Téléphone"],["contact2","Proche 2","Nom","Téléphone"],["contact3","Proche 3","Nom","Téléphone"],["outside","Contact hors région","Nom","Ville","Téléphone"]]},
    {title:"Nos lieux de rassemblement",hint:"Choisissez deux endroits sûrs connus de tous, dont un hors du quartier.",rows:[
      ["meeting1","Près du domicile","Nom","Adresse"],["meeting2","Hors du quartier","Nom","Adresse"]]},
    {title:"Notre communication",hint:"Convenez d’un moyen alternatif et d’heures de contact. Choisissez un mot de sécurité familial à garder séparément.",rows:[
      ["communication","Canaux et horaires","Moyen principal","Moyen alternatif","Heures convenues"]]},
    {title:"Finances et fournisseurs",hint:"Notez les numéros officiels, sans inscrire de numéro de compte ni de NIP.",rows:[
      ["bank1","Institution financière","Nom","Téléphone"],["bank2","Institution de rechange","Nom","Téléphone"],["power","Électricité (si autre qu’Hydro-Québec)","Nom","Téléphone"],["internet","Internet / téléphonie","Nom","Téléphone"],["insurance","Assurances","Nom","Téléphone"]]},
    {title:"Besoins médicaux et documents",hint:"Prévoyez avec votre professionnel de santé une solution si un appareil ou un service devient indisponible.",rows:[
      ["medical","Besoins particuliers","Médicaments / dose / consignes"],["care","Personne-ressource","Nom","Téléphone"],
      ["paper","Documents essentiels","Emplacement des copies papier"],["offline","Sauvegardes hors ligne","Emplacement des copies numériques"]]}
  ];
  const numbers = [
    ["911","Danger immédiat, incendie, urgence médicale","quebec.ca"],
    ["811, option 1","Conseils de santé non urgents (Info-Santé)","quebec.ca/sante"],
    ["811, option 2","Soutien psychosocial (Info-Social)","quebec.ca/sante"],
    ["511","Conditions routières","quebec511.info"],
    ["311 (si offert)","Services municipaux non urgents","Site de votre municipalité"],
    ["1 800 790-2424","Panne Hydro-Québec : signaler ou vérifier","pannes.hydroquebec.com"],
    ["1 888 495-8501","Fraude : Centre antifraude du Canada ; avisez votre banque","antifraudcentre-centreantifraude.ca"],
    ["1 833 292-3788","Cyberincident : Centre canadien pour la cybersécurité","cyber.gc.ca"]
  ];
  const fieldKeys = {"Nom":"name","Adresse":"address","Téléphone":"phone","Fréquence":"frequency"};
  const inputMap=new Map(), sourceMap=new Map(),selectMap=new Map(),origins=new Map(),optionsMap=new Map();
  const publicDirectory=window.PreparationDirectory||{};
  const allPublic=Object.values(publicDirectory).flat();
  const rowMap=new Map(groups.flatMap(g=>g.rows.map(r=>[r[0],r])));
  const onlineGroups=new Set([0,2]);
  let searchPostal="",searchCity="";
  const onlineSearches=[];
  const fold=v=>String(v||"").normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const matching=(id,query)=>{
    const q=fold(query);if(q.length<2)return [];
    const words=q.split(" "), kind=id.startsWith("meeting")?"meeting":id;
    const local=kind==="meeting"?allPublic:(publicDirectory[kind]||[]);
    const candidates=[...(optionsMap.get(id)||[]).map(o=>o.item),...local];
    const found=new Map();
    for(const item of candidates){
      const name=fold(item.name),address=fold(item.address),full=name+" "+address;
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
  const steps=["lookup-title","services-title","contacts-title","download-title"];
  function showStep(n,focus=true){
    currentStep=n;maxStep=Math.max(maxStep,n);
    for(let i=0;i<steps.length;i++){
      byId("step-"+i).hidden=i!==n;
      const btn=byId("progress-"+i);
      btn.className=i===n?"active":i<maxStep?"visited":"";
      if(i===n)btn.setAttribute("aria-current","step");else btn.removeAttribute("aria-current");
    }
    if(n===3){
      const count=[...inputMap.values()].filter(input=>input.value.trim()).length;
      byId("review-summary").textContent=count?"Votre plan contient les renseignements saisis. Les autres espaces sont prêts à être complétés.":"Votre fiche est prête; vous pouvez écrire les renseignements après impression.";
    }
    if(focus){byId(steps[n]).focus(); byId("editor").scrollIntoView({block:"start",behavior:"instant"});}
  }
  for(let i=0;i<steps.length;i++)byId("progress-"+i).addEventListener("click",()=>showStep(i));
  for(let i=1;i<steps.length;i++)byId("back-"+i).addEventListener("click",()=>showStep(i-1));
  for(let i=1;i<steps.length-1;i++)byId("next-"+i).addEventListener("click",()=>showStep(i+1));
  byId("skip-location").addEventListener("click",()=>showStep(1));
  byId("change-location").addEventListener("click",()=>showStep(0));
  byId("review-services").addEventListener("click",()=>showStep(1));
  function showSource(id,item){
    const box=sourceMap.get(id),anchor=el("a",item.source==="https://www.geoapify.com/"?"Geoapify":"Source");
    if(!box)return;
    try{const u=new URL(item.source);if(u.protocol!=="https:")throw Error();anchor.href=u.href;anchor.target="_blank";anchor.rel="noopener noreferrer";box.replaceChildren(anchor);if(item.source==="https://www.geoapify.com/"){const osm=el("a","© OpenStreetMap");osm.href="https://www.openstreetmap.org/copyright";osm.target="_blank";osm.rel="noopener";box.append(document.createTextNode(" | "),osm);}}
    catch{box.textContent="";}
  }
  function applySuggestion(id,item,historical,explicit=false){
    const row=rowMap.get(id);if(!row)return false;
    const entries=row.slice(2).map((label,j)=>[id+"-"+j,typeof item[fieldKeys[label]]==="string"?item[fieldKeys[label]].replace(/[—–]/g,"-"):""]);
    if(!explicit&&entries.some(([k])=>inputMap.get(k)?.value.trim()))return false;
    // Selection is an intentional change. Manual edits to a service are preserved when a new postal lookup runs.
    entries.forEach(([key,value])=>{const input=inputMap.get(key);if(input)input.value=value.slice(0,input.maxLength);});
    origins.set(id,{entries:entries.map(([k])=>[k,inputMap.get(k)?.value||""]),source:item.source,historical,edited:false});
    showSource(id,item);
    return true;
  }
  function attachAutocomplete(id,input,label,wrap){
    if(!["hospital","clsc","police","meeting1","meeting2","pharmacy"].includes(id)||!["Nom","Adresse"].includes(label))return;
    const list=el("datalist");list.id=input.id+"-list";input.setAttribute("list",list.id);
    let matches=new Map();
    input.addEventListener("input",()=>{
      if(matches.has(input.value)){
        const item=matches.get(input.value);matches=new Map();list.replaceChildren();
        if(applySuggestion(id,item,true,true)){if(selectMap.has(id))selectMap.get(id).select.value="";return;}
      }
      matches=new Map();list.replaceChildren();
      for(const item of matching(id,input.value)){
        const base=label==="Adresse"?item.address:item.name;
        if(!base)continue;
        const value=matches.has(base)?base+" ("+(item.postal_code||item.address)+")":base;
        if(matches.has(value))continue;
        const option=el("option");option.value=value;option.label=label==="Adresse"?item.name:(item.address||item.name);
        list.append(option);matches.set(value,item);
      }
    });
    wrap.append(list);
  }
  function attachOnlineSearch(id,container){
    if(!["hospital","clsc","police","pharmacy","municipality","meeting1","meeting2"].includes(id))return;
    const details=el("details","","place-search");details.hidden=true;onlineSearches.push(details);
    details.append(el("summary","Chercher un autre lieu public"));
    const label=el("label","Nom ou adresse du lieu public");const input=el("input");
    input.id=id+"-public-search";label.htmlFor=input.id;input.maxLength=100;input.autocomplete="off";
    const notice=el("p","Recherche en ligne : saisissez uniquement un lieu public, pas une adresse personnelle.","hint");
    const status=el("p","","hint");status.setAttribute("role","status");const results=el("div","","place-results");
    const attribution=el("p","","hint");const geo=el("a","Geoapify");geo.href="https://www.geoapify.com/";geo.target="_blank";geo.rel="noopener";const osm=el("a","© OpenStreetMap");osm.href="https://www.openstreetmap.org/copyright";osm.target="_blank";osm.rel="noopener";attribution.append(geo,document.createTextNode(" | "),osm);
    details.append(notice,label,input,status,results,attribution);container.append(details);
    let timer,version=0;
    input.addEventListener("input",()=>{
      clearTimeout(timer);const current=++version,query=input.value.trim();results.replaceChildren();status.textContent="";
      if(query.length<3)return;
      timer=setTimeout(async()=>{
        status.textContent="Recherche en cours...";
        try{
          const res=await fetch("/api/preparation/places",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query,city:searchCity})});
          if(current!==version)return;
          if(!res.ok)throw Error();
          const data=await res.json();if(current!==version)return;
          status.textContent=data.places?.length?"Choisissez un lieu.":"Aucun lieu trouvé. Vous pouvez le saisir à la main.";
          for(const item of data.places||[]){
            const button=el("button","","place-result");button.type="button";
            button.append(el("strong",item.name),el("span",item.address));
            button.addEventListener("click",async()=>{
              if(!applySuggestion(id,item,false,true))return;
              if(selectMap.has(id))selectMap.get(id).select.value="";
              const selection=origins.get(id);
              input.value="";results.replaceChildren();details.open=false;status.textContent="";++version;
              if(!item.phone&&inputMap.has(id+"-2")&&!id.startsWith("meeting")){
                try{
                  const res=await fetch("/api/preparation/places",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({place_id:item.place_id})});
                  if(!res.ok)return;const data=await res.json();
                  if(origins.get(id)===selection&&!selection.edited&&typeof data.phone==="string"&&data.phone){inputMap.get(id+"-2").value=data.phone;selection.entries=selection.entries.map(([k,v])=>[k,k===id+"-2"?data.phone:v]);}
                }catch{}
              }
            });
            results.append(button);
          }
        }catch{if(current===version)status.textContent="Recherche indisponible. Saisissez le lieu à la main.";}
      },650);
    });
    details.addEventListener("toggle",()=>{if(!details.open){clearTimeout(timer);++version;}});
  }
  for(const [i,g] of groups.entries()){
    if(!onlineGroups.has(i))continue;
    const section=el("div","","group");
    if(i===2)section.append(el("p",g.hint,"hint"));
    for(const [id,title,...labels] of g.rows){
      const f=el("fieldset"); f.append(el("legend",title));const fields=el("div","","fields");
      if(["hospital","clsc","police"].includes(id)){
        const choice=el("div","","suggestion-choice");choice.hidden=true;
        const label=el("label","Changer de lieu");label.htmlFor=id+"-choices";
        const select=el("select");select.id=id+"-choices";choice.append(label,select);
        selectMap.set(id,{choice,select});
        select.addEventListener("change",()=>{
          const option=optionsMap.get(id)?.[Number(select.value)];
          if(select.value===""||!option)return;
          if(!applySuggestion(id,option.item,option.historical,true))select.value="";
        });
        f.append(choice);
      }
      labels.forEach((label,j)=>{
        const wrap=el("div","","field"), l=el("label",label), input=el("input");
        input.id=id+"-"+j;l.htmlFor=input.id;input.maxLength=label==="Adresse"||id==="medical"?150:100;input.autocomplete="off";
        input.type=label==="Téléphone"?"tel":"text";inputMap.set(id+"-"+j,input);
        input.addEventListener("input",()=>{
          if(selectMap.has(id))selectMap.get(id).select.value="";
          if(origins.has(id)){const origin=origins.get(id);origin.edited=true;if(origin.source!=="https://www.geoapify.com/")sourceMap.get(id).textContent="";}
        });
        wrap.append(l,input);attachAutocomplete(id,input,label,wrap);fields.append(wrap);
      });
      const source=el("p","","source");sourceMap.set(id,source);f.append(fields,source);attachOnlineSearch(id,f);section.append(f);
    }
    byId("group-"+i).append(section);
  }
  for(const [number,reason,site] of numbers){
    const r=el("div","","number"),left=el("div"),right=el("div");
    left.append(el("strong",number));right.append(el("div",reason),el("span",site));r.append(left,right);byId("numbers").append(r);
  }
  const form=byId("lookup"),status=byId("lookup-status"),searchButton=byId("lookup-button");
  function fillChoices(kind,items,ai){
    const entry=selectMap.get(kind);if(!entry)return;
    const choices=(items||[]).slice(0,2).map(item=>({item,historical:true}));
    if(ai){
      const same=choices.find(c=>fold(c.item.name)===fold(ai.name)&&fold(c.item.address)===fold(ai.address));
      if(same){same.item={...same.item,phone:ai.phone||same.item.phone,source:ai.source};same.historical=false;}
      else choices.push({item:ai,historical:false});
    }
    optionsMap.set(kind,choices);
    entry.select.replaceChildren();
    const manual=el("option","Autre lieu (saisie manuelle)");manual.value="";entry.select.append(manual);
    choices.forEach(({item,historical},i)=>{
      let suffix=typeof item.distance_km==="number"?" ("+item.distance_km.toLocaleString("fr-CA")+" km)":historical?"":" (autre suggestion)";
      const option=el("option",item.name+suffix);option.value=String(i);entry.select.append(option);
    });
    entry.choice.hidden=!choices.length;
    if(choices.length&&applySuggestion(kind,choices[0].item,choices[0].historical))entry.select.value="0";
    else entry.select.value="";
  }
  form.addEventListener("submit",async e=>{
    e.preventDefault();const postal=byId("postal").value.toUpperCase().replace(/ /g,"");
    if(!/^[GHJ][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9]$/.test(postal)){
      status.textContent="Entrez un code postal valide du Québec (ex. H7N 1A1).";return;
    }
    if(origins.size&&!window.confirm("Actualiser les suggestions de recherche ? Vos champs modifiés ou remplis à la main seront conservés."))return;
    searchButton.disabled=true;status.textContent="Recherche des services à proximité…";
    try{
      const response=await fetch("/api/preparation/services",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({postal_code:postal,local_only:byId("local-only").checked})});
      if(!response.ok)throw new Error("lookup");
      const data=await response.json(),services=data.services||{},candidates=data.candidates||{};
      searchPostal=postal;searchCity=typeof data.city==="string"?data.city:"";
      for(const search of onlineSearches)search.hidden=!data.places_enabled;
      // Replace only untouched previous suggestions; a manually edited service stays intact.
      for(const [id,previous] of origins){
        if(previous.edited)continue;
        for(const [key,val] of previous.entries)if(inputMap.get(key).value===val)inputMap.get(key).value="";
        sourceMap.get(id).textContent="";origins.delete(id);
      }
      for(const kind of selectMap.keys())fillChoices(kind,candidates[kind],services[kind]);
      // Services default to the closest public directory option; manual edits are preserved.
      for(const id of ["pharmacy","municipality","radio"]){if(services[id])applySuggestion(id,services[id],false);}
      locationLabel=postal.slice(0,3)+" "+postal.slice(3);
      byId("location-summary").textContent=locationLabel;
      const distanceNote=data.location_status==="postal_centroid"?"Distances estimées à vol d’oiseau depuis le centre du code postal.":"Coordonnées du code postal indisponibles : pistes du secteur, sans distance calculée.";
      const aiNote=data.search_status==="lookup_unavailable"?" Certains services n’ont pas pu être trouvés. Vous pouvez les compléter à la main.":"";
      byId("service-status").textContent=distanceNote+aiNote;
      status.textContent="Recherche terminée.";
      if(currentStep===0)showStep(1);
    }catch{status.textContent="La recherche est indisponible. Vous pouvez toujours remplir et télécharger votre plan à la main.";}
    finally{searchButton.disabled=false;}
  });
  showStep(0,false);
  function documentData(blank){
    return groups.map(g=>({title:g.title,hint:g.hint,rows:g.rows.map(([id,title,...labels])=>({
      title,fields:labels.map((label,j)=>({label,value:blank?"":(inputMap.get(id+"-"+j)?.value.trim()||"")})),
      source:!blank&&origins.has(id)&&(!origins.get(id).edited||origins.get(id).source==="https://www.geoapify.com/")&&origins.get(id).source?(origins.get(id).source==="https://www.geoapify.com/"?"Geoapify, © OpenStreetMap (openstreetmap.org/copyright)":new URL(origins.get(id).source).hostname):""
    }))}));
  }
  function download(mobile,blank){
    try{
      const bytes=P.build(documentData(blank),numbers,mobile);
      const url=URL.createObjectURL(new Blob([bytes],{type:"application/pdf"}));
      const a=el("a");a.href=url;a.download="infocivic-plan-urgence-"+(blank?"vierge":mobile?"mobile":"impression")+".pdf";document.body.append(a);a.click();a.remove();
      setTimeout(()=>URL.revokeObjectURL(url),30000);
      document.getElementById("download-status").textContent="PDF généré. Enregistrez-le sur votre appareil et vérifiez son ouverture hors ligne.";
    }catch{document.getElementById("download-status").textContent="Impossible de créer le PDF. Réessayez avec des champs plus courts.";}
  }
  document.getElementById("mobile").addEventListener("click",()=>download(true,false));
  document.getElementById("print").addEventListener("click",()=>download(false,false));
  document.getElementById("blank").addEventListener("click",()=>download(false,true));
})();
