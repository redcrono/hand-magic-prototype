# 배경, 땅, 꾸밈 그림
import math, random
from hr import R,E,Rc,AND,OR,NOT,Cap,Poly
from chars import O,put,INK
from PIL import Image, ImageDraw
def hx(c): return tuple(int(c[i:i+2],16) for i in(1,3,5))+(255,)
def tile_set():
  T={}
  TH={'g':dict(d='#b98a62',ds='#a07352',dh='#cda37a',t='#8fcf72',ts='#5fa75a',th='#c3ec96'),
      'b':dict(d='#8c7a74',ds='#756560',dh='#a59289',t='#6fbf8a',ts='#439069',th='#a9e4ae'),
      's':dict(d='#a9a3bd',ds='#8c86a4',dh='#c5c0d6',t='#dcd8ea',ts='#b2acc8',th='#f6f3ff')}
  for k,P in TH.items():
    rnd=random.Random(7)
    for v in range(3):
      im=Image.new('RGBA',(16,16),hx(P['d'])); px=im.load()
      if k!='s':
        for _ in range(3):
          x,y=rnd.randrange(1,13),rnd.randrange(1,14); 
          for dx,dy,c in((0,0,'dh'),(1,0,'dh'),(0,1,'d'),(1,1,'ds'),(2,1,'ds'),(2,0,'d')): px[x+dx,y+dy]=hx(P[c])
        for _ in range(4): px[rnd.randrange(16),rnd.randrange(16)]=hx(P['ds'])
      else:
        off=0 if v%2 else 8
        for x in range(16): px[x,15]=hx(P['ds']); px[x,7]=hx(P['ds']); px[x,0]=px[x,8]=hx(P['dh'])
        for y in range(8): px[(off+7)%16,y]=hx(P['ds']); px[(off+15)%16,y+8]=hx(P['ds']); 
      T[f'{k}f{v}']=im
      im=im.copy(); px=im.load()
      if k!='s':
        for x in range(16):
          h=4+[0,1,2,1,0,1,3,2,0,1,2,0,1,2,1,0][(x+v*5)%16]
          for y in range(h): px[x,y]=hx(P['th'] if y==0 else P['t'] if y<h-1 else P['ts'])
          px[x,h]=hx(P['ds'])
        for x in(3+v,10-v): px[x,2]=hx(P['th'])
      else:
        for x in range(16):
          for y in range(6): px[x,y]=hx(P['th'] if y==0 else P['t'] if y<4 else P['ts'])
          px[x,6]=hx(P['ds'])
        for y in range(1,5): px[(4+v*5)%16,y]=hx(P['ts'])
      T[f'{k}t{v}']=im
  # 한 방향 발판 (위로만 올라설 수 있음)
  for k,(a,s,h,i) in {'w':('#c98f5c','#9c6640','#eab884','#5a3626'),'m':('#9fce74','#6a9e54','#d2f0a0','#37553a')}.items():
    for n in('l','m','r'):
      im=Image.new('RGBA',(16,16),(0,0,0,0)); px=im.load()
      for x in range(16):
        edge=(n=='l' and x==0) or(n=='r' and x==15)
        for y in range(8): px[x,y]=hx(i if edge or y in(0,7) else h if y==1 else a if y<5 else s)
        if (x==5 or(k=='w' and x==13)) and not edge:
          for y in range(2,7): px[x,y]=hx(s if y<5 else i)
      if n!='m':
        for y in range(8,15):
          for x in((4,5,6) if n=='l' else (9,10,11)): px[x,y]=hx(i if x!=(5 if n=='l' else 10) else s)
      T[f'p{k}{n}']=im
  return T

def thorn():
  im=Image.new('RGBA',(16,12),(0,0,0,0)); d=ImageDraw.Draw(im); i=hx('#3d2a3a')
  for x,h in((0,8),(5,11),(10,7)):
    d.polygon([(x,11),(x+2,11-h),(x+3,11-h),(x+5,11)],fill=hx('#b65c86'),outline=i); d.point([(x+2,11-h+2),(x+2,11-h+3)],fill=hx('#ffc0d8'))
  return im
