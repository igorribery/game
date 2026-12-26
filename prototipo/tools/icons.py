"""Desenha em pixel art 48x48 os itens nas 7 raridades + materiais. Saida: img/itens.png (atlas) e img/itens/*.png"""
import os, math, random, numpy as np
from PIL import Image, ImageDraw
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../img/'); os.makedirs(OUT+'itens',exist_ok=True)
N=48; INK=(24,17,28)
c=lambda h:tuple(int(h[i:i+2],16) for i in(0,2,4))
R=lambda s:[c(x) for x in s.split()]   # rampa: sombra base luz brilho
T=[ # metal, detalhe, gema, cabo
 dict(id='comum',    m=R('5b5550 8b837a b3aa9d d2cabb'),d=R('4a3426 6d4d35 8f6a49 b08a63'),g=R('4a4a4a 6e6e6e 919191 bbbbbb'),h=R('38281e 553c2b 74543c 94704f')),
 dict(id='incomum',  m=R('4c6a68 7fa39d b0cdc4 e2f3ea'),d=R('2c5a34 448748 6bb35f a5dd86'),g=R('0f6b3a 1fa657 57dc7e c4ffca'),h=R('3b2a1d 5b402b 7c5a3c a17c55')),
 dict(id='raro',     m=R('34508f 5480cd 8bb6f1 d9ecff'),d=R('5e6b84 97a5bd c8d3e3 f3f8ff'),g=R('1339a8 2b6df0 6eb0ff d4ecff'),h=R('1e2748 303d6d 475a95 6a80bd')),
 dict(id='lendario', m=R('9a4c0c e08a18 ffc13d fff0a6'),d=R('7a2410 b8401a e56a2b ffa75c'),g=R('a81c10 ee4722 ff8b4c ffe0b0'),h=R('4b1a12 73291a 9c3d24 c55c37')),
 dict(id='mitico',   m=R('6b0f2c b01e40 e84a5f ffb0a8'),d=R('2a1420 48202f 6d3143 97505f'),g=R('8c0f5c dc2b8c ff74b8 ffd3ea'),h=R('1d1018 34192a 50263d 713a55')),
 dict(id='divino',   m=R('b79a62 ecdcae fff6d8 ffffff'),d=R('a5701a e0a732 ffd76a fff5bd'),g=R('2f8fb0 5fd0e6 b0f4ff ffffff'),h=R('8a6a3a b8935a dcbd85 f6e3b8')),
 dict(id='celestial',m=R('1f2a78 3d5bc4 58c3e8 d2fff6'),d=R('6a3fb0 a86ae6 e2a5ff ffe6ff'),g=R('c84fa8 ff8fd0 ffd0ec ffffff'),h=R('161a4a 262f77 3d4ca6 6276d2'))]

class Art:
    def __init__(s): s.a=np.zeros((N,N,4),np.uint8)
    def mask(s,pts=None,ell=None,line=None,w=1):
        im=Image.new('1',(N,N)); d=ImageDraw.Draw(im)
        if pts: d.polygon([(round(x),round(y)) for x,y in pts],fill=1)
        if ell: d.ellipse(ell,fill=1)
        if line: d.line([(round(x),round(y)) for x,y in line],fill=1,width=w,joint='curve')
        return np.asarray(im)
    def put(s,m,r,flat=False,ink=True,split=None):
        """pinta com luz do alto-esquerda, sombra embaixo-direita e contorno interno"""
        sh=lambda dx,dy:np.roll(np.roll(m,dy,0),dx,1)
        if ink:
            o=(sh(1,0)|sh(-1,0)|sh(0,1)|sh(0,-1))&~m; s.a[o]=(*INK,255)
        s.a[m]=(*r[1],255)
        if flat: return
        if split is not None: s.a[m&split]=(*r[0],255)
        s.a[m&~sh(-1,-1)]=(*r[0],255); s.a[m&~sh(1,1)]=(*r[2],255)
        s.a[m&~sh(1,1)&~sh(1,0)&~sh(0,1)]=(*r[3],255)
    def dot(s,x,y,col):
        x,y=round(x),round(y)
        if 0<=x<N and 0<=y<N: s.a[y,x]=(*col,255)
    def gem(s,x,y,r,k=2):
        s.put(s.mask(pts=[(x,y-k-1),(x+k,y),(x,y+k+1),(x-k,y)]),r); s.dot(x-1,y-1,r[3]); s.dot(x,y-1,r[3])

