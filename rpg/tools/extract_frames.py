import sys, json
from PIL import Image, ImageFilter
from collections import deque
src=sys.argv[1]; out=sys.argv[2]
im=Image.open(src).convert('RGB'); px=im.load(); W,H=im.size
ROWS=[105,213,318,422,527,629,729,829,936]
COLS=[202,341,485,621,709,859,1001,1125,1260,1395,1536]
ANIMS=['idle','walk','run','jump','attack','special','defend','dodge','hurt','fall']
CHARS=['hero','rosa','rosaboy','sasifu','samurai','zombie','sheep','elf']
def bgmask(x0,y0,x1,y1):
    w,h=x1-x0,y1-y0
    # bg reference: median of border pixels
    border=[px[x,y0+3] for x in range(x0+3,x1-3)]+[px[x,y1-4] for x in range(x0+3,x1-3)]
    border.sort(key=sum); ref=border[len(border)//2]
    def isbg2(x,y):
        c=px[x,y]
        if abs(c[0]-ref[0])+abs(c[1]-ref[1])+abs(c[2]-ref[2])<24 and max(c)<70: return True
        a=sum(c)/3
        if max(c)-min(c)>16 or a<30 or a>95: return False
        vals=[sum(px[x+dx,y+dy])/3 for dx in (-1,0,1) for dy in (-1,0,1)]
        return max(vals)-min(vals)<9
    bg=[[False]*w for _ in range(h)]
    q=deque()
    for x in range(w):
        for y in (0,1,2,h-1,h-2,h-3): q.append((x,y))
    for y in range(h):
        for x in (0,1,2,w-1,w-2,w-3): q.append((x,y))
    while q:
        x,y=q.popleft()
        if x<0 or y<0 or x>=w or y>=h or bg[y][x]: continue
        if not isbg2(x0+x,y0+y): continue
        bg[y][x]=True
        q.extend(((x+1,y),(x-1,y),(x,y+1),(x,y-1)))
    return bg
def comps(bg,w,h):
    seen=[[False]*w for _ in range(h)]; res=[]
    for y in range(h):
        for x in range(w):
            if bg[y][x] or seen[y][x]: continue
            q=[(x,y)]; seen[y][x]=True; pts=0; bx0=bx1=x; by0=by1=y
            while q:
                cx,cy=q.pop(); pts+=1
                bx0=min(bx0,cx);bx1=max(bx1,cx);by0=min(by0,cy);by1=max(by1,cy)
                for nx,ny in ((cx+1,cy),(cx-1,cy),(cx,cy+1),(cx,cy-1)):
                    if 0<=nx<w and 0<=ny<h and not bg[ny][nx] and not seen[ny][nx]:
                        seen[ny][nx]=True; q.append((nx,ny))
            res.append([bx0,by0,bx1,by1,pts])
    return res
meta={}
for ci,ch in enumerate(CHARS):
    y0,y1=ROWS[ci]+3,ROWS[ci+1]-2
    # portrait
    pim=im.crop((4,y0,92,y1)); pim.save(f'{out}/{ch}_portrait.png')
    meta[ch]={}
    for ai,an in enumerate(ANIMS):
        x0,x1=COLS[ai]+3,COLS[ai+1]-3
        w,h=x1-x0,y1-y0
        bg=bgmask(x0,y0,x1,y1)
        N={'idle':3,'walk':3,'run':3,'jump':2,'attack':3,'special':2,'defend':2,'dodge':3,'hurt':2,'fall':2}[an]
        colc=[sum(1 for y in range(h) if not bg[y][x]) for x in range(w)]
        xs=[x for x in range(w) if colc[x]>2]
        fx0,fx1=xs[0],xs[-1]
        cuts=[fx0]
        for k in range(1,N):
            ideal=fx0+(fx1-fx0)*k//N
            best=min(range(max(fx0+5,ideal-14),min(fx1-5,ideal+14)),key=lambda x:(colc[x],abs(x-ideal)))
            cuts.append(best)
        cuts.append(fx1+1)
        frames=[]
        for k in range(N):
            a,b=cuts[k],cuts[k+1]
            ys=[y for y in range(h) for x in range(a,b) if not bg[y][x]]
            if not ys: continue
            ya,yb=min(ys),max(ys)
            # trim x
            xa=min(x for x in range(a,b) if colc[x]>0); xb=max(x for x in range(a,b) if colc[x]>0)
            cw,chh=xb-xa+1,yb-ya+1
            fr=Image.new('RGBA',(cw,chh)); fp=fr.load()
            for yy in range(chh):
                for xx in range(cw):
                    if not bg[ya+yy][xa+xx]:
                        r,g,b=px[x0+xa+xx,y0+ya+yy]; fp[xx,yy]=(r,g,b,255)
            fr.save(f'{out}/{ch}_{an}_{k}.png'); frames.append([cw,chh])
        meta[ch][an]=frames
json.dump(meta,open(f'{out}/meta.json','w'),indent=0)
print(json.dumps({c:{a:len(v) for a,v in m.items()} for c,m in meta.items()}))
