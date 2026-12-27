import sys,cv2,numpy as np
sys.path.insert(0,'C:/Users/Igor/AppData/Local/Temp/claude/s/798132305264/scratchpad')
import cena2 as c
from PIL import Image,ImageDraw,ImageFont
G='C:/Users/Igor/Desktop/game/'
#          altura normal, altura do chefe, nome
SIZE={'rat':(52,120,'Rato'),'bug':(60,140,'Besouro'),'rotworm':(88,190,'Verme'),'skeleton':(98,200,'Esqueleto'),'orc':(122,260,'Orc'),'troll':(136,280,'Troll'),'minotaur':(142,287,'Minotauro'),'cyclops':(156,300,'Ciclope'),'demon':(168,312,'Demônio'),'dragon':(190,328,'Dragão')}
F=ImageFont.truetype(c.FONT,15);F2=ImageFont.truetype(c.FONT,22)
def art(n,h):
    if n=='orc':
        L,_=c.ORC.layers('idle',.2);z=h/362;p=c.draw(L,int(700*z),int(520*z),(130-350,c.ORC.ground-460),z,ss=2)
    elif n in('skeleton','cyclops','demon'):
        s=cv2.imread(G+f'public/assets/novo/cena/{n}.png',-1);p=s[:,:s.shape[1]//10]
    else:p=cv2.imread(c.S+f'rig/{n}{1 if n=="dragon" else 0}.png',-1)
    if n=='dragon':p=p.copy();p[162:,229:]=0  # pata solta do recorte
    ys,xs=np.where(p[...,3]>60);p=p[ys.min():ys.max()+1,xs.min():xs.max()+1]
    if n!='orc':
        k=h/p.shape[0];q=p.astype(np.float32);q[...,:3]*=q[...,3:]/255;q=cv2.resize(q,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC).clip(0,255);q[...,:3]=np.where(q[...,3:]>1,q[...,:3]*255/np.maximum(q[...,3:],1),0);p=q.clip(0,255)
    if n not in('skeleton','cyclops','demon'):p=p[:,::-1]
    return p
def strip(names,col,cam,title,gap):
    img=c.roll(c.SKY,cam*.08).copy();c.lay(img,c.roll(c.FAR,cam*.3+300),20);c.lay(img,c.roll(c.NEAR,cam))
    x=50;tags=[]
    def shadow(cx,w):
        s=cv2.resize(c.SH,(int(w*3),50));c.over(img,s,int(cx-w*1.5),415)
    for A,n in((c.DRUID,'Druida'),(c.MAGE,'Mago'),(c.HERO,'Guerreiro')):
        c.actor(img,A,'idle',.2,x+30,440);tags.append((x+30,n,82));x+=84
    x+=gap
    for n in names:
        p=art(n,SIZE[n][col]);h,w=p.shape[:2];shadow(x+w/2,w*.8);c.over(img,p,int(x),440-h);tags.append((x+w/2,SIZE[n][2],h));x+=w+gap
    print(title,x)
    im=Image.fromarray(np.clip(img,0,255).astype(np.uint8)[...,::-1]);d=ImageDraw.Draw(im)
    for cx,n,h in tags:d.text((cx,466),n,font=F,fill=(255,236,200),anchor='mm',stroke_width=3,stroke_fill=(24,12,18));d.text((cx,486),f'{h/82:.1f}x'.replace('.',','),font=F,fill=(255,200,96),anchor='mm',stroke_width=3,stroke_fill=(24,12,18))
    d.rectangle((16,16,16+d.textlength(title,font=F2)+28,54),fill=(32,28,40),outline=(176,122,58),width=3);d.text((30,35),title,font=F2,fill=(255,226,170),anchor='lm')
    return np.asarray(im)[...,::-1]
N=list(SIZE)
a=strip(N,0,900,'Monstros comuns',14)
b=strip(['rat','orc','minotaur','cyclops','demon','dragon'],1,1900,'Chefes',4)
cv2.imwrite(G+'prototipo/tamanhos/tamanhos.png',np.vstack([a,np.full((10,1920,3),16,np.uint8),b]))