def pine(v=0):
  r=O(84,104); tr,ts=('#8a5a44','#6b4236')
  r.layer(OR(Cap(40,102,36,66,4.4),Cap(36,66,44,36,3.2),Cap(37,62,22,48,2.0),Cap(40,52,58,46,1.8)),tr,ts,'#a87558')
  for x,y,a,b in((20,46,16,7),(60,42,17,7.4),(42,26,20,8.6),(40,12,13,6.6)) if v==0 else ((24,50,18,7),(58,34,15,7),(38,18,18,8.4)):
    r.layer(OR(E(x,y,a,b),E(x-a*.5,y+2,a*.5,b*.8),E(x+a*.5,y+2,a*.5,b*.8)),'#5fa07a','#3f7a66','#93c99a',line=True,sh=(0,2.6),hl=(0,-1.6))
    for k in range(7): r.dot([(round(x-a*.7+k*a*.22),round(y-1+(k%3))),(round(x-a*.7+k*a*.22)+1,round(y-2+(k%3)))],'#93c99a')
  r.finish('#2f3f4a',aa=False); return r
def bamboo(v=0):
  H=150; r=O(40,H); rnd=random.Random(v+3)
  for x,w,c,s,h in((10,2.6,'#8fce7c','#5f9f62','#c8f0a4'),(24,3.0,'#7cc07a','#4f8f5f','#b4e69c'),(33,2.0,'#6aae76','#467f5c','#9cd694')):
    r.layer(Rc(x-w,0 if v else 4,x+w,H),c,s,h,line=True)
    for y in range(rnd.randrange(8,20),H,24): r.dot([(round(x-w)+i,y) for i in range(round(2*w)+1)],s); r.dot([(round(x-w)+i,y+1) for i in range(round(2*w))],h)
  for _ in range(9):
    x,y=rnd.randrange(8,32),rnd.randrange(8,110); s=rnd.choice((-1,1))
    for k in(0,1,2): r.layer(Poly([(x,y),(x+s*4,y-1+k*3),(x+s*9,y+3+k*4),(x+s*3,y+2+k*3)]),'#7ccf86' if k%2 else '#5bb07a',line=True)
  r.finish('#2c4a48',aa=False); return r
def bush(c=('#7fc47c','#569a66','#b2e49a')):
  r=O(44,24); r.layer(OR(E(12,16,9.5,7),E(23,12,11,9.6),E(33,16,8.6,7),Rc(5,16,39,23.9)),*c,sh=(0.9,2.4)); 
  for x,y in((14,14),(22,8),(30,14),(25,16)): r.dot([(x,y),(x+1,y),(x+1,y-1)],c[2])
  r.finish('#2f4a46',aa=False); return r
def flower(c='#ff9ab4'):
  r=O(12,12); r.layer(Cap(6,7,6,11,0.55),'#569a66'); r.layer(OR(E(6,2.6,1.7,1.7),E(3.6,4.8,1.7,1.7),E(8.4,4.8,1.7,1.7),E(6,6.6,1.7,1.5)),c); r.dot([(5,4),(6,4)],'#ffe58a'); r.finish('#6a3a50',aa=False); return r
def rock():
  r=O(34,22); r.layer(Poly([(2,21),(6,9),(14,3),(24,5),(31,14),(32,21)]),'#b8b2c6','#8f88a4','#dedaea',sh=(1.6,1.6)); r.finish('#3a3448',aa=False); return r
def jangseung(v=0):
  r=O(26,66); a,s,h=('#c08a5e','#96643f','#e0b084'); r.layer(OR(Rc(6,12,20,65),E(13,13,7.4,6)),a,s,h)
  if v==0: r.layer(OR(Rc(3,8,23,10.6),Rc(7,2,19,8)),'#3b3246',None,'#5c5170',line=True)
  else: r.layer(OR(E(13,8,8,4.4),E(4.6,10,2.6,3),E(21.4,10,2.6,3)),'#e0566e','#b53f58',line=True)
  for x in(9.4,16.6): r.layer(E(x,18,3,3),'#fff6e0',line=True); r.dot([(int(x),18),(int(x),17)],INK)
  r.layer(Poly([(13,19),(16,26),(10,26)]),s,line=True); r.layer(Rc(8,29,18,34),'#d0486e',line=True)
  for x in(9,11,13,15): r.dot([(x,29),(x,30),(x+1,29),(x+1,30)],'#fff6e0')
  for y in range(40,60,5): r.dot([(12,y),(13,y),(12,y+1),(14,y+1),(13,y+2)],'#5a3626')
  r.finish(INK,aa=False); return r
