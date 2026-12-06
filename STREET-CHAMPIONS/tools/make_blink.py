# Uso: python3 tools/make_blink.py  (grava portrait_half/closed/glow.png em assets/characters/<id>/)
# Gera quadros de piscar (meio fechado e fechado) e de olhos brilhando a partir do retrato original.
import sys
from PIL import Image, ImageDraw, ImageFilter
import numpy as np
import os
BASE=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','characters')+os.sep
# olhos: (cx, cy, rx, ry, inclinação da linha) em px do retrato 256x256
EYES={
 'kairo':  [(167,119,12,5,0.4)],
 'nayara': [(138,129,12,8,0.0)],
 'ragnar': [(115,99,9,5,0.3)],
 'vex':    [(136,84,12,7,-0.2)],
 'caua':   [(113,93,9,4,0.0)],
}
GLOW={'golem':[(107,70,9,5)],'akuma':[(138,121,7,3),(160,121,6,3)],'rosa':[(86,99,12,5),(110,99,10,5)]}
def px(a,x,y): return tuple(int(v) for v in a[int(y),int(x),:3])
def lid(im, eyes, k):
    """Pálpebra por clonagem: a pele logo abaixo do olho é copiada para dentro do contorno do olho (mantém textura e
    sombreado do desenho); a borda da pálpebra é um arco suave entre o arco de cima e um arco de baixo achatado;
    linha dos cílios mais grossa no meio. k = 0.5 meio fechado, 1 fechado."""
    a=np.array(im.convert('RGBA')).astype(float); out=a.copy(); H,W=a.shape[:2]
    lines=[]
    def arcs(cx,cy,rx,ry,u):
        q=np.sqrt(max(0.0,1-u*u)); yt=cy-(ry+1.5)*q; yb=cy+ry*0.35+(ry*0.45)*q
        return yt, yt+(yb-yt)*k
    for (cx,cy,rx,ry,tilt) in eyes:
        off=int(round(2*ry+5)); cells=[]
        for y in range(int(cy-ry-4),int(cy+ry+4)):
            for x in range(int(cx-rx-3),int(cx+rx+4)):
                u=(x-cx)/(rx+2.0)
                if abs(u)>=1: continue
                yt,yl=arcs(cx,cy,rx,ry,u); yl-=tilt*u*2
                m=np.clip(yl-y+0.5,0,1)*np.clip((y-yt+3.0)/3.5,0,1)*np.clip((1-abs(u))*3,0,1)
                if m<=0: continue
                src=a[min(H-1,y+off),x,:3]
                shade=0.84+0.16*np.clip((y-yt)/max(1.0,(yl-yt)),0,1)
                cells.append((y,x,m,src*shade))
        # ajuste de cor: aproxima a média da pele clonada da média da borda em volta do olho (sombra/maquiagem)
        mask={(y,x) for (y,x,m,_) in cells if m>0.5}
        ring=[a[y+dy,x+dx,:3] for (y,x) in mask for dy,dx in ((-3,0),(3,0),(0,-3),(0,3)) if (y+dy,x+dx) not in mask and a[y+dy,x+dx,:3].sum()>150]
        if cells and ring:
            shift=(np.mean(ring,axis=0)-np.mean([c[3] for c in cells],axis=0))*0.6
        else: shift=0
        for (y,x,m,col) in cells: out[y,x,:3]=out[y,x,:3]*(1-m)+(col+shift)*m
        pts=[]
        for u in np.linspace(-1.0,1.05,18):
            yt,yl=arcs(cx,cy,rx,ry,min(abs(u),0.999)); pts.append((cx+u*(rx+1.5), yl-tilt*u*2))
        lines.append(pts)
    img=Image.fromarray(out.clip(0,255).astype('uint8'),'RGBA'); d=ImageDraw.Draw(img)
    for pts in lines:
        d.line(pts,fill=(28,16,12,255),width=1)
        n=len(pts); d.line(pts[n//5:n-n//6],fill=(28,16,12,255),width=2)   # cílios: grosso no meio, fino nas pontas
    return img
def glow(im, eyes, col):
    g=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(g)
    for (cx,cy,rx,ry) in eyes: d.ellipse([cx-rx,cy-ry,cx+rx,cy+ry],fill=col+(255,))
    halo=g.filter(ImageFilter.GaussianBlur(5)); core=Image.new('RGBA',im.size,(0,0,0,0)); dc=ImageDraw.Draw(core)
    for (cx,cy,rx,ry) in eyes: dc.ellipse([cx-rx*0.6,cy-ry*0.5,cx+rx*0.6,cy+ry*0.5],fill=(255,255,240,255))
    out=im.copy(); out.alpha_composite(halo); out.alpha_composite(halo); out.alpha_composite(core.filter(ImageFilter.GaussianBlur(1)))
    return out
ENERGY={'kairo':(155,107,255),'nayara':(127,216,255),'ragnar':(255,106,31),'vex':(180,92,255),'akuma':(60,255,154),'golem':(255,138,42),'rosa':(255,79,200),'caua':(61,220,106)}
for idn in ['kairo','nayara','ragnar','vex','akuma','golem','rosa','caua']:
    im=Image.open(BASE+idn+'/portrait.png').convert('RGBA')
    if idn in EYES:
        lid(im,EYES[idn],0.5).save(BASE+idn+'/portrait_half.png'); lid(im,EYES[idn],1.0).save(BASE+idn+'/portrait_closed.png')
    ge=[(e[0],e[1],e[2],e[3]) for e in EYES.get(idn,[])] or GLOW[idn]
    glow(im,ge,ENERGY[idn]).save(BASE+idn+'/portrait_glow.png')
print('ok')
