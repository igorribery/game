"""Recorta os sprites atuais (fundo magenta -> transparente) e gera variantes de cor."""
import os, numpy as np
from PIL import Image
import nd
HERE=os.path.dirname(os.path.abspath(__file__)); SRC=os.path.join(HERE,'../../public/assets/'); OUT=os.path.join(HERE,'../img/')
H=150  # altura final do maior quadro

def hsv(a): return np.asarray(Image.fromarray(a).convert('HSV')).astype(int)
def rgb(h): return np.asarray(Image.fromarray(h.astype('uint8'),'HSV').convert('RGB'))

def cut(name,x0=0,x1=1280):
    a=np.asarray(Image.open(SRC+f'sprites/{name}_sheet.jpg').convert('RGB'))
    h=hsv(a); hue,sat,val=h[...,0],h[...,1],h[...,2]
    key=(hue>205)&(hue<244)&(sat>50)&(val>95)          # magenta/rosa do fundo
    pale=(hue>200)&(hue<250)&(sat>18)&(val>190)          # paineis claros e linhas
    white=(sat<40)&(val>205)
    bg=key|pale
    outside=nd.border(bg|white)
    strong=(hue>208)&(hue<238)&(sat>150)&(val>150)
    fg=~(outside|strong|(key if name!='rotworm' else outside))
    fg=nd.binary_opening(fg,iterations=2)
    fg=nd.binary_erosion(fg,iterations=1)
    if name=='dragon': fg[:,974:982]=False   # o fogo encosta no quadro seguinte
    frames=[]
    lab,n=nd.label(nd.binary_opening(nd.binary_dilation(fg,iterations=2),iterations=3),3000)
    size=[(lab==i+1).sum() for i in range(n)]
    big=sorted(range(n),key=lambda i:-size[i])[:4]
    big.sort(key=lambda i:np.where((lab==i+1).any(0))[0][0])
    for i in big:
        m=(lab==i+1)&fg; ys,xs=np.where(m)
        y0,y1,xa,xb=ys.min(),ys.max()+1,xs.min(),xs.max()+1
        px=a[y0:y1,xa:xb].astype(int).copy(); mm=m[y0:y1,xa:xb]
        r,g,b=px[...,0],px[...,1],px[...,2]                 # tira o rosa vazado nas bordas
        rim=mm&~nd.binary_erosion(mm,iterations=4)&(b>g+18)&(r>g+18)
        for c in (0,2): px[...,c]=np.where(rim,g+8,px[...,c])
        frames.append(np.dstack([px,mm*255]).astype('uint8'))
    return frames

def save(name,frames):
    k=H/max(f.shape[0] for f in frames); ims=[Image.fromarray(f,'RGBA') for f in frames]
    ims=[i.resize((max(1,round(i.width*k)),max(1,round(i.height*k))),Image.LANCZOS) for i in ims]
    w=max(i.width for i in ims)+4; s=Image.new('RGBA',(w*len(ims),H))
    for n,i in enumerate(ims): s.paste(i,(n*w+(w-i.width)//2,H-i.height))
    s.quantize(160,method=Image.Quantize.FASTOCTREE).save(OUT+name+'.png',optimize=True); return len(ims),w

def tint(frames,hue,sat=1.0,val=1.0,flat=False):
    out=[]
    for f in frames:
        h=hsv(f[...,:3]); 
        h[...,0]=hue if flat else (h[...,0]+hue)%256
        if flat: h[...,1]=np.clip(h[...,1]*.35+90,0,255)
        h[...,1]=np.clip(h[...,1]*sat,0,255); h[...,2]=np.clip(h[...,2]*val,0,255)
        out.append(np.dstack([rgb(h),f[...,3]]))
    return out

V={'gelo':dict(hue=138,flat=True,sat=.95,val=1.12),'sombra':dict(hue=196,flat=True,sat=.8,val=.62),'dourado':dict(hue=30,flat=True,sat=1.35,val=1.2)}
HEROIS=['warrior','mage','druid','paladin']
def job(m):
    f=cut(m); r=save(m,f)
    if m not in HEROIS:
        for v,o in V.items(): save(f'{m}-{v}',tint(f,**o))
    return m,r
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    with ProcessPoolExecutor(4) as ex: print(dict(ex.map(job,['rat','bug','troll','orc','minotaur','rotworm','dragon']+HEROIS)))
    for b in ['rats','bugs','trolls','orcs','minotaurs','rotworms','dragons']:
        Image.open(SRC+f'sprites/bg_{b}.jpg').resize((960,540),Image.LANCZOS).save(OUT+f'bg-{b}.jpg',quality=74,optimize=True)
    for a in ['druid','knight','mago','paladin']:
        i=Image.open(SRC+f'avatar-{a}.png').convert('RGB'); c=(704,384); r=372
        i.crop((c[0]-r,c[1]-r,c[0]+r,c[1]+r)).resize((220,220),Image.LANCZOS).save(OUT+f'av-{a}.jpg',quality=82)
