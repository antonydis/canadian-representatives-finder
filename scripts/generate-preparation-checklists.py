"""Regenerate unofficial checklist translations. Requires PyMuPDF and FontTools; uses local Noto fonts."""
from pathlib import Path
import fitz
from fontTools.ttLib import TTFont
from fontTools import subset
import tempfile
import sys
ROOT=Path(__file__).resolve().parents[1]
rows=[r.split('\t') for r in (ROOT/'data/preparation-translations/checklist.tsv').read_text().splitlines()]
assert all(len(r)==4 for r in rows)
source='https://www.cyber.gc.ca/en/guidance/preparing-digital-disruption-itsap10009'
pdfsource='https://www.cyber.gc.ca/sites/default/files/digital-disruption-checklist.pdf'
navy=(.149,.216,.29);ink=(.125,.169,.208);muted=(.322,.392,.459);red=(.8,0,0);pale=(.93,.95,.96)
with tempfile.TemporaryDirectory() as td:
    for weight in ('Regular','Bold'):
        f=TTFont('/usr/share/fonts/opentype/noto/NotoSansCJK-'+weight+'.ttc',fontNumber=2)
        sub=subset.Subsetter(options=subset.Options(retain_gids=True));sub.populate(text=''.join(r[3] for r in rows)+source+pdfsource+'Infocivic0123456789 /');sub.subset(f);f.save(Path(td)/(weight+'.otf'))
    for i,lang in enumerate(['es','pt','tl','zh']):
        if len(sys.argv)>1 and lang not in sys.argv[1:]:continue
        d=[r[i] for r in rows]; doc=fitz.open()
        paths=[str(Path(td)/(w+'.otf')) if lang=='zh' else '/usr/share/fonts/truetype/noto/NotoSans-'+w+'.ttf' for w in ('Regular','Bold')]
        fonts=[fitz.Font(fontfile=p) for p in paths]
        def wrap(s,w,size,bold=False):
            f=fonts[bold];out=[];line=''
            for word in s.split():
                if line and f.text_length(line+' '+word,fontsize=size)<=w:line+=' '+word;continue
                if line:out.append(line);line=''
                for j,c in enumerate(word):
                    tail=''
                    if lang=='zh':
                        for nxt in word[j+1:]:
                            if nxt not in '，。！？；：、）】》」』”’％':break
                            tail+=nxt
                        if c in '（【《「『“‘' and j+1<len(word):tail+=word[j+1]
                    if line and f.text_length(line+c+tail,fontsize=size)>w:out.append(line);line=''
                    line+=c
            if line:out.append(line)
            if lang=='zh':
                # Chinese punctuation must not start or end a line incorrectly.
                closing='，。！？；：、）】》」』”’％'
                opening='（【《「『“‘'
                for j in range(len(out)-1):
                    while len(out[j])>1 and (out[j][-1] in opening or out[j+1][0] in closing):
                        # Move the previous character (and any trailing punctuation) together.
                        k=len(out[j])-1
                        while k>0 and out[j][k] in closing:k-=1
                        out[j],out[j+1]=out[j][:k],out[j][k:]+out[j+1]
            return out
        def text(page,x,y,s,size=10,bold=False,color=ink):
            page.insert_text((x,y),s,fontsize=size,fontname=['NotoRegular','NotoBold'][bold],color=color)
        def lines(page,x,y,s,w,size=10,bold=False,color=ink,leading=None):
            for line in wrap(s,w,size,bold):
                text(page,x,y,line,size,bold,color);y+=leading or size*1.3
            return y
        def block(page,x,y,data,w,size):
            for s in data:
                if s.startswith('# '):
                    a=wrap(s[2:],w-12,12.2,True);h=15*len(a)+5
                    page.draw_rect((x,y,x+w,y+h),color=None,fill=pale);page.draw_rect((x,y,x+3,y+h),color=None,fill=navy)
                    for j,line in enumerate(a):text(page,x+8,y+13+j*15,line,12.2,True,navy)
                    y+=h+13;continue
                main,*bullets=s.split('|')
                page.draw_rect((x+1,y-9,x+10,y),color=navy,width=.9)
                y=lines(page,x+15,y,main,w-16,size,leading=size*1.29)
                for b in bullets:
                    page.draw_circle((x+20,y-3),1.15,color=navy,fill=navy)
                    y=lines(page,x+25,y,b,w-26,size,leading=size*1.25)
                y+=4
            return y
        for n,(left,right) in enumerate([(d[3:16],d[16:26]),(d[26:41],d[41:51])],1):
            p=doc.new_page(width=612,height=792)
            for fname,path in zip(['NotoRegular','NotoBold'],paths):p.insert_font(fontname=fname,fontfile=path)
            text(p,30,35,'Infocivic',17,True,navy);p.draw_line((30,39),(100,39),color=red,width=2.5)
            y=lines(p,30,65,d[0],552,20,True,navy,24)
            y=lines(p,30,y+1,d[1],552,9,False,muted,12)
            if n==1:y=lines(p,30,y+2,d[2],552,10,False,ink,13)
            y+=7;size={'es':10.2,'pt':10.2,'tl':9.8,'zh':10.5}[lang]
            end1=block(p,30,y,left,265,size);end2=block(p,317,y,right,265,size)
            if n==2:end2=lines(p,317,end2+6,d[51],265,10,True,navy,13)
            assert max(end1,end2)<716,(lang,n,end1,end2)
            p.draw_line((30,725),(582,725),color=muted,width=.5)
            fy=lines(p,30,738,d[52],510,7.6,False,muted,10)
            text(p,30,fy,"cyber.gc.ca",8,True,navy)
            p.insert_link({'kind':fitz.LINK_URI,'from':fitz.Rect(30,fy-9,30+fonts[1].text_length("cyber.gc.ca",fontsize=8),fy+2),'uri':pdfsource})
            text(p,550,778,f'{n} / 2',8,True,navy)
        doc.set_metadata({'title':d[0],'author':'InfoCivic','subject':d[1]})
        if lang!='zh':doc.subset_fonts()  # CJK fonts are already subset with retained glyph IDs.
        dest=ROOT/'web/static/checklists'/f'{lang}.pdf';doc.save(dest,garbage=4,deflate=True)
        print(dest.name,dest.stat().st_size)
