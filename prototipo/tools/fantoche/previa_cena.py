import sys,json,math,cv2,numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image,ImageDraw,ImageFont
sys.path.insert(0,'C:/Users/Igor/Desktop/game/prototipo/tools/fantoche')
from puppet import load,draw,place
from warrior import Warrior
from orc import Orc
from robed import Mage,Druid
S='C:/Users/Igor/AppData/Local/Temp/claude/s/798132305264/scratchpad/'
W,H,FPS,P=1920,540,30,2880
Z=.31;END=10.2
cv2.setNumThreads(1)
rd=lambda n:cv2.imread(S+'cen/orcs-'+n+'.png',cv2.IMREAD_UNCHANGED)
def pre(im):
    im=im.astype(np.float32);im[...,:3]*=im[...,3:]/255;return im
SKY=rd('ceu')[...,:3].astype(np.float32);FAR=pre(rd('longe'));NEAR=pre(rd('perto'));NEAR[...,:3]*=(.8+.18*np.clip((np.arange(H)-330)/60,0,1))[:,None,None]*np.array([1.0,.965,.985],np.float32);SPOTS=json.load(open(S+'cen/orcs-luzes.json'))
R=S+'rig/'
HERO=Warrior(load(R+'warrior2.png'));ORC=Orc(load(R+'orc0.png'),load(R+'orc3.png'));MAGE=Mage(load(R+'mage3.png'));DRUID=Druid(load(R+'druid3.png'))
MID={HERO:130,ORC:130,MAGE:MAGE.middle,DRUID:DRUID.middle}
ZOOM={HERO:.31,ORC:.315,MAGE:.268,DRUID:.3}
def roll(im,x):
    x=int(round(x))%im.shape[1]
    return np.concatenate([im[:,x:],im[:,:x]],1)[:,:W] if x+W>im.shape[1] else im[:,x:x+W]
def lay(img,pm,y=0):
    h=pm.shape[0];img[y:y+h]=pm[...,:3]+img[y:y+h]*(1-pm[...,3:]/255)
CW,CH=300,240
def over(img,pic,x,y,alpha=1):
    h,wd=pic.shape[:2];x0,y0=max(0,x),max(0,y);x1,y1=min(W,x+wd),min(H,y+h)
    if x1<=x0 or y1<=y0:return
    p=pic[y0-y:y1-y,x0-x:x1-x].astype(np.float32);a=p[...,3:]/255*alpha
    img[y0:y1,x0:x1]=p[...,:3]*a+img[y0:y1,x0:x1]*(1-a)
