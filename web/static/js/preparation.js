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
  const root = document.getElementById("groups"), inputMap = new Map(), sourceMap = new Map(), origins = new Map();
  const el = (tag, text, cls) => { const e=document.createElement(tag); if(text)e.textContent=text;if(cls)e.className=cls;return e; };
  for(const [i,g] of groups.entries()){
    const details=el("details"); details.open=i===0; details.append(el("summary",g.title),el("p",g.hint,"hint"));
    for(const [id,title,...labels] of g.rows){
      const f=el("fieldset"); f.append(el("legend",title)); const fields=el("div","","fields");
      labels.forEach((label,j)=>{
        const wrap=el("div","","field"), l=el("label",label), input=el("input");
        input.id=id+"-"+j; l.htmlFor=input.id; input.maxLength=label==="Adresse"||id==="medical"?150:100; input.autocomplete="off";
        input.type=label==="Téléphone"?"tel":"text"; inputMap.set(id+"-"+j,input);
        input.addEventListener("input",()=>{ if(origins.has(id)){ origins.delete(id); sourceMap.get(id).textContent="Coordonnées modifiées : à vérifier."; } });
        wrap.append(l,input); fields.append(wrap);
      });
      const source=el("p","","source"); sourceMap.set(id,source); f.append(fields,source);details.append(f);
    } root.append(details);
  }
  for(const [number,reason,site] of numbers){
    const r=el("div","","number"), left=el("div"), right=el("div");
    left.append(el("strong",number)); right.append(el("div",reason),el("span",site));r.append(left,right);document.getElementById("numbers").append(r);
  }
  const form=document.getElementById("lookup"), status=document.getElementById("lookup-status");
  form.addEventListener("submit",async e=>{
    e.preventDefault();const postal=document.getElementById("postal").value.toUpperCase().replace(/ /g,"");
    if(!/^[GHJ][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9][ABCEGHJKLMNPRSTVWXYZ][0-9]$/.test(postal)){
      status.textContent="Entrez un code postal valide du Québec (ex. H7N 1A1).";return;
    }
    if(origins.size && !window.confirm("Remplacer les anciennes suggestions de recherche ? Vos autres champs seront conservés."))return;
    const button=form.querySelector("button");button.disabled=true;status.textContent="Recherche des services et de leurs sources…";
    try{
      const response=await fetch("/api/preparation/services",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({postal_code:postal,local_only:document.getElementById("local-only").checked})});
      if(!response.ok)throw new Error("lookup");
      const data=await response.json(), services=data.services||{};
      const local=document.getElementById("local-results");local.replaceChildren();
      const candidates=data.candidates||{};
      const count=Object.values(candidates).reduce((n,rows)=>n+rows.length,0);
      if(count){
        const panel=el("div","","local-result");
        panel.append(el("h3","Pistes de recherche — répertoires publics"),
          el("p","Ces données historiques ne confirment ni l’existence actuelle, ni les urgences, ni le territoire desservi. Elles ne remplissent pas automatiquement le plan.","hint"));
        for(const [kind,section] of [["hospital","Installations hospitalières (urgence non confirmée)"],["clsc","Installations avec mission CLSC"],["police","Police — juridiction et numéro à confirmer"]]){
          if(!candidates[kind]?.length)continue;
          panel.append(el("strong",section));
          const list=el("ul");
          for(const item of candidates[kind]){
            const li=el("li",item.name);li.append(el("small",[item.address,item.phone ? "Tél. du répertoire : " + item.phone : "",item.match].filter(Boolean).join(" • ")));list.append(li);
          }
          panel.append(list);
        }
        const source=el("a","Source : Statistique Canada, ODHF v1.1 (2020)");
        source.href="https://www.statcan.gc.ca/en/lode/databases/odhf";source.target="_blank";source.rel="noopener noreferrer";
        panel.append(source);
        if(candidates.police?.length){
          const policeSource=el("a","Source : Bottin des services de police du Québec (date des données non confirmée)");
          policeSource.href="https://open.canada.ca/data/en/dataset/87bc7be0-a935-454f-a3db-9dae8a8354ba";policeSource.target="_blank";policeSource.rel="noopener noreferrer";
          const line=el("p");line.append(policeSource);panel.append(line);
        }
        local.append(panel);
      }
      // Clear only unchanged earlier suggestions; never clear manually entered information.
      for(const [id,previous] of origins){
        for(const [key,val] of previous.entries)if(inputMap.get(key).value===val)inputMap.get(key).value="";
        sourceMap.get(id).textContent="";
      }
      origins.clear();
      let num=0;
      for(const [id,,...labels] of groups[0].rows){
        const item=services[id];if(!item)continue;
        const entries=labels.map((label,j)=>[id+"-"+j,item[fieldKeys[label]]||""]);
        // Do not mix a manually filled record with a different suggested establishment.
        if(entries.some(([k])=>inputMap.get(k).value.trim()))continue;
        entries.forEach(([key,value])=>{inputMap.get(key).value=value.slice(0,inputMap.get(key).maxLength);});
        origins.set(id,{entries:entries.map(([key])=>[key,inputMap.get(key).value]),source:item.source});
        const box=sourceMap.get(id), anchor=el("a","Consulter la source");
        try{const u=new URL(item.source);if(u.protocol!=="https:")throw Error();anchor.href=u.href;anchor.target="_blank";anchor.rel="noopener noreferrer";box.replaceChildren(document.createTextNode("Suggestion IA avec source — vérifiez chaque renseignement. "),anchor);}
        catch{box.textContent="Suggestion IA avec source — vérifiez chaque renseignement.";}
        num++;
      }
      status.textContent=data.search_status==="local_only"?"Répertoire historique consulté sans IA. Confirmez les renseignements auprès des services officiels.":
        data.search_status==="lookup_unavailable"?"La recherche web est indisponible. Les pistes historiques sont affichées lorsqu’elles existent. Vous pouvez compléter le plan à la main.":
        num?num+" suggestion(s) ajoutée(s). Confirmez les services et complétez les champs manquants.":"Aucune nouvelle suggestion citée. Complétez les champs à la main.";
    }catch{status.textContent="La recherche est indisponible. Vous pouvez toujours remplir et télécharger votre plan manuellement.";}
    finally{button.disabled=false;}
  });
  function documentData(blank){
    return groups.map(g=>({title:g.title,hint:g.hint,rows:g.rows.map(([id,title,...labels])=>({
      title,fields:labels.map((label,j)=>({label,value:blank?"":inputMap.get(id+"-"+j).value.trim()})),
      source:!blank&&origins.has(id)?new URL(origins.get(id).source).hostname:""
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