YY,XX=np.mgrid[:N,:N]
def rot(pts,a=45,cx=24,cy=24):
    a=math.radians(a); return [(cx+x*math.cos(a)-y*math.sin(a),cy+x*math.sin(a)+y*math.cos(a)) for x,y in pts]

def wing(A,x,y,sx,r,n=3,L=11):
    for i in range(n):
        l=L-i*2.4; yy=y+i*3
        A.put(A.mask(pts=[(x,yy),(x+sx*l*.6,yy-5+i),(x+sx*l,yy-7+i*2),(x+sx*l*.75,yy+1+i*.4),(x,yy+3)]),r)

def espada(t,k):
    A=Art(); w=[2.2,2.6,3,3.4,3.2,3.4,3.6][k]; p=lambda P:rot(P,45,23,25)
    if k==4: blade=[(-w,8),(-w-1,0),(-w+.8,-4),(-w-1.6,-10),(-w+.6,-15),(0,-26),(w-.6,-15),(w+1.6,-10),(w-.8,-4),(w+1,0),(w,8)]
    elif k>=5: blade=[(-w+.6,8),(-w-1.2,-12),(-w-.2,-20),(0,-27),(w+.2,-20),(w+1.2,-12),(w-.6,8)]
    elif k==3: blade=[(-w+.8,8),(-w,-18),(0,-26),(w,-18),(w-.8,8)]
    else: blade=[(-w,8),(-w,-19+(2-k)),(0,-25+(2-k)),(w,-19+(2-k)),(w,8)]
    half=(XX-23)+(YY-25)>0
    A.put(A.mask(pts=p(blade)),t['m'],split=half)
    for i in range(-20,6): 
        x,y=p([(0,i)])[0]; A.dot(x,y,t['m'][3] if k>1 else t['m'][2])
    if k>=2:
        for i in range(-16,6,5): x,y=p([(0,i)])[0]; A.dot(x,y,t['g'][2]); A.dot(x+1,y,t['g'][3])
    if k==0:
        for q in[(-w,-6),(w,-12)]: x,y=p([q])[0]; A.a[round(y),round(x)]=0
    A.put(A.mask(line=p([(0,10),(0,18)]),w=4),t['h'])
    for i in(12,15): x,y=p([(0,i)])[0]; A.dot(x,y,t['h'][3])
    g=[6,7,8,9,9,10,10][k]
    if k<2: guard=[(-g,7.5),(g,7.5),(g,10.5),(-g,10.5)]
    elif k<4: guard=[(-g,5),(-g+2.5,7),(0,6.5),(g-2.5,7),(g,5),(g-1,11),(0,11.5),(-g+1,11)]
    elif k==4: guard=[(-g,12),(-g+1,5),(-3,7),(0,5),(3,7),(g-1,5),(g,12),(3,11),(0,12),(-3,11)]
    else: guard=[(-g-1,1),(-g+2,6),(-3,6),(0,4),(3,6),(g-2,6),(g+1,1),(g-1,10),(0,12),(-g+1,10)]
    A.put(A.mask(pts=p(guard)),t['d'])
    x,y=p([(0,19.5)])[0]; A.put(A.mask(ell=(x-2,y-2,x+2,y+2)),t['d'])
    if k>=1: x,y=p([(0,8.7)])[0]; A.gem(round(x),round(y),t['g'],1 if k<3 else 2)
    return A

def arco(t,k):
    A=Art(); cx,cy=17,31; 
    # corda
    e=rot([(-21,0),(21,0)],45,22,26); e1,e2=rot([(-19,4)],45,24,24)[0],rot([(19,4)],45,24,24)[0]
    A.put(A.mask(line=[e1,e2],w=1),[c('cfc7b2')]*4,flat=True,ink=False)
    def limb(off,w,r):
        P=[(-19+38*i/16,4-(18+off)*math.sin(math.pi*i/16)**(.8 if k<3 else .62)) for i in range(17)]
        A.put(A.mask(line=rot(P,45,24,24),w=w),r); return P
    P=limb(0,4 if k<3 else 5,t['h'] if k==0 else t['m'])
    if k>=3:
        for s in(-1,1): A.put(A.mask(pts=rot([(s*19,4),(s*23,1),(s*22,-6),(s*16,-5)],45,24,24)),t['d'])
        for s in(-1,1): A.put(A.mask(pts=rot([(s*9,-11),(s*13,-19),(s*5,-14)],45,24,24)),t['d'])
    if k>=5:
        for s in(-1,1): A.put(A.mask(pts=rot([(s*14,-7),(s*21,-14),(s*11,-11)],45,24,24)),t['g'])
    A.put(A.mask(line=rot([P[7],P[8],P[9]],45,24,24),w=6),t['h'] if k else t['d'])
    if k>=1: x,y=rot([(0,P[8][1])],45,24,24)[0]; A.gem(round(x),round(y),t['g'],1 if k<3 else 2)
    a=rot([(0,9),(0,-22)],45,24,24)
    A.put(A.mask(line=a,w=1),t['d'],flat=True)
    A.put(A.mask(pts=rot([(0,-26),(3,-20),(-3,-20)],45,24,24)),t['g'] if k>1 else t['m'])
    return A

