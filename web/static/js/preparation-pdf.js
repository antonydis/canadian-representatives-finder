/* Minimal, dependency-free PDF writer. Standard Helvetica + WinAnsi, all data stays local.
   Letter uses 2 columns per intended side; long values flow onto extra pages without clipping.
   Mobile uses one column and larger text. Unsupported characters are transliterated or replaced. */
(function(root){
  "use strict";
  const cp={"€":128,"‚":130,"ƒ":131,"„":132,"…":133,"†":134,"‡":135,"ˆ":136,"‰":137,"Š":138,"‹":139,"Œ":140,"Ž":142,"‘":145,"’":146,"“":147,"”":148,"•":149,"–":150,"—":151,"˜":152,"™":153,"š":154,"›":155,"œ":156,"ž":158,"Ÿ":159,"\u202f":32};
  function encoded(v){
    return Array.from(String(v).normalize("NFC"),c=>{
      const n=c.codePointAt(0); if(n>=32&&n<=255)return n;
      if(cp[c]!==undefined)return cp[c];
      const a=c.normalize("NFKD").replace(/[\u0300-\u036f]/g,"");return a.length===1&&a.charCodeAt(0)<128?a.charCodeAt(0):63;
    });
  }
  const hex=v=>encoded(v).map(x=>x.toString(16).padStart(2,"0")).join("");
  function width(s,size){return Array.from(s).reduce((a,c)=>a+("ilI.,:;!|' ".includes(c)?.27:"MW@%".includes(c)?.94:".mw".includes(c)?.79:.61)*size,0);}
  function wrap(s,w,size){
    const lines=[];let line="";
    for(const word of String(s||"").split(/\s+/)){
      if(line&&width(line+" "+word,size)<=w){line+=" "+word;continue;}
      if(line)lines.push(line);line="";
      for(const char of word){if(line&&width(line+char,size)>w){lines.push(line);line="";}line+=char;}
    }
    if(line)lines.push(line);return lines;
  }
  function build(groups,numbers,mobile){
    const W=mobile?360:612,H=mobile?640:792,margin=mobile?20:28,gap=18,cw=mobile?W-2*margin:(W-2*margin-gap)/2;
    const fs=mobile?13:9,lh=mobile?17:11,top=mobile?95:87,bottom=H-42;
    const pages=[];
    const text=(cmd,x,y,s,size=fs,bold=false)=>cmd.push("BT /"+(bold?"F2":"F1")+" "+size+" Tf 1 0 0 1 "+x+" "+(H-y)+" Tm <"+hex(s)+"> Tj ET");
    const line=(cmd,x,y,w)=>cmd.push("0.65 G 0.5 w "+x+" "+(H-y)+" m "+(x+w)+" "+(H-y)+" l S 0 G");
    function sectionBlocks(group){
      const blocks=[];
      blocks.push({head:true,lines:[{s:group.title,b:true,size:fs+2},...wrap(group.hint,cw,fs).map(s=>({s}))]});
      for(const row of group.rows){
        const lines=[{s:row.title,b:true}];
        for(const f of row.fields){
          const v=f.value?f.label+" : "+f.value:f.label+" :";
          const split=wrap(v,cw,fs);
          split.forEach((s,i)=>lines.push({s,blank:!f.value&&i===split.length-1&&width(s,fs)<cw*.55}));
          if(!f.value&&width(split[split.length-1],fs)>=cw*.55)lines.push({s:"",blank:true});
        }
        if(row.source)wrap("Suggestion à vérifier : "+row.source,cw,fs).forEach(s=>lines.push({s}));
        blocks.push({lines});
      }return blocks;
    }
    function numberBlocks(){
      const out=[{head:true,lines:[{s:"Quel numéro appeler ?",b:true,size:fs+2}]}];
      numbers.forEach(([n,why,site])=>out.push({lines:[{s:n,b:true},...wrap(why,cw,fs).map(s=>({s})),...wrap(site,cw,fs).map(s=>({s}))]}));
      out.push({lines:wrap("Pour vérifier une panne, utilisez le site officiel ou le numéro du fournisseur. Si les réseaux ne fonctionnent pas, essayez un autre moyen disponible.",cw,fs).map(s=>({s}))});
      return out;
    }
    function paginate(blocks,x){
      const output=[[]];let y=top;
      for(const block of blocks){
        const cost=block.lines.length*lh+block.lines.filter(l=>l.blank).length*(mobile?4:5)+(block.head?6:4);
        if(y+cost>bottom&&y>top){output.push([]);y=top;}
        const cmd=output[output.length-1];
        for(const l of block.lines){
          if(y+lh+(l.blank?5:0)>bottom){output.push([]);y=top;}
          const dest=output[output.length-1];text(dest,x,y,l.s,l.size||fs,l.b);
          if(l.blank){const start=Math.min(cw-35,width(l.s,fs)+5);line(dest,x+start,y+7,cw-start);}
          y+=lh+(l.blank?(mobile?4:5):0);
        }
        y+=block.head?6:4;
      }return output;
    }
    function compose(left,right=[]){
      const a=paginate(left,margin),b=mobile?[]:paginate(right,margin+cw+gap);
      for(let i=0;i<Math.max(a.length,b.length);i++)pages.push([...(a[i]||[]),...(b[i]||[])]);
    }
    const sections=groups.map(sectionBlocks);
    const actions=[{head:true,lines:[{s:"Mes réflexes en cas de crise",b:true,size:fs+2}]}];
    for(const tip of [
      "Avant : testez vos cartes, documents et accès hors ligne. Chargez vos batteries et préparez une radio.",
      "Pendant : vérifiez les annonces auprès de sources officielles. Ne désactivez pas les protections de vos appareils.",
      "Si un paiement échoue ou reste incertain, ne le répétez pas immédiatement. Notez la référence et contactez votre banque.",
      "Notez vos opérations hors ligne. Après le rétablissement confirmé, vérifiez vos comptes et mises à jour.",
      "Conservez ce plan sur votre appareil et sur papier. Testez-le régulièrement."
    ])actions.push({lines:wrap(tip,cw,fs).map(s=>({s}))});
    if(mobile)compose([...numberBlocks(),...sections.flat(),...actions]);
    else{
      compose([...numberBlocks(),...sections[1]],sections[0]);
      compose([...sections[2],...sections[3],...sections[5]],[...sections[4],...actions]);
    }
    const date=new Date().toISOString().slice(0,10);
    const objects=["<< /Type /Catalog /Pages 2 0 R >>","", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
    const refs=[];
    pages.forEach((content,i)=>{
      const cmd=[];
      text(cmd,margin,24,"INFOCIVIC.CA | PRÉPARATION AUX URGENCES",mobile?9:10,true);
      text(cmd,margin,47,"Mon plan d’urgence numérique",mobile?18:22,true);
      text(cmd,margin,65,"Créé le "+date+" · Vérifiez les coordonnées.",mobile?10:9);
      cmd.push(...content);
      line(cmd,margin,H-35,W-2*margin);
      text(cmd,margin,H-22,"InfoCivic — ressource indépendante · ITSAP.10.009",mobile?8:9);
      text(cmd,W-margin-30,H-10,(i+1)+" / "+pages.length,8);
      const page=objects.length+1,stream=page+1;refs.push(page+" 0 R");
      objects.push("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+W+" "+H+"] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents "+stream+" 0 R >>");
      const body=cmd.join("\n");objects.push("<< /Length "+body.length+" >>\nstream\n"+body+"\nendstream");
    });
    objects[1]="<< /Type /Pages /Count "+pages.length+" /Kids ["+refs.join(" ")+"] >>";
    let out="%PDF-1.4\n",offsets=[0];
    objects.forEach((obj,i)=>{offsets.push(out.length);out+=(i+1)+" 0 obj\n"+obj+"\nendobj\n";});
    const xref=out.length;out+="xref\n0 "+offsets.length+"\n0000000000 65535 f \n";
    offsets.slice(1).forEach(n=>{out+=String(n).padStart(10,"0")+" 00000 n \n";});
    out+="trailer\n<< /Size "+offsets.length+" /Root 1 0 R >>\nstartxref\n"+xref+"\n%%EOF\n";
    return new TextEncoder().encode(out);
  }
  root.PlanPDF={build};
})(typeof window==="undefined"?globalThis:window);
