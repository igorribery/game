"""Morfologia minima (substitui scipy.ndimage)."""
import numpy as np
from PIL import Image, ImageFilter
def _f(m,n,F): return np.asarray(Image.fromarray(m.astype('uint8')*255).filter(F(2*n+1)))>127
def binary_dilation(m,iterations=1): return _f(m,iterations,ImageFilter.MaxFilter)
def binary_erosion(m,iterations=1): return _f(m,iterations,ImageFilter.MinFilter)
def binary_opening(m,iterations=1): return binary_dilation(binary_erosion(m,iterations),iterations)
def label(m,minimum=0):
    """componentes conexos (4-viz.) por faixas horizontais + union-find"""
    par=[]; runs=[]; prev=[]
    def find(i):
        while par[i]!=i: par[i]=par[par[i]]; i=par[i]
        return i
    d=np.diff(np.pad(m.astype(np.int8),((0,0),(1,1))),axis=1)
    for y in range(m.shape[0]):
        cur=[]; j=0
        for a,b in zip(np.where(d[y]==1)[0].tolist(),np.where(d[y]==-1)[0].tolist()):
            i=len(par); par.append(i); cur.append((a,b,i)); runs.append((y,a,b))
            while j<len(prev) and prev[j][1]<=a: j+=1
            k=j
            while k<len(prev) and prev[k][0]<b: par[find(i)]=find(prev[k][2]); k+=1
        prev=cur
    size={}
    for i,(y,a,b) in enumerate(runs): r=find(i); size[r]=size.get(r,0)+b-a
    ids={r:n+1 for n,r in enumerate(r for r in size if size[r]>=minimum)}
    out=np.zeros(m.shape,int)
    for i,(y,a,b) in enumerate(runs): out[y,a:b]=ids.get(find(i),0)
    return out,len(ids)
def border(m):
    """regiao de m ligada a borda da imagem"""
    l,_=label(np.pad(m,1,constant_values=True)); return (l==l[0,0])[1:-1,1:-1]