def cajado(t,k):
    A=Art(); p=lambda P:rot(P,40,24,25)
    A.put(A.mask(line=p([(0,23),(1,8),(-1,-4),(0,-10)]) if k<2 else p([(0,23),(0,-10)]),w=3),t['h'])
    if k>=2:
        for i in(0,8,16): A.put(A.mask(line=p([(-1.5,i),(1.5,i)]),w=2),t['d'],ink=False)
    x,y=p([(0,-14)])[0]
    if k==0: A.put(A.mask(pts=p([(-3,-8),(-6,-14),(-3,-20),(3,-20),(0,-16),(3,-9)])),t['h'])
    elif k<4: 
        for s in(-1,1): A.put(A.mask(pts=p([(0,-7),(s*7,-11),(s*(6+k),-20-k),(s*4,-14),(0,-10)])),t['m'] if k>1 else t['h'])
    elif k==4:
        for s in(-1,1): A.put(A.mask(pts=p([(0,-6),(s*9,-8),(s*11,-19),(s*6,-24),(s*7,-15),(0,-9)])),t['m'])
    else:
        A.put(A.mask(ell=(x-10,y-10,x+10,y+10)),t['d']); m=A.mask(ell=(x-7,y-7,x+7,y+7)); A.a[m]=0
        for ang in range(0,360,45 if k==6 else 90):
            q=math.radians(ang-50); A.put(A.mask(pts=[(x+13*math.cos(q),y+13*math.sin(q)),(x+9*math.cos(q+.28),y+9*math.sin(q+.28)),(x+9*math.cos(q-.28),y+9*math.sin(q-.28))]),t['m'])
    r=[2,3,3.6,4.4,4.6,5,5][k]
    A.put(A.mask(ell=(x-r,y-r,x+r,y+r)),t['g']); A.dot(x-1,y-2,t['g'][3]); A.dot(x-2,y-1,t['g'][3])
    return A

def escudo(t,k):
    A=Art()
    if k>=5: wing(A,9,13,-1,t['m'] if k==5 else t['d'],3,9); wing(A,39,13,1,t['m'] if k==5 else t['d'],3,9)
    if k==0: S=lambda i:dict(ell=(7+i,7+i,41-i,41-i))
    elif k<3: S=lambda i:dict(pts=[(9+i,8+i),(24,5+i),(39-i,8+i),(38-i,26),(33-i*.7,36-i*.6),(24,43-i*1.2),(15+i*.7,36-i*.6),(10+i,26)])
    else: S=lambda i:dict(pts=[(8+i,5+i),(15,8+i),(24,4+i*1.2),(33,8+i),(40-i,5+i),(39-i,18),(41-i*1.2,26),(34-i*.7,36-i*.6),(24,45-i*1.4),(14+i*.7,36-i*.6),(7+i*1.2,26),(9+i,18)])
    A.put(A.mask(**S(0)),t['d']); A.put(A.mask(**S(4)),t['h'] if k==0 else t['m'],split=XX>24)
    if k==0:
        for x in(17,24,31): A.a[12:37,x]=(*t['h'][0],255)
        A.put(A.mask(ell=(20,20,28,28)),t['m'])
    elif k<3: A.put(A.mask(pts=[(22,11),(26,11),(26,37),(24,39),(22,37)]),t['d'],ink=False); A.put(A.mask(pts=[(13,19),(35,19),(35,23),(13,23)]),t['d'],ink=False); A.gem(24,21,t['g'],3)
    else:
        for i in range(8):
            q=math.radians(i*45); L=11 if i%2==0 else 7
            A.put(A.mask(pts=[(24+L*math.cos(q),22+L*math.sin(q)),(24+3*math.cos(q+.8),22+3*math.sin(q+.8)),(24+3*math.cos(q-.8),22+3*math.sin(q-.8))]),t['d'],ink=False)
        A.gem(24,22,t['g'],4)
    if k in(3,4):
        for x,y in[(12,10),(36,10),(24,39)]: A.gem(x,y,t['g'],1)
    return A

