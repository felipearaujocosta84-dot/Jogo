#!/usr/bin/env python3
"""Extrai os quadros dos personagens da folha assets/source/sheet_a_preto.png.
Remove o fundo, recorta cada quadro, calcula a ancora dos pes e monta um atlas por personagem.
Uso: python3 tools/extrair_sprites.py [--preview]
Requer: pillow, numpy, scipy
"""
import numpy as np, json, os, sys
from PIL import Image, ImageDraw
from scipy import ndimage

# Caixas (x0,y0,x1,y1) na folha sheet_a_preto.png, por personagem e por linha
CH = {
 'cavaleiro': {'portrait':(12,8,215,306), 'rows':[
   (20,110,[(205,265),(272,332),(335,395),(397,460),(462,522),(525,585),(587,650),(652,730)]),
   (125,206,[(202,263),(265,333),(335,480),(482,633),(635,766)]),
   (220,281,[(210,358),(367,475),(480,625),(632,743)]),
   (283,376,[(177,305),(315,372),(372,468),(472,570),(572,645),(660,760)])]},
 'samurai': {'portrait':(768,28,978,338), 'rows':[
   (18,113,[(975,1027),(1045,1092),(1115,1157),(1170,1222),(1240,1287),(1302,1350),(1362,1422),(1430,1502)]),
   (128,221,[(970,1047),(1052,1146),(1147,1236),(1240,1393),(1405,1526)]),
   (238,296,[(960,1127),(1145,1242),(1260,1357),(1362,1415),(1422,1508)]),
   (300,376,[(952,1032),(1037,1142),(1145,1230),(1225,1320),(1325,1405),(1415,1526)])]},
 'anjo': {'portrait':(5,383,210,670), 'rows':[
   (388,477,[(212,266),(279,326),(344,394),(409,456),(474,526),(537,616),(617,689),(690,763)]),
   (490,579,[(212,311),(317,398),(400,479),(486,569),(570,736)]),
   (586,674,[(202,319),(334,431),(444,539),(547,656),(671,756)])]},
 'ronin': {'portrait':(783,393,975,670), 'rows':[
   (383,471,[(965,1028),(1040,1098),(1111,1168),(1176,1243),(1254,1331),(1331,1408),(1414,1486)]),
   (478,561,[(955,1026),(1031,1106),(1116,1201),(1204,1307),(1307,1386),(1387,1526)]),
   (573,669,[(968,1160),(1160,1391),(1399,1523)])]},
 'bruxa': {'portrait':(8,703,177,977), 'rows':[
   (708,798,[(202,261),(271,329),(334,394),(394,454),(456,516),(519,581),(596,669),(674,746)]),
   (813,901,[(206,281),(296,381),(381,454),(454,526),(525,591),(591,763)]),
   (903,996,[(199,289),(285,391),(399,481),(484,616),(634,751)])]},
 'sombra': {'portrait':(768,698,984,994), 'rows':[
   (698,793,[(964,1028),(1039,1108),(1114,1176),(1186,1256),(1264,1346),(1345,1416),(1421,1501)]),
   (803,891,[(961,1041),(1046,1208),(1211,1368),(1369,1526)]),
   (889,999,[(929,1111),(1110,1316),(1316,1406),(1409,1523)])]},
}

