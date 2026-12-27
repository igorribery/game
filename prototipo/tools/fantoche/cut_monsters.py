"""Recorta os monstros: python cut_monsters.py PASTA_DOS_RECORTES. Tira o fundo pela cor sem comer a pele rosada.

Rato, besouro, verme, dragão, troll e minotauro vêm das folhas de public/assets/sprites; os outros, de hunts-tileset.jpeg.
"""
import sys
from pathlib import Path
import cv2,numpy as np
R=Path(__file__).resolve().parents[3].as_posix()+'/';S=sys.argv[1]+'/'
def big(mask,n):
    k,lab,st,_=cv2.connectedComponentsWithStats(mask.astype(np.uint8),connectivity=8)
    ids=sorted(range(1,k),key=lambda i:-st[i,4])[:n];ids.sort(key=lambda i:st[i,0]);return [(lab==i,st[i]) for i in ids]
for name in ('rat','bug','rotworm','dragon','troll','minotaur'):
    a=cv2.imread(R+f'public/assets/sprites/{name}_sheet.jpg').astype(np.int16);b,g,r=a[...,0],a[...,1],a[...,2]
    m=np.minimum(r,b)-g; ref=np.median(m[:60].ravel())
    bg=(m>ref*.45)&(r>b-12)
    fg=~bg
    if name=='dragon':fg[:,974:982]=False
    fg=cv2.morphologyEx(fg.astype(np.uint8),cv2.MORPH_OPEN,np.ones((3,3),np.uint8))
    join=cv2.morphologyEx(fg,cv2.MORPH_OPEN,np.ones((5,5),np.uint8))
    for i,(c,st) in enumerate(big(join,4)):
        near=cv2.dilate(c.astype(np.uint8),np.ones((5,5),np.uint8))&fg
        inv=(near==0).astype(np.uint8);k,lab,s2,_=cv2.connectedComponentsWithStats(inv)
        for j in range(1,k):  # buracos pequenos são do bicho
            if s2[j,0]>0 and (s2[j,4]<60 or name=='rotworm'): near[lab==j]=1
        ys,xs=np.where(near);y0,y1,x0,x1=ys.min(),ys.max()+1,xs.min(),xs.max()+1
        px=a[y0:y1,x0:x1].copy();mm=near[y0:y1,x0:x1]
        rim=(mm>0)&(cv2.erode(mm,np.ones((7,7),np.uint8))==0);mag=np.minimum(px[...,0],px[...,2])-px[...,1]
        lim=mag>ref*.2
        for ch in (0,2):px[...,ch]=np.where(rim&lim,px[...,1]+(px[...,ch]-px[...,1])//4,px[...,ch])
        inside=(mm>0)&(mag>ref*.45)&(px[...,2]>px[...,0]-12)  # restos do fundo entre as pernas
        for ch in (0,2):px[...,ch]=np.where(inside,px[...,1]+12,px[...,ch])
        pale=((px.min(-1)>165)&(mm>0)).astype(np.uint8);line=cv2.morphologyEx(pale,cv2.MORPH_OPEN,np.ones((1,26),np.uint8))  # linha branca do chão
        thin=(line>0)&(cv2.morphologyEx(((px.min(-1)>120)&(mm>0)).astype(np.uint8),cv2.MORPH_OPEN,np.ones((6,1),np.uint8))==0)
        if name!='rat':mm=mm*(cv2.dilate(thin.astype(np.uint8),np.ones((5,9),np.uint8))==0)
        al=cv2.GaussianBlur(mm.astype(np.float32),(0,0),.7);al=np.clip((al-.25)*2,0,1)*mm
        cv2.imwrite(f'{S}{name}n{i}.png',np.dstack([px.clip(0,255).astype(np.uint8),(al*255).astype(np.uint8)]));print(name,i,x1-x0,y1-y0)

# criaturas da folha de caça: fundo azul-escuro liso, ampliadas 3x
t=cv2.imread(R+'docs/art-references/hunts-tileset.jpeg')
for name,(x0,y0,x1,y1) in dict(skeleton=(350,160,492,308),cyclops=(803,142,960,308),demon=(1148,138,1304,310)).items():
    p=t[y0:y1,x0:x1];mask=np.full(p.shape[:2],cv2.GC_PR_BGD,np.uint8)
    back=np.array([57,45,36]);d=np.abs(p.astype(int)-np.median(p[:4].reshape(-1,3),0)).max(-1)
    mask[d>26]=cv2.GC_PR_FGD;mask[d>60]=cv2.GC_FGD;mask[d<7]=cv2.GC_BGD
    mask[:3]=mask[:,:3]=mask[:,-3:]=cv2.GC_BGD
    cv2.grabCut(p,mask,None,np.zeros((1,65)),np.zeros((1,65)),4,cv2.GC_INIT_WITH_MASK)
    fg=np.isin(mask,(1,3)).astype(np.uint8)
    c,_=big(fg,1)[0];k=3
    P=cv2.resize(p,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC);P=cv2.bilateralFilter(P,9,28,4);P=cv2.addWeighted(P,1.7,cv2.GaussianBlur(P,(0,0),2.2),-.7,0)
    al=cv2.resize(c.astype(np.float32),None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC);al=cv2.GaussianBlur(al,(0,0),1.6);al=np.clip((al-.4)*5,0,1)
    cv2.imwrite(S+name+'n0.png',np.dstack([P,(al*255).astype(np.uint8)]));print(name,P.shape)
