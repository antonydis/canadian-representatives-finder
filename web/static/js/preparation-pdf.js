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
  const qrMatrices={"fr":["11111110010011110001001111111","10000010100111110000001000001","10111010111110010111101011101","10111010011100100001001011101","10111010100001010110001011101","10000010110101010111001000001","11111110101010101010101111111","00000000110010100111100000000","11010011001001111001001110110","01010100001100001110011001001","01100110011001001011000101110","11101101100001001001101110110","11011011100011011100111001011","10101001011110000111110000000","11010010010010100010100101111","11110101011011110100000001010","11011111101110010101110000010","00111000110001001000001101001","10000110011001101000111000011","00001000011010010111110010011","10111110111011100001111110100","00000000110000001111100010111","11111110101001101010101010010","10000010010011010001100011111","10111010010011001100111110010","10111010100010100101101111110","10111010011100001110000011101","10000010100111100111111000010","11111110101000001100110001010"],"en":["11111110111010111110001111111","10000010111000001101001000001","10111010101100000100101011101","10111010110101101000001011101","10111010000001010110001011101","10000010100111000101001000001","11111110101010101010101111111","00000000010010100111100000000","11001110000100010100100101111","10100100011010111000101111111","10111011100110110100111010001","00011001101100100100000011011","11001111001010010101110000010","01100101110001111000001111111","01101111010000110000110111101","00101000111010111101001000011","10110110111110010101110000010","11100001101011011010011111011","00000010011111011110001110101","00111101101010010111110010011","11110110011110001100111111001","00000000111110111001100010001","11111110000110010101101011101","10000010110110111100100010010","10111010110010000101111111011","10111010001101011010010000001","10111010001110011100010001111","10000010100110101110110001011","11111110101000001100110001010"]};
  function build(groups,numbers,lang="fr"){
    const t=s=>root.PreparationI18n?.t(s,lang)??s;
    const W=612,H=792,margin=30,gap=22,cw=(W-2*margin-gap)/2,top=111,bottom=748;
    const navy="0.149 0.216 0.290",ink="0.125 0.169 0.208",muted="0.322 0.392 0.459",red="0.8 0 0",pale="0.946 0.957 0.970",rule="0.75 0.79 0.83",white="1 1 1";
    const pages=[];
    const fmt=n=>Number(n.toFixed(2));
    const text=(cmd,x,y,s,size=10,bold=false,color=ink)=>cmd.push(color+" rg BT /"+(bold?"F2":"F1")+" "+size+" Tf 1 0 0 1 "+fmt(x)+" "+fmt(H-y)+" Tm <"+hex(s)+"> Tj ET");
    const rect=(cmd,x,y,w,h,fill,stroke)=>cmd.push((fill?fill+" rg ":"")+(stroke?stroke+" RG 0.7 w ":"")+fmt(x)+" "+fmt(H-y-h)+" "+fmt(w)+" "+fmt(h)+" re "+(fill&&stroke?"B":fill?"f":"S"));
    const line=(cmd,x,y,w,color=rule,weight=.55)=>cmd.push(color+" RG "+weight+" w "+fmt(x)+" "+fmt(H-y)+" m "+fmt(x+w)+" "+fmt(H-y)+" l S");
    const lines=(cmd,x,y,items,size,leading,bold=false,color=ink)=>{for(const s of items){text(cmd,x,y,s,size,bold,color);y+=leading;}return y;};
    function heading(title,hint,w=cw){
      const titleLines=wrap(title,w-20,12,true),hintLines=wrap(hint,w-2,9.3);
      const barH=14*titleLines.length+9, height=barH+5+hintLines.length*11.3+5;
      return {height,draw(cmd,x,y){
        rect(cmd,x,y,w,barH,pale);rect(cmd,x,y,3,barH,navy);
        lines(cmd,x+10,y+15,titleLines,12,14,true,navy);
        if(hintLines.length)lines(cmd,x+1,y+barH+13,hintLines,9.3,11.3,false,muted);
      }};
    }
    function rowBlock(row,compact=false){
      const blankHeight=compact?16:19;
      const titleLines=wrap(row.title,cw,10.3,true),layout=[];
      let h=titleLines.length*12+4;
      for(const field of row.fields){
        const label=field.label+" :";
        const value=String(field.value||"").trim();
        if(value){
          const parts=wrap(label+" "+value,cw,10);
          layout.push({parts});h+=parts.length*12.5;
        }else{
          const multiple=/Médicaments|Medication/.test(field.label);
          const labelW=width(label,9.7);
          if(multiple||labelW>cw*.58){
            const parts=wrap(label,cw,9.7);
            const count=4;
            layout.push({parts,blankLines:count});h+=parts.length*12+count*19;
          }else{layout.push({label,labelW});h+=blankHeight;}
        }
      }
      const source=row.source?wrap(t("Source : ")+row.source,cw,7.8):[];
      h+=source.length*9.2+7;
      return {height:h,draw(cmd,x,y){
        let cursor=lines(cmd,x,y+10.5,titleLines,10.3,12,true,navy)+2;
        for(const item of layout){
          if(item.label){
            text(cmd,x,cursor,item.label,9.7,false,muted);
            line(cmd,x+item.labelW+5,cursor+4,cw-item.labelW-5);
            cursor+=blankHeight;
          }else{
            cursor=lines(cmd,x,cursor,item.parts,item.blankLines?9.7:10,item.blankLines?12:12.5,false,item.blankLines?muted:ink);
            for(let j=0;j<(item.blankLines||0);j++){line(cmd,x,cursor+5,cw);cursor+=19;}
          }
        }
        if(source.length)lines(cmd,x,cursor,source,7.8,9.2,false,muted);
        line(cmd,x,y+h-3,cw,"0.87 0.89 0.91",.45);
      }};
    }
    function groupBlocks(group,compact=false){
      const header=heading(group.title,group.hint),rows=group.rows.map(row=>rowBlock(row,compact));
      // Keep the section title and its first item together at a page break.
      const first=rows.shift();
      return first?[{height:header.height+first.height,draw(cmd,x,y){header.draw(cmd,x,y);first.draw(cmd,x,y+header.height);}},...rows]:[header];
    }
    function numberBlocks(){
      const w=W-2*margin, labelW=143, reasonW=245, siteW=w-labelW-reasonW-12;
      const h=heading(t("Quel numéro appeler ?"),"",w);
      const cells=numbers.map(([n,why,site])=>{
        const label=wrap(n,labelW-8,10.7,true),reason=wrap(why,reasonW-8,10.2),url=wrap(site,siteW,8.7);
        const height=Math.max(23,label.length*13+4,reason.length*12.5+4,url.length*11+4);
        return {height,draw(cmd,x,y){
          lines(cmd,x+1,y+12,label,10.7,13,true,n==="911"?red:navy);
          lines(cmd,x+labelW,y+12,reason,10.2,12.5);
          lines(cmd,x+labelW+reasonW,y+12,url,8.7,11,false,muted);
          line(cmd,x,y+height-2,w,"0.87 0.89 0.91",.45);
        }};
      });
      return [h,...cells];
    }
    // Fixed footer callout, aligned to the page grid and separated from emergency numbers.
    const qrTop=680;
    function drawSharing(cmd){
      const matrix=qrMatrices[lang]||qrMatrices.fr,unit=1.85,size=(matrix.length+8)*unit;
      const left=W-margin-size,top=qrTop;
      rect(cmd,left,top,size,size,white);
      matrix.forEach((row,i)=>Array.from(row).forEach((bit,j)=>{if(bit==="1")rect(cmd,left+(j+4)*unit,top+(i+4)*unit,unit,unit,"0 0 0");}));
      const label=t("Créer ou partager ce plan");
      text(cmd,left-width(label,9,true)-9,top+size/2-2,label,9,true,navy);
      text(cmd,left-width("infocivic.ca",8)-9,top+size/2+11,"infocivic.ca",8,false,muted);
      lines(cmd,margin,top+size/2-2,wrap(t("Page suivante : liste de vérification officielle du gouvernement du Canada."),235,9),9,12,false,muted);
    }
    function paginate(blocks,x,limit=bottom){
      const output=[[]];let y=top;
      for(const block of blocks){
        if(y+block.height>limit&&y>top){output.push([]);y=top;}
        block.draw(output[output.length-1],x,y);y+=block.height;
      }
      return output;
    }
    function compose(left,right,subtitle){
      const a=paginate(left,margin),b=paginate(right,margin+cw+gap);
      for(let i=0;i<Math.max(a.length,b.length);i++)pages.push({content:[...(a[i]||[]),...(b[i]||[])],subtitle:subtitle+(i?t(" (suite)"):"")});
    }
    const sections=groups.map(g=>groupBlocks(g));
    const height=blocks=>blocks.reduce((sum,b)=>sum+b.height,0);
    const capacity=bottom-top;
    // The first side is the personal plan, grouped in the order presented on the website.
    let manualLeft=[...sections[1],...sections[2],...sections[3]],manualRight=[...sections[4],...sections[5]];
    if(height(manualLeft)>capacity)manualLeft=[1,2,3].flatMap(i=>groupBlocks(groups[i],true));
    if(height(manualRight)>capacity)manualRight=[4,5].flatMap(i=>groupBlocks(groups[i],true));
    compose(manualLeft,manualRight,t("Mes renseignements à compléter"));
    // The second side starts with the localized services. The useful numbers are always last.
    const serviceGroup=groups[0],headline=heading(serviceGroup.title,serviceGroup.hint,W-2*margin);
    const rows=serviceGroup.rows.map(row=>rowBlock(row,true));
    let split=3;
    // Keep the original service order while balancing the two columns for longer fields.
    for(let i=1;i<rows.length;i++){
      if(Math.max(height(rows.slice(0,i)),height(rows.slice(i)))<Math.max(height(rows.slice(0,split)),height(rows.slice(split))))split=i;
    }
    const content=[];headline.draw(content,margin,top);
    const serviceTop=top+headline.height;
    function drawRows(blocks,x,y,cmd){for(const block of blocks){block.draw(cmd,x,y);y+=block.height;}return y;}
    const left=rows.slice(0,split),right=rows.slice(split),serviceEnd=serviceTop+Math.max(height(left),height(right));
    const num=numberBlocks();
    if(serviceEnd<=bottom){
      drawRows(left,margin,serviceTop,content);drawRows(right,margin+cw+gap,serviceTop,content);
      if(serviceEnd+12+height(num)<=qrTop-10){
        drawRows(num,margin,serviceEnd+12,content);
        pages.push({content,subtitle:t("Services essentiels et numéros utiles")});
      }else{
        pages.push({content,subtitle:t("Services essentiels")});
        for(const commands of paginate(num,margin,qrTop-10))pages.push({content:commands,subtitle:t("Numéros utiles")});
      }
    }else{
      // Unusually long entries are never clipped; use continuation pages before the numbers.
      compose(sections[0],[],t("Services essentiels"));
      for(const commands of paginate(num,margin,qrTop-10))pages.push({content:commands,subtitle:t("Numéros utiles")});
    }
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
      text(cmd,margin,72,t("Mon plan d’urgence numérique"),22,true,navy);
      text(cmd,margin,90,subtitle,10.2,false,muted);
      line(cmd,margin,100,W-2*margin,navy,.9);
      cmd.push(...content);
      if(i===pages.length-1)drawSharing(cmd);
      line(cmd,margin,H-33,W-2*margin,rule,.6);
      text(cmd,margin,H-21,t("InfoCivic | Ressource indépendante | Centre canadien pour la cybersécurité (ITSAP.10.009)"),7.6,false,muted);
      text(cmd,margin,H-10,t("Préparé le ")+date+t(" | Vérifiez les coordonnées. Gardez une copie sur papier et sur votre appareil."),7.7,false,muted);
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