# Posicao X (na folha) dos pes do personagem em quadros onde o efeito domina o recorte
FEET = {
 'cavaleiro': {'r1f2':365,'r1f3':515,'r1f4':660,'r2f0':250,'r2f2':520,'r3f0':225},
 'samurai': {'r1f1':1085,'r1f3':1270,'r1f4':1440,'r2f0':1020},
 'anjo': {'r1f4':695,'r2f0':255},
 'ronin': {'r1f3':1265,'r1f5':1420,'r2f0':1005,'r2f1':1205},
 'bruxa': {},
 'sombra': {'r1f1':1090,'r1f2':1250,'r1f3':1405,'r2f0':990,'r2f1':1170},
}
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC=os.path.join(ROOT,'assets/source/sheet_a_preto.png')
OUT=os.path.join(ROOT,'assets/personagens')
PREVIEW='--preview' in sys.argv
img=np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
def cut(box, keep_frac=0.06, feet=None):
    x0,y0,x1,y1=box
    c=img[y0:y1,x0:x1]
    lum=c.max(2)
    body=lum>30
    body=ndimage.binary_opening(body,iterations=1)
    lab,n=ndimage.label(ndimage.binary_dilation(body,iterations=2))
    if n==0: return None
    sizes=ndimage.sum(body,lab,range(1,n+1))
    big=sizes.max()
    keep=np.isin(lab,[i+1 for i,s in enumerate(sizes) if s>=big*keep_frac])
    solid=ndimage.binary_fill_holes(ndimage.binary_closing(body&keep,iterations=2))
    # alpha: solid=1, glow around kept region fades with luminance
    near=ndimage.binary_dilation(keep,iterations=3)
    glow=np.clip((lum-12)/38,0,1)*near
    a=np.maximum(solid.astype(np.float32),glow)
    a[a<0.08]=0
    ys,xs=np.nonzero(a>0)
    if len(xs)==0: return None
    tx0,tx1,ty0,ty1=xs.min(),xs.max()+1,ys.min(),ys.max()+1
    rgba=np.dstack([c,a*255]).astype(np.uint8)[ty0:ty1,tx0:tx1]
    s=solid[ty0:ty1,tx0:tx1]
    sy,sx=np.nonzero(s)
    if len(sy)==0: sy,sx=np.nonzero(rgba[...,3]>0)
    rowc=np.bincount(sy,minlength=s.shape[0])
    rows_ok=np.nonzero(rowc>=3)[0]
    bot=rows_ok.max() if len(rows_ok) else sy.max()
    top=sy.min(); band=sx[sy>=top+(bot-top)*0.6]
    ax=int(np.median(band)); ay=int(bot)+1
    if feet is not None: ax=int(feet-x0-tx0)
    return Image.fromarray(rgba), ax, ay
meta={}
for cid,d in CH.items():
    os.makedirs(f'{OUT}/{cid}',exist_ok=True)
    p=cut(d['portrait'],0.02)[0]; p.save(f'{OUT}/{cid}/retrato.png')
    frames=[]
    for ri,(y0,y1,cols) in enumerate(d['rows']):
        for ci,(x0,x1) in enumerate(cols):
            fid=f'r{ri}f{ci}'
            r=cut((x0,y0,x1,y1),feet=FEET.get(cid,{}).get(fid))
            frames.append({'id':f'r{ri}f{ci}','im':r[0],'ax':r[1],'ay':r[2]})
    # pack atlas (shelf)
    W=1024; x=y=sh=0; pos=[]
    for f in frames:
        w,h=f['im'].size
        if x+w+2>W: x=0;y+=sh+2;sh=0
        pos.append((x,y)); x+=w+2; sh=max(sh,h)
    H=y+sh
    at=Image.new('RGBA',(W,H))
    fm={}
    for f,(px,py) in zip(frames,pos):
        at.paste(f['im'],(px,py)); w,h=f['im'].size
        fm[f['id']]=[px,py,w,h,f['ax'],f['ay']]
    at.save(f'{OUT}/{cid}/sprites.png',optimize=True)
    meta[cid]={'frames':fm,'portrait':list(p.size)}
    # contact sheet
    cs=Image.new('RGB',(1400, 140*len(d['rows'])),(40,40,60)); dr=ImageDraw.Draw(cs)
    k=0
    for ri,(y0,y1,cols) in enumerate(d['rows']):
        xx=5
        for ci in range(len(cols)):
            f=frames[k];k+=1
            bg=Image.new('RGBA',f['im'].size,(40,40,60,255)); bg.alpha_composite(f['im'])
            cs.paste(bg.convert('RGB'),(xx,ri*140+15))
            dr.line([(xx+f['ax'],ri*140+15+f['ay']),(xx+f['ax'],ri*140+15+f['ay']+5)],fill=(0,255,0))
            dr.text((xx,ri*140+2),f['id'],fill=(255,255,0)); xx+=f['im'].size[0]+12
    if PREVIEW: cs.save(f'{OUT}/{cid}/_conferencia.png')
js=os.path.join(ROOT,'js/data/sprites-data.js')
with open(js,'w') as fh:
    fh.write('// Gerado por tools/extrair_sprites.py - nao editar a mao.\n// frames: id -> [x, y, largura, altura, ancoraX (pes), ancoraY (chao)]\n')
    fh.write('window.SPRITE_DATA = '+json.dumps(meta,separators=(',',':'))+';\n')
print('ok')