def elmo(t,k):
    A=Art()
    if k==4:
        for s in(-1,1): A.put(A.mask(pts=[(24+s*11,20),(24+s*20,14),(24+s*20,3),(24+s*16,11),(24+s*10,13)]),t['d'])
    if k>=5: wing(A,13,15,-1,t['d'],3,12); wing(A,35,15,1,t['d'],3,12)
    if k in(2,3): A.put(A.mask(pts=[(22,10),(20,2),(28,1),(36,5),(39,14),(37,22),(33,12),(27,8)]),t['g'])
    A.put(A.mask(pts=[(11,24),(12,15),(17,9),(24,7),(31,9),(36,15),(37,24),(37,35),(32,42),(27,42),(27,28),(21,28),(21,42),(16,42),(11,35)]),t['m'],split=XX>25)
    A.a[A.mask(pts=[(14,24),(34,24),(34,28),(27,29),(27,41),(21,41),(21,29),(14,28)])]=(*INK,255)
    A.put(A.mask(pts=[(11,19),(37,19),(37,23),(11,23)]),t['d'],ink=k>0)
    A.put(A.mask(pts=[(22,8),(26,8),(26,33),(24,36),(22,33)]),t['d'] if k else t['m'],ink=k>1)
    eye=t['g'][2] if k>=2 else t['m'][0]
    for x in(17,18,30,31): A.dot(x,26,eye)
    if k>=3: 
        for x,y in[(17,12),(24,3),(31,12)]: A.put(A.mask(pts=[(x-2,y+4),(x,y-3),(x+2,y+4)]),t['d'])
    if k>=1: A.gem(24,20,t['g'],1 if k<3 else 2)
    return A

def armadura(t,k):
    A=Art()
    if k>=5: wing(A,9,12,-1,t['d'],2,9); wing(A,39,12,1,t['d'],2,9)
    m=t['h'] if k==0 else t['m']
    A.put(A.mask(pts=[(13,10),(19,8),(21,12),(24,14),(27,12),(29,8),(35,10),(35,22),(33,30),(35,42),(24,45),(13,42),(15,30),(13,22)]),m,split=XX>24)
    A.a[A.mask(pts=[(19,7),(29,7),(27,11),(24,13),(21,11)])]=(*INK,255)
    for y in(33,37,41): A.a[y,16:33]=np.where(A.a[y,16:33,3:]>0,np.array([*m[0],255]),A.a[y,16:33])
    A.put(A.mask(pts=[(14,28),(34,28),(34,31),(14,31)]),t['d'])
    if k>=1: A.put(A.mask(pts=[(23,14),(25,14),(25,28),(23,28)]),t['d'],ink=False)
    q=3 if k<2 else 5
    for s in(-1,1):
        A.put(A.mask(pts=[(24+s*9,9),(24+s*(14+q*.5),8),(24+s*(15+q),14),(24+s*(14+q*.6),20),(24+s*10,18)]),t['d'] if k>1 else m)
        if k in(3,4): A.put(A.mask(pts=[(24+s*13,9),(24+s*20,2),(24+s*18,11)]),t['m'])
    if k>=2: A.gem(24,20,t['g'],2 if k<4 else 3)
    if k>=1: A.gem(24,29,t['g'],1)
    return A

def finish(A,k,t):
    a=A.a; al=a[...,3]>0; o=np.zeros_like(al)
    for dx,dy in[(1,0),(-1,0),(0,1),(0,-1)]: o|=np.roll(np.roll(al,dy,0),dx,1)
    o&=~al; o[0]=o[-1]=o[:,0]=o[:,-1]=False; 
    if k>=3: a[o]=(*t['g'][1 if k<5 else 2],255)      # aura colorida a partir de lendario
    rnd=random.Random(int(k*7+al.sum()))
    free=[(x,y) for y in range(3,45) for x in range(3,45) if not a[max(0,y-2):y+3,max(0,x-2):x+3,3].any()]
    for _ in range([0,0,0,3,4,6,9][k]):
        if not free: break
        x,y=rnd.choice(free); a[y,x]=(*t['g'][3],255)
        if k>=5:
            for dx,dy in[(1,0),(-1,0),(0,1),(0,-1)]: a[y+dy,x+dx]=(*t['g'][2],255)
    if k==6:  # estrelas dentro do item
        ys,xs=np.where(al)
        for _ in range(12): i=rnd.randrange(len(ys)); a[ys[i],xs[i]]=(255,255,255,255)
    return a