def stonetower():
  r=O(36,52); y=51
  for w,h in((16,8),(13,7),(14,7),(10,6),(11,6),(7,5),(5,5),(3,4)):
    r.layer(E(18+((w*7)%3-1),y-h/2,w,h/2+0.7),'#b8b2c6','#8f88a4','#dedaea',line=True); y-=h-0.6
  r.finish('#3a3448',aa=False); return r
def gate(): # 산문
  r=O(150,120); red,rs,rh='#d06a5c','#a34a48','#f09a84'
  for x in(30,120): r.layer(Rc(x-5,44,x+5,114),red,rs,rh,line=True); r.layer(Rc(x-8,112,x+8,119),'#c9c5d6','#9a94b0','#eceaf4',line=True)
  r.layer(Rc(18,46,132,54),'#58a08c','#3d7a70','#8fd0b4',line=True); r.layer(Rc(22,56,128,60),red,rs,line=True)
  for x in range(24,130,12): r.layer(Rc(x,38,x+7,46),'#f2c25a' if (x//12)%2 else '#6fb8d8','#c98f3a' if (x//12)%2 else '#4a8cb4',line=True)
  roof=Poly([(2,34),(14,30),(30,16),(120,16),(136,30),(148,34),(144,39),(6,39)])
  r.layer(roof,'#6a6a88','#4c4a68','#8f90b0',line=True,sh=(0,3)); r.layer(Rc(28,12,122,17),'#7d7d9c','#55536f','#a4a5c4',line=True)
  for x in range(16,140,7): r.layer(Cap(75+(x-75)*0.82,18,x,35,0.6),'#4c4a68')
  r.layer(Rc(58,42,92,58),'#3b3246','#2b2433',line=True); 
  for x in(64,74,84): r.dot([(x,46),(x+1,46),(x+2,46),(x+1,47),(x+1,48),(x,50),(x+2,50),(x+1,52),(x,53),(x+2,53)],'#ffd76a')
  r.finish(INK,aa=False); return r
def hall(): # 법당
  r=O(220,140); red,rs,rh='#c8665c','#9c4a4a','#e8927e'
  r.layer(Rc(14,124,206,139),'#c9c5d6','#9a94b0','#eceaf4',line=True); r.layer(Rc(84,130,136,139),'#dcd8ea','#a9a3bd','#f6f3ff',line=True)
  r.layer(Rc(28,72,192,124),'#f3e2c4','#d9c09a',line=True)
  for i in range(5):
    x=30+i*40; r.layer(Rc(x-4,66,x+4,124),red,rs,rh,line=True)
  for i in range(4):
    x=36+i*40; r.layer(Rc(x+2,80,x+26,122),'#7fb8a0','#5a9484',line=True); r.layer(Rc(x+4,82,x+13,108),'#ffe9b0',line=True); r.layer(Rc(x+15,82,x+24,108),'#ffe9b0',line=True)
    for q in range(0,26,4): r.dot([(x+4+k,82+q) for k in range(9)]+[(x+15+k,82+q) for k in range(9)],'#5a9484')
    for q in(3,6): r.dot([(x+4+q,82+k) for k in range(26)]+[(x+15+q,82+k) for k in range(26)],'#5a9484')
  r.layer(Rc(22,60,198,70),'#58a08c','#3d7a70','#8fd0b4',line=True)
  for x in range(28,196,12): r.layer(Rc(x,54,x+7,62),'#f2c25a' if (x//12)%2 else '#e0708a','#c98f3a' if (x//12)%2 else '#b04a68',line=True)
  roof=Poly([(0,48),(18,44),(46,14),(174,14),(202,44),(219,48),(214,56),(6,56)])
  r.layer(roof,'#6a6a88','#4c4a68','#8f90b0',line=True,sh=(0,4))
  for x in range(16,212,8): r.layer(Cap(110+(x-110)*0.72,16,x,50,0.7),'#4c4a68')
  r.layer(Rc(42,8,178,15),'#7d7d9c','#55536f','#a4a5c4',line=True)
  for x in(44,176): r.layer(E(x,8,4,5),'#7d7d9c','#55536f','#a4a5c4',line=True)
  r.finish(INK,aa=False); return r
def paperlantern(c=('#ff7f8e','#d8546c','#ffc0c4')): # 연등
  r=O(18,26); r.layer(Rc(8.4,0,9.6,5),'#5a4048'); r.layer(E(9,11.5,7,6.4),*c); r.layer(OR(Rc(6,4.4,12,6),Rc(6,17,12,18.6)),'#ffd76a',line=True); r.layer(OR(Rc(7.4,19,8.4,24),Rc(9.6,19,10.6,25)),'#ffd76a')
  r.finish('#7a2f42',aa=False); return r
def sign():
  r=O(28,28); r.layer(Rc(12,14,16,28),'#9c6640','#7a4a30',line=True); r.layer(Poly([(3,3),(20,3),(26,9.5),(20,16),(3,16)]),'#eab884','#c98f5c','#ffdcae',line=True)
  r.layer(OR(Rc(7,8.4,16,10.6),Poly([(15,5.6),(20,9.5),(15,13.4)])),'#7a4a30'); r.finish(INK,aa=False); return r
def moon():
  r=O(52,52); r.layer(E(26,26,22,22),'#fff3cf','#ffe3a6',sh=(3,3)); 
  for x,y,a in((18,20,4),(32,30,5),(28,14,2.6),(20,34,3)): r.layer(E(x,y,a,a*.8),'#ffe3a6')
  return r
# 산 겹 (가로로 이어짐)
def ridge(W,H,base,amp,seed,cols,trees=False,mist=None):
  rnd=random.Random(seed); im=Image.new('RGBA',(W,H),(0,0,0,0)); px=im.load()
  hs=[(rnd.randrange(1,3),rnd.random()*6.28,1.0)]+[(rnd.randrange(3,7),rnd.random()*6.28,0.55),(rnd.randrange(8,13),rnd.random()*6.28,0.22),(rnd.randrange(19,31),rnd.random()*6.28,0.08)]
  c,hi,sh=map(hx,cols)
  Y=[]
  for x in range(W):
    v=sum(a*(1-abs(math.sin(x/W*math.pi*f+p))*1.0) if i<2 else a*math.sin(x/W*2*math.pi*round(f)+p) for i,(f,p,a) in enumerate(hs))
    Y.append(round(H-base-amp*max(0,v)/1.55))
  for x in range(W):
    y0=Y[x]; sl=Y[(x+2)%W]-Y[(x-2)%W]
    for y in range(max(0,y0),H):
      d=y-y0
      if d<1+(2 if sl<0 else 0): q=hi
      elif sl>1 and d<14 and (x+y)%2==0: q=sh
      elif sl>1 and d<8: q=sh
      else: q=c
      px[x,y]=q
  if trees:
    d=ImageDraw.Draw(im)
    for _ in range(W//9):
      x=rnd.randrange(W); y=Y[x]+rnd.randrange(0,8); h=rnd.randrange(7,14)
      for k in range(h):
        w=(k%4)//1+k//4
        for q in range(-w,w+1): 
          yy=y-h+k
          if 0<=yy<H: px[(x+q)%W,yy]=hi if q<0 and k%4==3 else c
  if mist:
    m=hx(mist)
    for y in range(H-26,H):
      t=(y-(H-26))/26
      for x in range(W):
        if px[x,y][3] and [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5][(x%4)+(y%4)*4]/16<t: px[x,y]=m
  return im
def layers():
  L={}
  L['far_d']=ridge(480,120,40,72,5,('#c9b5d8','#e3d2ea','#b6a0cb'),mist='#f3d9dc')
  L['mid_d']=ridge(560,110,34,60,11,('#9aa3c9','#bcc4e2','#848db8'),True,mist='#dcc6dc')
  L['near_d']=ridge(640,84,26,40,23,('#6d8fa6','#8fb4bc','#5a7a94'),True)
  L['far_n']=ridge(480,120,40,72,5,('#5d5a93','#7a78b4','#504d82'),mist='#7a6ba6')
  L['mid_n']=ridge(560,110,34,60,11,('#454478','#615fa0','#3a3968'),True,mist='#5f5690')
  L['near_n']=ridge(640,84,26,40,23,('#33335e','#4a4a80','#2a2a50'),True)
  return L
