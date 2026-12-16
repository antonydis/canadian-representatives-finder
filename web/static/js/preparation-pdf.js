/* Printable Letter PDF, generated entirely on-device. Standard vector brand mark and Helvetica. */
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
  const widths=[[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584,761,556,556,222,556,333,1000,556,556,333,1000,667,333,1000,556,611,556,556,222,222,333,333,350,556,1000,333,1000,500,333,944,556,500,667,278,333,556,556,556,556,260,556,333,737,370,556,584,333,737,333,400,584,333,333,333,556,537,278,333,333,365,556,834,834,834,611,667,667,667,667,667,667,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,500,556,556,556,556,278,278,278,278,556,556,556,556,556,556,556,584,611,556,556,556,556,500,556,500],[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584,761,556,611,278,556,500,1000,556,556,333,1000,667,333,1000,611,611,611,611,278,278,500,500,350,556,1000,333,1000,556,333,944,611,500,667,278,333,556,556,556,556,280,556,333,737,370,556,584,333,737,333,400,584,333,333,333,611,556,278,333,333,365,556,834,834,834,611,722,722,722,722,722,722,1000,722,667,667,667,667,278,278,278,278,722,722,778,778,778,778,778,584,778,722,722,722,722,667,667,611,556,556,556,556,556,556,889,556,556,556,556,556,278,278,278,278,611,611,611,611,611,611,611,584,611,611,611,611,611,556,611,556]];
  function width(s,size,bold=false){return encoded(s).reduce((n,c)=>n+(widths[bold?1:0][c-32]||556)*size/1000,0);}
  function wrap(s,w,size,bold=false){
    const lines=[];let line="";
    for(const word of String(s||"").split(/\s+/).filter(Boolean)){
      if(line&&width(line+" "+word,size,bold)<=w){line+=" "+word;continue;}
      if(line)lines.push(line);line="";
      for(const char of word){if(line&&width(line+char,size,bold)>w){lines.push(line);line="";}line+=char;}
    }
    if(line)lines.push(line);return lines;
  }
  function build(groups,numbers){
    const W=612,H=792,margin=30,gap=22,cw=(W-2*margin-gap)/2,top=111,bottom=748;
    const navy="0.149 0.216 0.290",ink="0.125 0.169 0.208",muted="0.322 0.392 0.459",red="0.8 0 0",pale="0.946 0.957 0.970",rule="0.75 0.79 0.83",white="1 1 1";
    const pages=[];
    const fmt=n=>Number(n.toFixed(2));
    const text=(cmd,x,y,s,size=10,bold=false,color=ink)=>cmd.push(color+" rg BT /"+(bold?"F2":"F1")+" "+size+" Tf 1 0 0 1 "+fmt(x)+" "+fmt(H-y)+" Tm <"+hex(s)+"> Tj ET");
    const rect=(cmd,x,y,w,h,fill,stroke)=>cmd.push((fill?fill+" rg ":"")+(stroke?stroke+" RG 0.7 w ":"")+fmt(x)+" "+fmt(H-y-h)+" "+fmt(w)+" "+fmt(h)+" re "+(fill&&stroke?"B":fill?"f":"S"));
    const line=(cmd,x,y,w,color=rule,weight=.55)=>cmd.push(color+" RG "+weight+" w "+fmt(x)+" "+fmt(H-y)+" m "+fmt(x+w)+" "+fmt(H-y)+" l S");
    const lines=(cmd,x,y,items,size,leading,bold=false,color=ink)=>{for(const s of items){text(cmd,x,y,s,size,bold,color);y+=leading;}return y;};
    function heading(title,hint){
      const titleLines=wrap(title,cw-20,12,true),hintLines=wrap(hint,cw-2,9.3);
      const barH=14*titleLines.length+9, height=barH+5+hintLines.length*11.3+5;
      return {height,draw(cmd,x,y){
        rect(cmd,x,y,cw,barH,pale);rect(cmd,x,y,3,barH,navy);
        lines(cmd,x+10,y+15,titleLines,12,14,true,navy);
        if(hintLines.length)lines(cmd,x+1,y+barH+13,hintLines,9.3,11.3,false,muted);
      }};
    }
    function rowBlock(row){
      const titleLines=wrap(row.title,cw,10.3,true),layout=[];
      let h=titleLines.length*12+4;
      for(const field of row.fields){
        const label=field.label+" :";
        const value=String(field.value||"").trim();
        if(value){
          const parts=wrap(label+" "+value,cw,10);
          layout.push({parts});h+=parts.length*12.5;
        }else{
          const multiple=/Médicaments|Emplacement des copies/.test(field.label);
          const labelW=width(label,9.7);
          if(multiple||labelW>cw*.58){
            const parts=wrap(label,cw,9.7);
            const count=/Médicaments/.test(field.label)?3:2;
            layout.push({parts,blankLines:count});h+=parts.length*12+count*16;
          }else{layout.push({label,labelW});h+=18;}
        }
      }
      const source=row.source?wrap("Source : "+row.source,cw,7.8):[];
      h+=source.length*9.2+7;
      return {height:h,draw(cmd,x,y){
        let cursor=lines(cmd,x,y+10.5,titleLines,10.3,12,true,navy)+2;
        for(const item of layout){
          if(item.label){
            text(cmd,x,cursor,item.label,9.7,false,muted);
            line(cmd,x+item.labelW+5,cursor+4,cw-item.labelW-5);
            cursor+=18;
          }else{
            cursor=lines(cmd,x,cursor,item.parts,item.blankLines?9.7:10,item.blankLines?12:12.5,false,item.blankLines?muted:ink);
            for(let j=0;j<(item.blankLines||0);j++){line(cmd,x,cursor+5,cw);cursor+=16;}
          }
        }
        if(source.length)lines(cmd,x,cursor,source,7.8,9.2,false,muted);
        line(cmd,x,y+h-3,cw,"0.87 0.89 0.91",.45);
      }};
    }
    function groupBlocks(group){
      const header=heading(group.title,group.hint),rows=group.rows.map(rowBlock);
      // Keep the section title and its first item together at a page break.
      const first=rows.shift();
      return first?[{height:header.height+first.height,draw(cmd,x,y){header.draw(cmd,x,y);first.draw(cmd,x,y+header.height);}},...rows]:[header];
    }
    function numberBlocks(){
      const h=heading("Numéros utiles au Québec","Gardez ces numéros à portée de main.");
      const cells=numbers.map(([n,why,site])=>{
        const labelW=84,reason=wrap(why,cw-labelW-5,9.5),url=wrap(site,cw-labelW-5,7.9);
        const height=Math.max(26,reason.length*11+url.length*9+7);
        return {height,draw(cmd,x,y){
          text(cmd,x,y+11,n,10.3,true,n==="911"?red:navy);
          let yy=lines(cmd,x+labelW,y+10.5,reason,9.5,11);
          lines(cmd,x+labelW,yy,url,7.9,9,false,muted);
          line(cmd,x,y+height-2,cw,"0.87 0.89 0.91",.45);
        }};
      });
      return [h,...cells];
    }
    function checklist(){
      const header=heading("Mes réflexes en cas de crise","Cochez les gestes de préparation déjà effectués.");
      const items=[
        ["Avant","J’ai testé mes cartes, documents et accès hors ligne."],
        ["Avant","J’ai préparé une radio à piles, des batteries chargées, de l’argent comptant et des clés physiques."],
        ["Avant","J’ai convenu d’un mot de sécurité avec mes proches. Je le conserve séparément."],
        ["Pendant","Je vérifie les messages auprès de sources officielles. Je garde les protections de mes appareils activées."],
        ["Pendant","Si un paiement est incertain, je note sa référence et je vérifie auprès de ma banque avant de le répéter."],
        ["Après","Je vérifie mes comptes et mes mises à jour une fois le rétablissement confirmé."]
      ];
      return [header,...items.map(([stage,tip],i)=>{
        const parts=wrap(stage+" : "+tip,cw-18,9.5);
        const height=parts.length*11.5+8;
        return {height,draw(cmd,x,y){
          if(i<3)rect(cmd,x+1,y+2,9,9,null,navy);
          else rect(cmd,x+3,y+5,4,4,navy);
          lines(cmd,x+17,y+10,parts,9.5,11.5);
        }};
      })];
    }
    function paginate(blocks,x){
      const output=[[]];let y=top;
      for(const block of blocks){
        if(y+block.height>bottom&&y>top){output.push([]);y=top;}
        block.draw(output[output.length-1],x,y);y+=block.height;
      }
      return output;
    }
    function compose(left,right,subtitle){
      const a=paginate(left,margin),b=paginate(right,margin+cw+gap);
      for(let i=0;i<Math.max(a.length,b.length);i++)pages.push({content:[...(a[i]||[]),...(b[i]||[])],subtitle:subtitle+(i?" (suite)":"")});
    }
    const sections=groups.map(groupBlocks);
    const height=blocks=>blocks.reduce((sum,b)=>sum+b.height,0);
    const capacity=bottom-top,serviceBlocks=sections[0],meetingBlocks=sections[2];
    let pageOneRight=[...serviceBlocks,...meetingBlocks],pageTwoLeft=[...sections[3],...sections[5]];
    // For longer addresses, move the entire meeting section to the second side if possible.
    // This preserves the two-sided format without reducing text size or clipping.
    let moveMeetings=false,continueMeetings=false;
    if(height(pageOneRight)>capacity){
      if(height([...meetingBlocks,...pageTwoLeft])<=capacity){
        moveMeetings=true;pageOneRight=serviceBlocks;pageTwoLeft=[...meetingBlocks,...pageTwoLeft];
      }else if(meetingBlocks.length>1){
        const continuation=heading("Nos lieux de rassemblement (suite)","");
        const rest=meetingBlocks.slice(1);
        if(height([...serviceBlocks,meetingBlocks[0]])<=capacity&&height([continuation,...rest,...pageTwoLeft])<=capacity){
          continueMeetings=true;pageOneRight=[...serviceBlocks,meetingBlocks[0]];pageTwoLeft=[continuation,...rest,...pageTwoLeft];
        }
      }
    }
    const space=capacity-height(pageTwoLeft);
    if(space>=96){
      const header=heading("Notes utiles","");
      const count=Math.min(6,Math.floor((space-header.height-5)/18));
      pageTwoLeft.push(header,{height:count*18,draw(cmd,x,y){for(let i=0;i<count;i++)line(cmd,x,y+15+i*18,cw);}});
    }
    compose([...numberBlocks(),...sections[1]],pageOneRight,moveMeetings?"Services essentiels et proches":"Services essentiels, proches et lieux de rassemblement");
    compose(pageTwoLeft,[...sections[4],...checklist()],moveMeetings||continueMeetings?"Lieux de rassemblement, communication et besoins essentiels":"Communication, besoins essentiels et réflexes");
    const date=new Date().toISOString().slice(0,10);
    const objects=["<< /Type /Catalog /Pages 2 0 R >>","", "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>","<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>"];
    const refs=[];
    pages.forEach(({content,subtitle},i)=>{
      const cmd=[];
      // InfoCivic favicon as a sharp, printable vector mark, plus website wordmark and red identity accent.
      const lx=margin,ly=22,scale=.42;
      rect(cmd,lx,ly,64*scale,64*scale,navy);
      for(const [x,y,w,h] of [[14,14,7,36],[28,14,24,7],[28,21,7,22],[28,43,24,7]])rect(cmd,lx+x*scale,ly+y*scale,w*scale,h*scale,white);
      line(cmd,lx+14*scale,ly+54*scale,38*scale,red,4*scale);
      text(cmd,lx+36,ly+15,"Infocivic",17,true,navy);rect(cmd,lx+36,ly+20,64,3,red);
      const label="INFOCIVIC.CA";text(cmd,W-margin-width(label,9,true),ly+13,label,9,true,muted);
      text(cmd,margin,72,"Mon plan d’urgence numérique",22,true,navy);
      text(cmd,margin,90,subtitle,10.2,false,muted);
      line(cmd,margin,100,W-2*margin,navy,.9);
      cmd.push(...content);
      line(cmd,margin,H-33,W-2*margin,rule,.6);
      text(cmd,margin,H-21,"InfoCivic | Ressource indépendante | Centre canadien pour la cybersécurité (ITSAP.10.009)",7.6,false,muted);
      text(cmd,margin,H-10,"Préparé le "+date+" | Vérifiez les coordonnées. Gardez une copie sur papier et sur votre appareil.",7.7,false,muted);
      const count=(i+1)+" / "+pages.length;text(cmd,W-margin-width(count,8,true),H-10,count,8,true,navy);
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