# ---- materiais
def mat(n):
    A=Art(); g=lambda s:R(s)
    if n=='minerio':
        A.put(A.mask(pts=[(6,34),(10,20),(20,11),(33,12),(42,24),(41,36),(30,42),(14,41)]),g('3b3a44 5e5d6a 85848f b3b2ba'),split=XX+YY>58)
        for x,y in[(17,22),(28,19),(33,31),(20,34)]: A.gem(x,y,g('8a4310 d57a22 ffb04d ffe6ad'),3)
    if n=='erva':
        A.put(A.mask(line=[(24,44),(23,30),(25,14)],w=2),g('24502a 3b7a3a 5ba04c 90cf72'))
        for x,y,s in[(23,34,-1),(24,30,1),(24,24,-1),(25,20,1),(25,16,-1)]: A.put(A.mask(pts=[(x,y),(x+s*6,y-8),(x+s*15,y-9),(x+s*11,y-1)]),g('1f6b36 34a04c 69cf6c b8f2a0'))
        A.put(A.mask(ell=(20,5,30,15)),g('a53a6a e0669a ff9dc4 ffdcec')); A.dot(25,10,c('ffe066'))
    if n=='essencia':
        A.put(A.mask(pts=[(24,3),(35,18),(31,39),(24,45),(17,39),(13,18)]),g('1c7f8e 35bccb 82eef0 e4ffff'),split=XX>24)
        A.put(A.mask(pts=[(9,24),(14,31),(13,41),(9,44),(5,38)]),g('1c7f8e 35bccb 82eef0 e4ffff')); A.put(A.mask(pts=[(39,26),(43,34),(40,44),(35,40),(34,33)]),g('1c7f8e 35bccb 82eef0 e4ffff'))
    if n=='couro':
        A.put(A.mask(pts=[(8,8),(17,12),(24,7),(31,12),(40,8),(37,20),(42,32),(34,34),(31,43),(24,38),(17,43),(14,34),(6,32),(11,20)]),g('5a3018 8a4f28 b5733f dda06a'))
        for x,y in[(18,20),(29,18),(24,28),(17,31),(31,29)]: A.dot(x,y,c('5a3018')); A.dot(x+1,y,c('5a3018'))
    if n=='pocao':
        A.put(A.mask(pts=[(20,12),(28,12),(28,20),(37,31),(35,42),(13,42),(11,31),(20,20)]),g('7e98a5 aecbd4 d8eef0 ffffff'))
        A.put(A.mask(pts=[(16,28),(32,28),(34,32),(33,40),(15,40),(14,32)]),g('9c1530 d92c45 ff6c6c ffc2b5'),ink=False)
        A.put(A.mask(pts=[(19,6),(29,6),(28,12),(20,12)]),g('5a3a20 8a5c34 b5824f d9ad78')); A.dot(18,32,c('ffffff')); A.dot(18,33,c('ffffff'))
    if n=='ouro':
        for x,y in[(8,28),(22,30),(15,18)]: A.put(A.mask(ell=(x,y,x+17,y+13)),g('9a5c0c e6a51c ffd650 fff6b8')); A.put(A.mask(ell=(x+5,y+3,x+12,y+9)),g('b87a10 c98c14 ffe37a fff6b8'),ink=False)
    a=A.a; return a

ITENS=[('espada',espada),('arco',arco),('cajado',cajado),('escudo',escudo),('elmo',elmo),('armadura',armadura)]
MATS=['minerio','erva','couro','essencia','pocao','ouro']
if __name__=='__main__':
    atlas=Image.new('RGBA',(N*8,N*6))
    for r,(n,f) in enumerate(ITENS):
        for k,t in enumerate(T):
            i=Image.fromarray(finish(f(t,k),k,t),'RGBA'); atlas.paste(i,(k*N,r*N)); i.resize((192,192),0).save(OUT+f'itens/{n}-{k+1}-{t["id"]}.png',optimize=True)
    for r,m in enumerate(MATS):
        i=Image.fromarray(mat(m),'RGBA'); atlas.paste(i,(7*N,r*N)); i.resize((192,192),0).save(OUT+f'itens/material-{m}.png',optimize=True)
    atlas.save(OUT+'itens.png',optimize=True)