sh=np.zeros((60,CW),np.float32);cv2.ellipse(sh,(CW//2,30),(46,9),0,0,360,.5,-1);SH=np.dstack([np.full((60,CW,3),(30,14,24),np.float32),cv2.GaussianBlur(sh,(0,0),2.5)*255])
def actor(img,A,move,t,x,y,flip=False,alpha=1,flash=0):
    z=ZOOM[A];L,tilt=A.layers(move,t)
    c=draw(L,CW,CH,(MID[A]-CW/2/z,A.ground-(CH-60)/z),z,tilt=(tilt,(MID[A],A.ground-6)),ss=3).astype(np.float32)
    if flip:c=c[:,::-1]
    c[...,:3]*=np.array([.93,.96,1.04])  # luz do pôr do sol
    if flash:c[...,:3]+=(255-c[...,:3])*flash
    over(img,SH,int(x-CW/2),int(y)-31,alpha);over(img,c,int(x-CW/2),int(y)-CH+60,alpha);return L
def at(A,L,p,x,y,flip=False):
    z=ZOOM[A];dx=(p[0]-MID[A])*z;return x+(-dx if flip else dx),y+(p[1]-A.ground)*z
# ---- efeitos na metade do tamanho, para o ponto aparecer
YY,XX=np.mgrid[0:H//2,0:W//2].astype(np.float32)
def n1(x,y,s=0):
    return (np.sin(x*1.7+s)+np.sin(x*.9-y*1.3+s*2.1)+np.sin(y*2.1+x*.6+s*.7))/3
def h_(i,j=0):return (math.sin(i*127.1+j*311.7)*43758.5453)%1
class FX:
    def __init__(s):s.c=np.zeros((H//2,W//2,3),np.float32);s.a=np.zeros((H//2,W//2),np.float32);s.g=np.zeros((H,W,3),np.float32)
    def dot(s,x,y,r,col,a=1):
        x,y=x/2,y/2;q=int(r/2+2);x0,x1,y0,y1=max(0,int(x)-q),min(W//2,int(x)+q+1),max(0,int(y)-q),min(H//2,int(y)+q+1)
        if x1<=x0 or y1<=y0:return
        m=(XX[y0:y1,x0:x1]-x)**2+(YY[y0:y1,x0:x1]-y)**2<=(r/2)**2;s.c[y0:y1,x0:x1][m]=col;s.a[y0:y1,x0:x1][m]=a
    def poly(s,pts,col,a=1):
        m=np.zeros(s.a.shape,np.uint8);cv2.fillPoly(m,[np.round(np.array(pts)/2).astype(np.int32)],1);m=m>0;s.c[m]=col;s.a[m]=a
    def glow(s,x,y,r,col,k):
        x0,x1,y0,y1=max(0,int(x-r)),min(W,int(x+r)),max(0,int(y-r)),min(H,int(y+r))
        if x1<=x0 or y1<=y0:return
        yy,xx=np.mgrid[y0:y1,x0:x1];d=np.clip(1-np.hypot(xx-x,yy-y)/r,0,1)**2*k;s.g[y0:y1,x0:x1]+=d[...,None]*np.array(col,np.float32)
    def flame(s,x,y,size,time,cols=((28,60,214),(24,120,250),(60,190,255),(190,245,255))):
        w,h=size*.85,size*1.6;x0,x1,y0,y1=max(0,int((x-w)/2)),min(W//2,int((x+w)/2)),max(0,int((y-h)/2)),min(H//2,int((y+4)/2))
        if x1<=x0 or y1<=y0:return
        u=(XX[y0:y1,x0:x1]*2-x)/w*1.7;v=(y+3-YY[y0:y1,x0:x1]*2)/h
        sway=n1(v*5-time*7,v*0+x,x)*.38*v;tongue=.3*n1(u*3.2,v*6-time*9,x*1.3)
        f=1-np.abs(u+sway)/np.clip(1.05*np.clip(1-v,0,1)**.7*np.clip(v*7+.45,0,1),.02,9)*.8-v*.55+tongue*(.3+v)
        for lim,col in zip((.04,.24,.46,.68),cols):
            m=f>lim;s.c[y0:y1,x0:x1][m]=col;s.a[y0:y1,x0:x1][m]=1
    def put(s,img):
        a=np.repeat(np.repeat(s.a,2,0),2,1)[...,None];c=np.repeat(np.repeat(s.c,2,0),2,1);img[:]=img*(1-a)+c*a;img+=s.g*(1-img/330)
FONT='C:/Windows/Fonts/ariblk.ttf'
# ---- roteiro
FIGHT=940;SPEED=172;T0=2.2;D=.8;OUT=8.2
def hx(s,k):
    base=FIGHT-[0,104,188][k];ease=lambda d:d
    if s<T0:return base-(T0-s)*SPEED
    if s>OUT:return base+(s-OUT)*SPEED
    return base
HY=[438,424,446];OY=[440,424,450];OX=[FIGHT+122,FIGHT+218,FIGHT+300]
BLOWS=[(2.35,0),(3.95,0),(5.35,1),(6.75,2)]      # começo, alvo
OB=[(3.15,0),(4.62,1),(6.05,2)]
FIRE=[(2.75,1),(5.75,2)];ICE=[(3.35,2),(6.2,2)]
DEAD=[4.35,5.75,7.15];HP=[620,620,700]
HITS=[]  # tempo, alvo, dano, cor
for t0,k in BLOWS:HITS.append((t0+.4,k,[214,418,307,452][len(HITS)],(255,240,200)))
for t0,k in FIRE:
    for j in range(3):
        if t0+.95<DEAD[j]:HITS.append((t0+.95+.04*abs(j-k),j,[128,186,141][j],(255,170,70)))
for t0,k in ICE:HITS.append((t0+.8,k,166,(150,225,255)))
def ox(s,k):
    x=OX[k]
    if s<T0:return x+(T0-s)*SPEED*.8
    for i in range(k):  # quem está atrás assume a frente
        x-=(OX[i+1]-OX[i])*min(1,max(0,(s-DEAD[i]-.35)/.45))
    return x
def hero(s):
    if s<T0 or s>OUT:return 'run',(s/.5)%1
    for b,_ in BLOWS:
        if b<=s<b+D:return 'blow',(s-b)/D
    for b,_ in OB:
        if b+.4<=s<b+.7:return 'hurt',(s-b-.4)/.3
    return 'idle',(s/1.3)%1
def orc(s,k):
    if s>=DEAD[k]:return 'fall',min(1,(s-DEAD[k])/.7)
    for b,q in OB:
        if q==k and b<=s<b+D:return 'blow',(s-b)/D
    for t,q,_,_ in HITS:
        if q==k and t<=s<t+.3:return 'hurt',(s-t)/.3
    if s<T0 or any(DEAD[i]+.35<s<DEAD[i]+.8 for i in range(k)):return 'run',(s/.55+k*.3)%1
    return 'idle',(s/1.4+k*.37)%1
def caster(s,casts,k):
    if s<T0 or s>OUT:return 'run',(s/.52+k*.4)%1
    for b,_ in casts:
        if b<=s<b+1.1:return 'cast',(s-b)/1.1
    return 'idle',(s/1.5+k*.4)%1
CAM=lambda s:hx(s,0)-690
F1=ImageFont.truetype(FONT,16);F2=ImageFont.truetype(FONT,13);F3=ImageFont.truetype(FONT,26);F4=ImageFont.truetype(FONT,34)
def frame(i,path=None,hud=True):
    s=i/FPS;cam=CAM(s);img=roll(SKY,cam*.08+200+s*3).copy();lay(img,roll(FAR,cam*.3+300),20);lay(img,roll(NEAR,cam))
    fx=FX();sx=lambda x:x-cam
    for m in SPOTS:  # chamas e luzes do cenário
        for w in (-P,0,P):
            x=m['X']-cam+w
            while x<-P:x+=P
            if not -160<x<W+160:continue
            if m['Kind']=='flame':fx.flame(x,m['Y']+4,m['R'],s+m['X'])
            elif m['Kind'] in('fire','light'):
                k=.34+.06*math.sin(s*9+m['X'])+.04*math.sin(s*17+m['X']*2);fx.glow(x,m['Y'],m['R']*.95,(40,110,255),k*.36)
            elif m['Kind']=='smoke':
                for j in range(7):
                    q=(s*.22+j/7)%1;fx.dot(x+math.sin(q*5+j)*9+q*26,m['Y']-q*95,(9+22*q)*(1-q*.4),(118,96,112),.34*(1-q))
    fx.put(img);fx=FX()
    acts=[]
    for k in range(3):
        mv,t=orc(s,k);al=1 if s<DEAD[k]+.75 else max(0,1-(s-DEAD[k]-.75)/.4)
        if al>0:
            fl=max([0]+[.42*(1-(s-h)/.14) for h,q,_,_ in HITS if q==k and h<=s<h+.14]);acts.append((OY[k],ORC,mv,t,ox(s,k)+(18*min(1,(s-DEAD[k])/.3) if s>DEAD[k] else 0),True,al,fl,k))
    mv,t=hero(s);acts.append((HY[0]+(.5 if mv=='blow' else 0),HERO,mv,t,hx(s,0),False,1,0,0))
    mm=caster(s,FIRE,1);acts.append((HY[1],MAGE,*mm,hx(s,1),False,1,0,1));dd=caster(s,ICE,2);acts.append((HY[2],DRUID,*dd,hx(s,2),False,1,0,2))
    tips={}
    for y,A,mv,t,x,fl,al,fsh,k in sorted(acts,key=lambda a:a[0]):
        L=actor(img,A,mv,t,sx(x),y,fl,al,fsh)
        if A in(MAGE,DRUID):tips[A]=at(A,L,A.tip(L),sx(x),y)
        if mv=='blow' and .43<t<.74:  # rastro da arma
            ts=np.linspace(max(.41,min(t,.6)-.12),min(t,.6),12);fade=1 if t<.6 else 1-(t-.6)/.14;o,n=[],[]
            for j,u in enumerate(ts):
                LL,_=A.layers('blow',u);m=next(m for p,m in LL if p is A.weapon);b=A.weapon.b;a=A.weapon.a+(b-A.weapon.a)*(.9-.55*j/11)
                o.append(at(A,L,place(m,b),sx(x),y,fl));n.append(at(A,L,place(m,a),sx(x),y,fl))
            for j in range(11):fx.poly([o[j],o[j+1],n[j+1],n[j]],((255,250,235) if A is HERO else (150,170,255)) if j>5 else ((245,205,150) if A is HERO else (90,100,235)),min(1,(j+3)/12)*fade*.9)
            fx.glow(*o[-1],60,(255,190,120) if A is HERO else (110,120,255),.4*fade)
    for A,col,casts in((MAGE,(40,130,255),FIRE),(DRUID,(255,190,90),ICE)):
        x,y=tips[A];ch=0
        for b,_ in casts:
            if b<=s<b+.45:ch=(s-b)/.45
        fx.glow(x,y,34+46*ch,col,.45+.5*ch)
        for j in range(int(10*ch)):
            q=(s*2.4+h_(j))%1;an=j*2.4;fx.dot(x+math.cos(an)*30*(1-q),y+math.sin(an)*30*(1-q),4,(120,210,255) if A is MAGE else (255,240,200))
    lit=0
    for b,k in FIRE:  # bola de fogo e explosão
        q=(s-b-.45)/.5;x0,y0=hx(s,1)+90,HY[1]-95;x1,y1=ox(b+.95,k),OY[k]-46
        if 0<=q<1:
            x=x0+(x1-x0)*q;y=y0+(y1-y0)*q-26*math.sin(math.pi*q)
            for j in range(15):
                u=max(0,q-j*.02);px=x0+(x1-x0)*u;py=y0+(y1-y0)*u-26*math.sin(math.pi*u)
                fx.dot(sx(px)+(h_(j,i)-.5)*j*1.5,py+(h_(i,j)-.5)*j*1.8,max(3,25-j*1.6),[(40,60,200),(30,110,245),(60,180,255)][min(2,(15-j)//6)])
            fx.dot(sx(x),y,26,(30,120,250));fx.dot(sx(x)+2,y,19,(70,195,255));fx.dot(sx(x)+4,y-1,11,(215,250,255));fx.glow(sx(x),y,120,(50,130,255),.8)
        q=(s-b-.95)/.6
        if 0<=q<1:
            cx,cy=sx(x1),OY[k]-34;lit=max(lit,1-q)
            for j in range(26):
                an=h_(j,b)*6.28;d=(18+92*h_(j,2))*q**.45;r=(34-20*h_(j,3))*(1-q)**.8
                if r>2:fx.dot(cx+math.cos(an)*d*1.25,cy+math.sin(an)*d*.62-34*q,r,[(38,42,150),(28,84,232),(40,150,255),(120,225,255),(225,252,255)][int(min(4,(1-q)*2.6+1.9*h_(j,5)))])
            for j in range(16):
                an=h_(j,9)*6.28;d=150*q**.6;fx.dot(cx+math.cos(an)*d,cy+math.sin(an)*d*.6-30*q+70*q*q,4,(90,200,255))
            fx.glow(cx,cy,230,(30,100,255),.5*(1-q))
    for b,k in ICE:  # estilhaço e espinhos de gelo
        q=(s-b-.45)/.35;x0,y0=hx(s,2)+60,HY[2]-78;x1,y1=ox(b+.8,k),OY[k]-46
        if 0<=q<1:
            for j in (-1,0,1):
                x=sx(x0+(x1-x0)*q)-abs(j)*18;y=y0+(y1-y0)*q+j*15*(1-q);l=30 if j==0 else 20
                fx.poly([(x-l*2.4,y),(x-l*.4,y-5),(x-l*.4,y+5)],(235,180,110),.55);fx.poly([(x-l,y),(x,y-8),(x+l,y),(x,y+8)],(250,205,130));fx.poly([(x-l*.6,y),(x,y-4),(x+l*.8,y),(x,y)],(255,250,232))
            fx.glow(sx(x0+(x1-x0)*q),y0,95,(255,180,80),.7)
        q=(s-b-.8)/.9
        if 0<=q<1:
            up=min(1,q/.14)*(1-max(0,(q-.72)/.28));cx,by=sx(x1),OY[k]+5
            for j in sorted(range(9),key=lambda j:-abs(j-4)):
                d=(j-4)*13;l=(70-10*abs(j-4)+8*h_(j,1))*up;tx=cx+d*1.5
                fx.poly([(cx+d-8,by),(tx,by-l),(cx+d+8,by)],(214,150,86));fx.poly([(cx+d-5,by),(tx,by-l),(cx+d+1,by)],(255,225,165));fx.poly([(cx+d-4,by),(tx-1,by-l*.8),(cx+d-2,by)],(255,252,240))
            fx.glow(cx,by-30,140,(255,170,70),.7*(1-q))
            for j in range(12):fx.dot(cx+(h_(j,4)-.5)*130*q**.5,by-40-60*h_(j,6)*q+60*q*q,4,(255,240,205))
    for t0,k in BLOWS+[]:
        q=(s-t0-.4)/.26
        if 0<=q<1:
            cx,cy=sx(ox(t0+.4,k))-16,OY[k]-54
            for j in range(9):
                an=j*.698+.3;a,b=12+46*q**.5,12+46*q**.5+20*(1-q);c,n=math.cos(an),math.sin(an);fx.poly([(cx+c*a-n*3,cy+n*a+c*3),(cx+c*b,cy+n*b),(cx+c*a+n*3,cy+n*a-c*3)],(190,240,255))
            if q<.4:fx.dot(cx,cy,19*(1-q),(240,253,255))
            fx.glow(cx,cy,90,(120,180,255),.4*(1-q))
    for j in range(46):  # fagulhas no ar
        q=(s*.09*(1+h_(j,3))+h_(j))%1;x=(h_(j,1)*W*1.3+math.sin(s+j)*20-cam*.9)%(W+60)-30;fx.dot(x,H*(.98-q*.9),2.4+1.6*(j%4==0),(70,150,255),.6*math.sin(math.pi*q))
    fx.put(img)
    if lit:img*=1+.06*lit
    shake=0
    for t0,*_ in [h for h in HITS if h[2]>300 or h[3]==(255,170,70)]:
        if 0<=s-t0<.16:shake=int(5*(1-(s-t0)/.16)*(-1)**i)
    img=np.clip(img,0,255).astype(np.uint8)
    if shake:img=np.roll(img,(shake//2,shake),(0,1))
    pil=Image.fromarray(img[...,::-1]);d=ImageDraw.Draw(pil)
    def bar(x,y,w,k,col):
        x=int(x-w/2);y=int(y);d.rectangle((x-2,y-2,x+w+2,y+6),fill=(18,12,20));d.rectangle((x,y,x+w,y+4),fill=(66,30,38))
        if k>0:d.rectangle((x,y,x+int(w*k),y+4),fill=col);d.rectangle((x,y,x+int(w*k),y+1),fill=tuple(min(255,c+60) for c in col))
    for k in range(3):
        if s<DEAD[k]:bar(sx(ox(s,k)),OY[k]-132,62,max(.04,1-sum(h[2] for h in HITS if h[1]==k and h[0]<=s)/HP[k]/1.25),(214,58,52))
    loss=sum(.13 for b,_ in OB if s>b+.4)
    for k,v in((0,1-loss),(1,1),(2,1)):bar(sx(hx(s,k)),HY[k]-134,62,v,(84,208,92))
    for t0,k,v,col in HITS:
        q=(s-t0)/.85
        if 0<=q<1:
            big=v>300;f=F4 if big else F3;d.text((sx(ox(t0,k))+(26 if col[2]>200 and col[0]<200 else -8),OY[k]-150-46*q**.5-(18 if col[0]==255 and col[1]==170 else 0)),str(v),font=f,fill=col,anchor='mm',stroke_width=3,stroke_fill=(24,10,18))
    if hud:
        def panel(x,y,w,h):d.rectangle((x-4,y-4,x+w+4,y+h+4),fill=(20,14,20));d.rectangle((x-2,y-2,x+w+2,y+h+2),fill=(176,122,58));d.rectangle((x,y,x+w,y+h),fill=(32,28,40))
        panel(20,20,300,36);d.text((34,38),'Fortaleza Orc',font=F1,fill=(255,226,170),anchor='lm')
        for k in range(5):
            x=196+k*24;c=(110,214,110) if k<2 else (255,206,92) if k==2 else (80,72,88);d.polygon([(x,30),(x+8,38),(x,46),(x-8,38)],fill=c,outline=(14,10,16))
        d.text((302,38),'☠' if False else '',font=F1)
        panel(20,H-52,300,30);dps=sum(h[2] for h in HITS if s-3<=h[0]<=s)/3
        d.text((34,H-37),f'DPS {dps:.0f}'.replace('.',','),font=F2,fill=(255,214,120),anchor='lm');d.text((140,H-37),'XP/h 18.420',font=F2,fill=(196,206,230),anchor='lm')
    im=np.asarray(pil)[...,::-1].copy()
    for k,c in enumerate([(14,10,16),(14,10,16),(58,122,176),(96,180,232),(58,122,176),(14,10,16)]):cv2.rectangle(im,(k,k),(W-1-k,H-1-k),c,1)
    cv2.imwrite(path or S+f'f/{i:04d}.png',im,[cv2.IMWRITE_PNG_COMPRESSION,1])
if __name__=='__main__':
    want=[int(x) for x in sys.argv[1].split(',')] if len(sys.argv)>1 else range(int(END*FPS))
    with ProcessPoolExecutor(8) as ex:list(ex.map(frame,want,chunksize=4 if len(sys.argv)<2 else 1))
