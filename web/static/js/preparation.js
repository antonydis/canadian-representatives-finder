"use strict";
(() => {
  const P = window.PlanPDF;
  const groups = [
    {title:"Mes services essentiels", hint:"Vérifiez les heures, les coordonnées et le territoire. Un CLSC ne remplace pas les urgences hospitalières.", rows:[
      ["hospital","Hôpital avec service d’urgence","Nom","Adresse","Téléphone"],
      ["clsc","CLSC","Nom","Adresse","Téléphone"],
      ["pharmacy","Pharmacie habituelle","Nom","Adresse","Téléphone"],
      ["police","Police — hors urgence","Nom","Adresse","Téléphone"],
      ["municipality","Services municipaux","Nom","Adresse","Téléphone"],
      ["radio","Radio locale AM/FM","Nom","Fréquence"],
      ["radio2","Radio de rechange","Nom","Fréquence"]]},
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
  const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
  const byId=id=>document.getElementById(id);
  let currentStep=0, maxStep=0, locationLabel="Non renseignée";
  const steps=["lookup-title","services-title","contacts-title","needs-title","download-title"];
  function showStep(n,focus=true){
    currentStep=n;maxStep=Math.max(maxStep,n);
    for(let i=0;i<steps.length;i++){
      byId("step-"+i).hidden=i!==n;
      const btn=byId("progress-"+i);
      btn.className=i===n?"active":i<maxStep?"visited":"";
      if(i===n)btn.setAttribute("aria-current","step");else btn.removeAttribute("aria-current");
    }
    if(n===4){
      const count=[...inputMap.values()].filter(input=>input.value.trim()).length;
      byId("review-summary").textContent=count?count+" renseignement(s) complété(s). Vous pouvez conserver les champs vides.":"Votre fiche est prête; vous pouvez écrire les renseignements après impression.";
    }
    if(focus){byId(steps[n]).focus(); byId("editor").scrollIntoView({block:"start",behavior:"instant"});}
  }
  for(let i=0;i<steps.length;i++)byId("progress-"+i).addEventListener("click",()=>showStep(i));
  for(let i=1;i<5;i++)byId("back-"+i).addEventListener("click",()=>showStep(i-1));
  for(let i=1;i<4;i++)byId("next-"+i).addEventListener("click",()=>showStep(i+1));
  byId("skip-location").addEventListener("click",()=>showStep(1));
  byId("change-location").addEventListener("click",()=>showStep(0));
  byId("review-services").addEventListener("click",()=>showStep(1));
  function showSource(id,item,historical=false,edited=false){
    const box=sourceMap.get(id),anchor=el("a","Consulter la source");
    const note=edited?"Coordonnées modifiées : à vérifier. ":historical?
      (id==="hospital"?"Répertoire 2020 — service d’urgence non confirmé. ":id==="police"?"Répertoire — juridiction et téléphone à confirmer. ":"Répertoire 2020 — coordonnées à confirmer. "):
      "Suggestion IA — vérifiez les renseignements. ";
    try{const u=new URL(item.source);if(u.protocol!=="https:")throw Error();anchor.href=u.href;anchor.target="_blank";anchor.rel="noopener noreferrer";box.replaceChildren(document.createTextNode(note),anchor);}
    catch{box.textContent=note;}
  }
  function applySuggestion(id,item,historical,explicit=false){
    const row=groups[0].rows.find(r=>r[0]===id);if(!row)return false;
    const entries=row.slice(2).map((label,j)=>[id+"-"+j,typeof item[fieldKeys[label]]==="string"?item[fieldKeys[label]]:""]);
    if(entries.some(([k])=>inputMap.get(k).value.trim())){
      if(!explicit)return false;
      if(!window.confirm("Remplacer les renseignements de ce service par ceux de l’établissement sélectionné ?"))return false;
    }
    entries.forEach(([key,value])=>{inputMap.get(key).value=value.slice(0,inputMap.get(key).maxLength);});
    origins.set(id,{entries:entries.map(([k])=>[k,inputMap.get(k).value]),source:item.source,historical,edited:false});
    showSource(id,item,historical);
    return true;
  }
  for(const [i,g] of groups.entries()){
    const section=el("div","","group");
    if(i!==0)section.append(el("h3",g.title,"group-title"));
    section.append(el("p",g.hint,"hint"));
    for(const [id,title,...labels] of g.rows){
      const f=el("fieldset"); f.append(el("legend",title));const fields=el("div","","fields");
      if(["hospital","clsc","police"].includes(id)){
        const choice=el("div","","suggestion-choice");choice.hidden=true;
        const label=el("label","Établissement proposé");label.htmlFor=id+"-choices";
        const select=el("select");select.id=id+"-choices";choice.append(label,select);
        const note=el("p","","hint");choice.append(note);
        selectMap.set(id,{choice,select,note});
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
          if(origins.has(id)){const origin=origins.get(id);origin.edited=true;showSource(id,origin,origin.historical,true);}
        });
        wrap.append(l,input);fields.append(wrap);
      });
      const source=el("p","","source");sourceMap.set(id,source);f.append(fields,source);section.append(f);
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
    if(ai&&!choices.some(c=>c.item.name===ai.name&&c.item.address===ai.address&&c.item.phone===ai.phone))choices.push({item:ai,historical:false});
    optionsMap.set(kind,choices);
    entry.select.replaceChildren();
    const manual=el("option","Sélectionner ou saisir à la main");manual.value="";entry.select.append(manual);
    choices.forEach(({item,historical},i)=>{
      let suffix=typeof item.distance_km==="number"?" — "+item.distance_km.toLocaleString("fr-CA")+" km":historical?" — "+item.match:" — suggestion IA";
      const option=el("option",item.name+suffix);option.value=String(i);entry.select.append(option);
    });
    entry.choice.hidden=!choices.length;
    entry.note.textContent=kind==="hospital"?"Répertoire 2020 : confirmez la présence d’un service d’urgence.":kind==="police"?"Pistes du secteur : distances disponibles selon la géolocalisation des postes. Vérifiez la juridiction et le numéro hors urgence.":"Répertoire 2020 : confirmez les coordonnées.";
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
      // Replace only untouched previous suggestions; a manually edited service stays intact.
      for(const [id,previous] of origins){
        if(previous.edited)continue;
        for(const [key,val] of previous.entries)if(inputMap.get(key).value===val)inputMap.get(key).value="";
        sourceMap.get(id).textContent="";origins.delete(id);
      }
      for(const kind of selectMap.keys())fillChoices(kind,candidates[kind],services[kind]);
      // Health/police entries are chosen by the user so older or farther AI results never silently override proximity.
      let num=0;
      for(const id of ["pharmacy","municipality","radio"]){if(services[id]&&applySuggestion(id,services[id],false))num++;}
      locationLabel=postal.slice(0,3)+" "+postal.slice(3);
      byId("location-summary").textContent=locationLabel;
      const distanceNote=data.location_status==="postal_centroid"?"Distances estimées à vol d’oiseau depuis le centre du code postal.":"Coordonnées du code postal indisponibles : pistes du secteur, sans distance calculée.";
      const aiNote=data.search_status==="lookup_unavailable"?" Recherche web indisponible; vous pouvez tout compléter à la main.":num?" "+num+" suggestion(s) IA ajoutée(s).":"";
      byId("service-status").textContent=distanceNote+aiNote;
      status.textContent="Recherche terminée.";
      if(currentStep===0)showStep(1);
    }catch{status.textContent="La recherche est indisponible. Vous pouvez toujours remplir et télécharger votre plan à la main.";}
    finally{searchButton.disabled=false;}
  });
  showStep(0,false);
  function documentData(blank){
    return groups.map(g=>({title:g.title,hint:g.hint,rows:g.rows.map(([id,title,...labels])=>({
      title,fields:labels.map((label,j)=>({label,value:blank?"":inputMap.get(id+"-"+j).value.trim()})),
      source:!blank&&origins.has(id)?new URL(origins.get(id).source).hostname+(origins.get(id).historical?(id==="hospital"?" — urgence non confirmée":id==="police"?" — juridiction non confirmée":" — coordonnées à confirmer"):""):""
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
