import math, json
from PIL import Image
def hx(c): return tuple(int(c[i:i+2],16) for i in (1,3,5))
def mixc(a,b,t):
  A,B=hx(a),hx(b); return '#%02x%02x%02x'%tuple(round(A[i]+(B[i]-A[i])*t) for i in range(3))
E=lambda cx,cy,rx,ry:(lambda x,y:((x-cx)/rx)**2+((y-cy)/ry)**2<=1)
Rc=lambda a,b,c,d:(lambda x,y:a<=x<c and b<=y<d)
AND=lambda *f:(lambda x,y:all(g(x,y) for g in f))
OR=lambda *f:(lambda x,y:any(g(x,y) for g in f))
NOT=lambda f:(lambda x,y:not f(x,y))
def Cap(ax,ay,bx,by,r):
  def f(x,y):
    dx,dy=bx-ax,by-ay; t=max(0,min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy)))
    return (x-ax-dx*t)**2+(y-ay-dy*t)**2<=r*r
  return f
def Poly(pts):
  def f(x,y):
    c=False;n=len(pts)
    for i in range(n):
      x1,y1=pts[i];x2,y2=pts[(i+1)%n]
      if (y1>y)!=(y2>y) and x<(x2-x1)*(y-y1)/(y2-y1)+x1: c=not c
    return c
  return f
SS=[(i+.5)/4 for i in range(4)]
class R:
  def __init__(s,W,H,k): s.W,s.H,s.k=W,H,k; s.c=[[None]*W for _ in range(H)]; s.cov=[[0]*W for _ in range(H)]; s.lay=[[-1]*W for _ in range(H)]; s.n=0
  def layer(s,test,col,shade=None,hi=None,line=False,sh=(0.9,0.9),hl=(-0.9,-0.9),solid=False):
    k=s.k; s.n+=1; L=s.n
    for y in range(s.H):
      for x in range(s.W):
        cov=0
        for sy in SS:
          for sx in SS:
            if test((x+sx)/k,(y+sy)/k): cov+=1
        cov/=16
        if cov<0.5: continue
        u,v=(x+.5)/k,(y+.5)/k
        c=col
        if shade and not test(u-sh[0],v-sh[1]): c=shade
        elif hi and not test(u-hl[0],v-hl[1]): c=hi
        s.c[y][x]=c; s.cov[y][x]=cov; s.lay[y][x]=L if line else s.lay[y][x] if solid else L
        if line: s.lay[y][x]=-L  # negative marks line layer
    return L
  def dot(s,pts,col):
    for x,y in pts:
      if 0<=x<s.W and 0<=y<s.H: s.c[y][x]=col
  def finish(s,ink,aa=True):
    W,H=s.W,s.H; c=s.c; out=[r[:] for r in c]
    # inner lines for line layers
    for y in range(H):
      for x in range(W):
        L=s.lay[y][x]
        if L<0:
          for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
            X,Y=x+dx,y+dy
            if 0<=X<W and 0<=Y<H and c[Y][X] and abs(s.lay[Y][X])<-L and abs(s.lay[Y][X])!=-L:
              out[y][x]=mixc(c[y][x],ink,.55);break
    # AA on edge pixels
    if aa:
      for y in range(H):
        for x in range(W):
          if c[y][x] and s.cov[y][x]<0.7:
            if any(not(0<=x+dx<W and 0<=y+dy<H) or not c[y+dy][x+dx] for dx,dy in ((1,0),(-1,0),(0,1),(0,-1))):
              out[y][x]=mixc(out[y][x],ink,.35)
    # outer outline
    o2=[r[:] for r in out]
    for y in range(H):
      for x in range(W):
        if out[y][x]: continue
        for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
          X,Y=x+dx,y+dy
          if 0<=X<W and 0<=Y<H and out[Y][X]:
            o2[y][x]=ink;break
    # soften outline corners: outline pixels with only diagonal contact are dropped
    s.c=o2; return s
  def img(s,sc):
    im=Image.new('RGBA',(s.W,s.H),(0,0,0,0))
    for y in range(s.H):
      for x in range(s.W):
        if s.c[y][x]: im.putpixel((x,y),hx(s.c[y][x])+(255,))
    return im.resize((s.W*sc,s.H*sc),Image.NEAREST)
P=dict(ink='#3f2740',skin='#ffe4d2',skinSh='#f5c2ad',skinHi='#fff3ea',hair='#33263f',hairSh='#241a2e',hairHi='#5c4a7c',
hat='#2e2740',hatHi='#5d5480',brim='#574d72',brimHi='#7d72a0',band='#8a3e5c',
robe='#e3edff',robeSh='#b9cbee',robeHi='#ffffff',cuff='#8fa8de',collar='#fffdf8',sash='#ff6b84',sashSh='#d84a66',
pants='#f1ece6',pantsSh='#cfc6c8',shoe='#4d3a55',shoeHi='#7a6585',
lash='#2a1b31',iris='#4a3a86',iris2='#7e6cc8',white='#ffffff',blush='#ffaabb',mouth='#b94b67',tongue='#ff8aa2',
paper='#ffe07a',paperSh='#efbd48',seal='#e2404e')
def hero(k,pose='idle',blink=False):
  W,H=round(40*k),round(54*k)
  r=R(W,H,k); cx=20
  # legs & shoes
  r.layer(OR(Rc(16.2,44,19.6,48),Rc(20.4,44,23.8,48)),P['pants'],P['pantsSh'])
  r.layer(OR(E(17.6,48.6,2.6,1.4),E(22.4,48.6,2.6,1.4)),P['shoe'],None,P['shoeHi'],line=True)
  # robe torso
  torso=Poly([(cx-5.6,24.2),(cx+5.6,24.2),(cx+9.4,44.6),(cx-9.4,44.6)])
  r.layer(torso,P['robe'],P['robeSh'],P['robeHi'],sh=(1.2,1.2))
  r.layer(AND(torso,lambda x,y:y>42.6),P['cuff'],line=False)
  # collar V (white git)
  r.layer(AND(torso,lambda x,y:y<31 and abs(abs(x-cx)-(y-24.2)*0.75)<0.75),P['collar'])
  r.layer(AND(torso,lambda x,y:abs(x-cx-0.5)<0.5 and y>30),P['robeSh'])
  # sash with bow
  r.layer(AND(torso,lambda x,y:31<=y<33.2),P['sash'],P['sashSh'])
  r.layer(OR(E(cx+2.6,33.4,1.3,1.6),Poly([(cx+2.2,34),(cx+3.6,34),(cx+4.2,38.2),(cx+2.8,37.6)])),P['sash'],P['sashSh'],line=True)
  # head
  head=E(cx,16.4,8.4,7.8)
  r.layer(head,P['skin'],P['skinSh'],None,sh=(1.4,1.4))
  # hair
  hair=AND(head,OR(lambda x,y:y<13.2+1.3*abs(math.sin((x-cx)*0.7)),lambda x,y:abs(x-cx)>6.6 and y<19.5))
  r.layer(hair,P['hair'],P['hairSh'],P['hairHi'],line=True,sh=(0,1),hl=(0,-1))
  # gat
  r.layer(OR(AND(E(cx,6.2,4.6,5.4),lambda x,y:y<8.6),Rc(cx-4.6,6,cx+4.6,8.6)),P['hat'],None,P['hatHi'],hl=(-1,-1))
  r.layer(Rc(cx-4.6,7.1,cx+4.6,8.6),P['band'])
  r.layer(E(cx,9.4,14.2,1.55),P['brim'],None,P['brimHi'],line=True,hl=(-1,-1))
  # face: hand-placed pixel patterns per resolution
  big = k>1.1
  D,I,J,Wh=P['lash'],P['iris'],P['iris2'],P['white']
  if big:
    Lx,Rx,ey=20,28,21
    open_=[".dd.","dWdd","dddd","dIJd",".II."]
    happy=["....",".dd.","d..d"]
    shut=["....","....","....","dddd"]
  else:
    Lx,Rx,ey=15,21,16
    open_=[".dd.","dWdd","dddd","dIJd"]
    happy=["....",".dd.","d..d"]
    shut=["....","....","dddd"]
  pat=happy if pose=='happy' else shut if blink else open_
  cm={'d':D,'W':Wh,'I':I,'J':J}
  for ex,flip in ((Lx,False),(Rx,True)):
    for j,row in enumerate(pat):
      rr=row[::-1] if flip and pose!='happy' and not blink else row
      if flip and not (pose=='happy' or blink):
        rr=row  # keep highlight on the left for both eyes (same light)
      for i,ch in enumerate(rr):
        if ch!='.': r.dot([(ex+i,ey+j)],cm[ch])
    if big and pose!="happy" and not blink:
      # little outer lash flick
      r.dot([(ex-1,ey) if not flip else (ex+len(pat[0]),ey)],D)
  r.layer(OR(E(cx-6.0,20.4,1.7,0.75),E(cx+6.0,20.4,1.7,0.75)),P['blush'])
  if big: mx,my=25,27
  else: mx,my=19,21
  if pose=='happy':
    r.dot([(mx-1,my),(mx,my),(mx+1,my),(mx+2,my)],P['mouth']); r.dot([(mx,my+1),(mx+1,my+1)],P['tongue'])
  elif pose=='cast':
    r.dot([(mx,my),(mx+1,my),(mx,my+1),(mx+1,my+1)],P['mouth'])
  else:
    r.dot([(mx-1,my),(mx+2,my),(mx,my+1),(mx+1,my+1)],P['mouth'])
  # sleeves / arms
  def sleeve(side):
    x0=cx+side*6.2
    return Poly([(x0-side*0.8,24.6),(x0+side*2.6,25.6),(x0+side*4.6,34.6),(x0+side*4.2,37.4),(x0-side*0.4,37.4),(x0-side*0.9,30)])
  if pose=='happy':
    for side in (-1,1):
      sl=Cap(cx+side*6,26.5,cx+side*9.6,21,2.4)
      r.layer(sl,P['robe'],P['robeSh'],P['robeHi'],line=True)
      r.layer(E(cx+side*10.2,19.6,1.4,1.3),P['skin'],P['skinSh'],line=True)
  else:
    L=sleeve(-1); r.layer(L,P['robe'],P['robeSh'],P['robeHi'],line=True)
    r.layer(AND(L,lambda x,y:y>35.6),P['cuff'])
    r.layer(E(cx-8.6,38.4,1.4,1.2),P['skin'],P['skinSh'],line=True)
    if pose=='cast':
      tal=Rc(cx+9.6,4.4,cx+16.6,15.2)
      r.layer(tal,P['paper'],P['paperSh'],line=True,sh=(-1,0))
      r.layer(AND(E(cx+13.1,7.6,1.7,1.7),NOT(E(cx+13.1,7.6,0.8,0.8))),P['seal'])
      r.layer(OR(Cap(cx+13.1,9.6,cx+11.9,11.2,0.5),Cap(cx+11.9,11.2,cx+14.3,12.4,0.5),Cap(cx+14.3,12.4,cx+13.1,13.8,0.5)),P['seal'])
      arm=Cap(cx+5.4,26.4,cx+11.6,17.6,2.3)
      r.layer(arm,P['robe'],P['robeSh'],P['robeHi'],line=True)
      r.layer(E(cx+12.4,16.4,1.5,1.4),P['skin'],P['skinSh'],line=True)
    else:
      Rr=sleeve(1); r.layer(Rr,P['robe'],P['robeSh'],P['robeHi'],line=True)
      r.layer(AND(Rr,lambda x,y:y>35.6),P['cuff'])
      r.layer(E(cx+8.6,38.4,1.4,1.2),P['skin'],P['skinSh'],line=True)
  return r.finish(P['ink'])
if __name__=='__main__':
  bg=(253,241,224,255)
  out=Image.new('RGBA',(2000,460),bg); X=10
  for k,sc in ((1,6),(1.3,6)):
    for pose,b in (('idle',False),('cast',False),('happy',False)):
      im=hero(k,pose,b).img(sc)
      out.alpha_composite(im,(X,460-im.height)); X+=im.width+8
  out.save('/tmp/hr/hr.png'); print(X)
