# 마당판 인물: 포졸, 장사, 사또(세 겹), 구경꾼, 인 동물, 선관, 나비
import math
from hr import E,Rc,AND,OR,NOT,Cap,Poly
from cute import B
from chars import O,put,INK
SK,SKS,HR,EYE,BL,MO,WH=B['skin'],B['skinSh'],B['hair'],B['eye'],B['blush'],B['mouth'],B['white']
G0=dict(robe='#5a6ea8',robeSh='#43548a',cuff='#38467a',in_='#f4eee6',inSh='#cfc6d0',sash='#f0c24a',shoe='#4d3a55',hat='#2f2a3a',hatHi='#5a5270',tas='#e0485e',club='#c9764a',clubSh='#96502f')
G1=dict(G0,robe='#8a5a4a',robeSh='#6b4236',cuff='#563328',sash='#e0566e')
def person(pose='idle',ph=0,P=G0,big=0,kind='guard',stage=0):
  """발끝 = (24, 45+big*?) 기준. big: 0 보통, 1 장사"""
  W,H=(48,50) if not big else (66,62); ox,oy=(12,16) if not big else (20,24); r=O(W,H,ox,oy); cx=12
  g=big; bow=pose=='bow'; by=0; lean=0; legs=[(-2.4,0),(2.4,0)]; k=1+0.32*g
  if pose=='run':
    p=ph/4*2*math.pi; legs=[(4.2*math.cos(q),max(0,2.6*math.sin(q))) for q in(p+math.pi,p)]; by=-round(1.2*abs(math.sin(p))); lean=1
  if pose=='wind': lean=-1.2; legs=[(-3.4,0),(3.2,0)]; by=0
  if pose=='hit': lean=2.4; legs=[(-4.2,0),(3.6,0)]; by=1
  if pose=='hurt': lean=-1.6; legs=[(-1.4,1.6),(4.4,2.6)]
  if pose=='idle' and ph==1: by=0.6
  fat=1.35 if kind=='sato' else 1.0; bw=(4.6+1.6*g)*fat
  if bow: return bowed(P,big,kind,stage)
  top=18.2-3*g; bot=28.9
  A={'idle':((-4.6,1.4,-6.2,5),(4.6,1.4,6.2,5)),'run':((-4.2,1.6,-7.4,3.8),(4,1.8,7,3.2)),'wind':((-3.6,1,-7.4,-5.4),(3.6,1,7.2,-6.4)),'hit':((-3,2,6.6,3.2),(4,2,8.6,4.2)),'hurt':((-4.6,1.4,-8,-1.2),(4.6,1.4,8,-1.2)),'shout':((-4.6,1.6,-7.4,4),(4,1.4,9.4,-1.6)),'dizzy':((-4.6,1.4,-6.6,4.6),(4.6,1.4,6.8,4.2)),'cheer':((-4.4,1,-7.6,-4),(4.4,1,7.6,-4))}.get(pose,((-4.6,1.4,-6.2,5),(4.6,1.4,6.2,5)))
  A=[(a*k*(1.12 if kind=='sato' else 1),b,c*k*(1.12 if kind=='sato' else 1),d*k) for a,b,c,d in A]
  sy=top+0.4+by
  # 다리
  for lx,ly in legs:
    lx*=k; r.layer(Cap(cx+lx*0.6,26+by,cx+lx,28.4-ly,1.3*k),P['in_'],P['inSh'],line=True); r.layer(E(cx+lx+0.4,29.7-ly,2.2*k,1.35),P['shoe'] if not(kind=='sato' and stage>=2) else SK,line=True)
  # 몸
  hem=27.4+by if kind=='sato' and stage<2 else 26.6+by
  tor=AND(Poly([(cx-bw,top+by),(cx+bw,top+by),(cx+bw+1.9,hem),(cx-bw-1.9,hem)]),E(cx,(top+hem+by)/2,bw+2.4,(hem-top-by)/2+1.6))
  if kind=='sato':
    c,cs=(('#e2566a','#b83a55') if stage<2 else ('#fdf6ec','#d8ccd6')); r.layer(tor,c,cs,sh=(1.2,1.2))
    if stage<2:
      r.layer(AND(tor,Rc(cx-2.4,20.4+by,cx+3.4,24.4+by)),'#ffd76a','#d9a23a',line=True); r.layer(AND(tor,lambda x,y:24.8+by<=y<26+by),'#5a4a80')
      r.dot([(12,22),(13,22),(12,23)],'#c8384f')
    else:
      for x,y in((8,21),(14,20),(11,24),(16,23)): r.dot([(x,y),(x+1,y),(x,y+1)],'#ff8aa0')
  else:
    r.layer(tor,P['robe'],P['robeSh'],sh=(1,1)); r.layer(AND(tor,lambda x,y:abs(x-cx-0.5)<1.0*k and y<22.6+by),P['in_']); r.layer(AND(tor,lambda x,y:y>hem-1.3),P['cuff']); r.layer(AND(tor,lambda x,y:22.2+by<=y<23.8+by),P['sash'])
  sc,scs=(P['in_'],P['inSh']) if kind!='sato' else (('#e2566a','#b83a55') if stage<2 else ('#fdf6ec','#d8ccd6'))
  def hand(x,y): r.layer(E(x,y,1.35*k,1.25*k),SK,line=True)
  def arm(a):
    r.layer(Cap(cx+a[0],sy+a[1],cx+a[2],sy+a[3],1.75*k),sc,scs,line=True); d=math.hypot(a[2]-a[0],a[3]-a[1]) or 1; hx,hy=cx+a[2]+(a[2]-a[0])/d*1.7*k,sy+a[3]+(a[3]-a[1])/d*1.7*k; hand(hx,hy); return hx,hy
  def club(x,y,a,L=11):
    L*=1+0.5*g; dx,dy=math.cos(a),math.sin(a); r.layer(Poly([(x-dy*0.7*k,y+dx*0.7*k),(x+dy*0.7*k,y-dx*0.7*k),(x+dx*L+dy*1.9*k,y+dy*L-dx*1.9*k),(x+dx*L-dy*1.9*k,y+dy*L+dx*1.9*k)]),P['club'],P['clubSh'],line=True)
  if pose=='wind': club(cx+8.6*k,sy-8.4*k,-2.05 if ph==0 else -1.8,12); 
  arm(A[0])
  if pose=='wind': arm(A[1])
  # 머리
  hx=cx+lean; hy=12.6+by-3.4*g; R1,R2=(7.3,6.8) if not g else (8.8,7.8)
  if kind=='sato': R1,R2=7.9,7.0
  hd=E(hx,hy,R1,R2); r.layer(hd,SK,SKS,sh=(1.3,1.3)); dy=hy-12.6
  r.layer(AND(hd,OR(lambda x,y:y<hy-R2*0.42,lambda x,y:x-hx<-R1*.72 and y<hy+1.6)),HR,line=True)
  if kind=='sato':
    if stage==0: # 사모
      for s in(-1,1): r.layer(E(hx+s*9.2,hy-6.2,3.6,1.5),'#2f2a3a','#1f1a28','#5a5270',line=True)
      r.layer(OR(Rc(hx-6.6,hy-8.2,hx+6.6,hy-3.4),AND(E(hx,hy-8,6.6,2.6),lambda x,y:y<hy-7)),'#2f2a3a',None,'#5a5270',line=True); r.layer(OR(E(hx-1,hy-11,4.4,3.2),Rc(hx-5.2,hy-11,hx+3.4,hy-8)),'#2f2a3a',None,'#5a5270',line=True)
    else: r.layer(OR(E(hx,hy-8,2.3,2.6),Rc(hx-1.4,hy-6.6,hx+1.4,hy-4.6)),HR,None,'#5a4a66',line=True); r.layer(Rc(hx-1.6,hy-6.6,hx+1.6,hy-5.6),'#e0566e')
  else: # 벙거지
    r.layer(OR(AND(E(hx,hy-6,5.2*k,5.4*k),lambda x,y:y<hy-5),Rc(hx-5.2*k,hy-5.6,hx+5.2*k,hy-4)),P['hat'],None,P['hatHi'],line=True,hl=(-1,-1)); r.layer(E(hx,hy-4,9.4*k,1.45),P['hat'],None,P['hatHi'],line=True)
    r.layer(OR(E(hx+1,hy-11.4*k,1.7,1.8),Cap(hx+1,hy-11*k,hx+4.6,hy-8.2*k,1.0)),P['tas'],'#b0304a',line=True)
  X=round(lean); ey=round(hy)+1; f=2; lx,rx=round(8+f+X-g),round(14+f+X+g)
  if pose in('hurt','dizzy'):
    for e in(lx,rx): r.dot([(e-1,ey-1),(e+1,ey-1),(e,ey),(e-1,ey+1),(e+1,ey+1)],EYE)
  elif pose=='wind' or pose=='hit':
    for e in(lx,rx): r.dot([(e,ey),(e+1,ey),(e,ey+1),(e+1,ey+1)],EYE)
    r.dot([(lx-1,ey-2),(lx,ey-2),(lx+1,ey-1),(rx+2,ey-2),(rx+1,ey-2),(rx,ey-1)],HR)
  else:
    for e in(lx,rx): r.dot([(e,ey-1),(e,ey),(e+1,ey),(e,ey+1),(e+1,ey+1)],EYE); r.dot([(e+1,ey-1)],WH)
    if kind=='guard': r.dot([(lx,ey-3),(lx+1,ey-3),(rx,ey-3),(rx+1,ey-3)],HR)
  r.dot([(lx-2,ey+3),(lx-1,ey+3),(rx+2,ey+3)],BL); mx=lx+3+g; my=ey+3
  if kind=='sato': r.dot([(mx-2,my),(mx-1,my-1),(mx,my-1),(mx+1,my-1),(mx+2,my-1),(mx+3,my)],HR); my+=1
  if g: r.dot([(mx-3,my+1),(mx+4,my+1),(mx-2,my+2),(mx+3,my+2),(mx-1,my+3),(mx,my+3),(mx+1,my+3),(mx+2,my+3)],HR)
  if pose in('hurt','dizzy','shout','wind','cheer'): r.dot([(mx,my),(mx+1,my),(mx,my+1),(mx+1,my+1)],MO)
  else: r.dot([(mx,my),(mx+1,my)],MO)
  if kind=='sato' and stage<2: r.dot([(mx,my+2),(mx+1,my+2),(mx,my+3)],HR)
  # 앞쪽 팔
  if pose=='hit': club(cx+10.6*k,sy+4.6*k,0.55 if ph==0 else 0.9,11)
  if pose in('idle','run') and kind!='sato': club(cx+(6.8 if pose=='idle' else 8.6)*k,sy+(6.6 if pose=='idle' else 3.8)*k,-1.1,8)
  hh=(0,0) if pose=='wind' else arm(A[1])
  if kind=='sato' and pose=='shout' and stage<2: # 부채
    r.layer(AND(E(hh[0]+1,hh[1]-1,7,7),Poly([(hh[0],hh[1]),(hh[0]+9,hh[1]-8),(hh[0]+11,hh[1]+1)])),'#fff3d0','#e0c08a',line=True)
  r.finish(INK,aa=False); return r
def bowed(P,big,kind,stage):
  W,H=(48,50) if not big else (66,62); ox,oy=(12,16) if not big else (20,24); r=O(W,H,ox,oy); k=1+0.32*big; cx=12
  c,cs=(P['robe'],P['robeSh']) if kind!='sato' else (('#e2566a','#b83a55') if stage<2 else ('#fdf6ec','#d8ccd6'))
  r.layer(OR(E(cx-4*k,24.6,7.2*k,5.6*k),E(cx-8*k,26,4.4*k,4.4*k)),c,cs,line=True,sh=(1.2,1.6)); r.layer(E(cx-10*k,29.4,2.6*k,1.5),P['shoe'],line=True)
  r.layer(Cap(cx+1*k,26,cx+10*k,28.8,1.7*k),P['in_'] if kind!='sato' else c,P['inSh'] if kind!='sato' else cs,line=True); r.layer(E(cx+12*k,29,1.5*k,1.2*k),SK,line=True)
  hx,hy=cx+5*k,23.6; r.layer(E(hx,hy,6.4*k,5.6*k),SK,SKS,line=True); r.layer(AND(E(hx,hy,6.4*k,5.6*k),lambda x,y:y<hy-0.6+(x-hx)*0.4),HR)
  if kind=='sato':
    if stage==0: r.layer(OR(E(hx+1,hy-5,5.6,3.4)),'#2f2a3a',None,'#5a5270',line=True)
    else: r.layer(E(hx+2,hy-6,2.2,2.2),HR,line=True)
  else: r.layer(AND(E(hx+1,hy-4,5.2*k,4.4*k),lambda x,y:y<hy-2),P['hat'],None,P['hatHi'],line=True); r.layer(E(hx+1,hy-2.4,8*k,1.4),P['hat'],line=True); r.layer(E(hx+2,hy-8*k,1.6,1.6),P['tas'],line=True)
  X=round(hx); r.dot([(X-3,25),(X-2,25),(X+2,26),(X+3,26)],EYE); r.finish(INK,aa=False); return r
def guard(pose,ph=0): return person(pose,ph)
def giant(pose,ph=0): return person(pose,ph,G1,1)
def sato(pose,ph=0,stage=0): return person(pose,ph,dict(G0,shoe='#3a3046'),0,'sato',stage)
def headonly(v,lol=0): # 담 너머 구경꾼
  r=O(22,24,0,2); cx,cy=11,13; hair=['#2f2433','#2f2433','#e8e2ea','#4a2f2b','#2f2433','#2f2433'][v]; cl=['#9fd3ae','#ffb8c6','#f4eee6','#ffd98a','#bcd4ff','#d9b8f0'][v]
  r.layer(E(cx,24,8.4,5.4),cl,line=True); hd=E(cx,cy,7.0,6.4); r.layer(hd,SK,SKS,sh=(1.2,1.2)); r.layer(AND(hd,OR(lambda x,y:y<cy-3,lambda x,y:abs(x-cx)>5.6 and y<cy+1)),hair,line=True)
  if v in(0,2): r.layer(OR(E(cx,cy-7.6,2.1,2.4),Rc(cx-1.4,cy-6.4,cx+1.4,cy-4.6)),hair,line=True); r.layer(AND(hd,lambda x,y:cy-4.2<y<cy-2.8),'#fdf6ec')
  if v==1: r.layer(E(cx-7,cy+3,2.4,2.2),hair,line=True)
  if v==3: r.layer(OR(E(cx+7,cy+4,1.5,3.6)),hair,line=True); r.dot([(18,20),(19,20)],'#e0485e')
  if v==4: r.layer(OR(AND(E(cx,cy-6,4.4,4.6),lambda x,y:y<cy-4),E(cx,cy-4,9.4,1.3)),'#2f2a3a',None,'#5a5270',line=True)
  if v==5: r.layer(E(cx,cy-6,3.6,2.4),hair,line=True)
  if lol: r.dot([(7,13),(8,12),(9,13),(13,13),(14,12),(15,13)],EYE); r.layer(E(cx+0.5,cy+3.4,2.4,1.9),MO,line=True)
  else: r.dot([(8,12),(8,13),(14,12),(14,13)],EYE); r.dot([(10,16),(11,16),(12,16)],MO)
  r.dot([(6,15),(16,15)],BL); 
  if v==2: r.dot([(9,18),(10,18),(11,18),(12,18),(10,19),(11,19)],hair)
  r.finish(INK,aa=False); return r
def seal(k): # 인 동물 얼굴
  r=O(26,26); c=13
  if k=='in': # 寅 호랑이
    for s in(-1,1): r.layer(E(c+s*7.4,6,3.4,3.4),'#ffb04a','#d97f2a',line=True); r.layer(E(c+s*7.4,6.2,1.6,1.6),'#ffe0c0')
    r.layer(E(c,14,10,9),'#ffb04a','#d97f2a','#ffd28a'); r.layer(E(c,18.4,5.4,3.8),'#fff6e4')
    r.dot([(12,5),(13,5),(11,7),(12,7),(13,7),(14,7),(12,8),(13,8),(4,13),(5,13),(4,16),(5,16),(20,13),(21,13),(20,16),(21,16)],'#5a2f20'); r.dot([(8,12),(8,13),(9,13),(9,14),(8,14),(17,12),(17,13),(16,13),(16,14),(17,14)],EYE); r.dot([(12,16),(13,16)],'#c8506a'); r.dot([(10,19),(11,20),(12,19),(13,19),(14,20),(15,19)],EYE)
  elif k=='sa': # 巳 뱀
    r.layer(OR(E(c,20.6,9.4,3.8),E(c-1,16.6,6.6,3.4)),'#7fcf8a','#4f9e68','#b8efb0',line=True); r.layer(E(c,10.4,8.2,7),'#7fcf8a','#4f9e68','#b8efb0',line=True); r.layer(E(c,14,4.4,2.4),'#f4ffe0')
    r.dot([(8,8),(8,9),(8,10),(9,9),(9,10),(17,8),(17,9),(17,10),(16,9),(16,10)],EYE); r.dot([(9,8),(16,8)],WH); r.dot([(12,13),(14,13)],'#3a6a4a'); r.dot([(13,16),(13,17),(12,18),(14,18)],'#e0485e'); r.dot([(7,20),(10,21),(14,21),(18,20)],'#4f9e68'); r.dot([(12,5),(13,4),(14,5),(13,6)],'#ffd76a')
  else: # 午 말
    for s in(-1,1): r.layer(Poly([(c+s*3,6),(c+s*8,6),(c+s*6.4,0.8)]),'#a7b4ea','#7482c4',line=True)
    r.layer(OR(E(c,10,7.6,7),E(c,18,6.2,5.6),Rc(c-6.4,10,c+6.4,18)),'#a7b4ea','#7482c4','#d4dcff'); r.layer(E(c,19.4,6.4,4.6),'#fdf0ea','#e0c8cc',line=True); r.layer(OR(E(c,4.6,3.6,3.4),E(c-1,8,2.2,3)),'#4a4a86','#36366a',line=True)
    r.dot([(7,11),(7,12),(8,12),(8,11),(17,11),(17,12),(18,12),(18,11)],EYE); r.dot([(7,10),(17,10)],WH); r.dot([(10,19),(15,19)],'#a8606e'); r.dot([(11,22),(12,22),(13,22),(14,22)],EYE)
  r.finish(INK,aa=False); return r
def bfly(f): 
  r=O(11,10); w=3.0 if f==0 else 1.3
  for s in(-1,1): r.layer(OR(E(5.5+s*w,3.6,w*.86,2.5),E(5.5+s*w*.8,6.6,w*.66,1.7)),'#ffffff','#d8e0ff')
  r.dot([(5,2),(5,3),(5,4),(5,5),(5,6),(5,7)],'#8a7aa8'); r.finish('#8a86b8',aa=False); return r
def samo():
  r=O(28,18); hx,hy=14,16
  for s in(-1,1): r.layer(E(hx+s*9.2,hy-4.4,3.6,1.5),'#2f2a3a','#1f1a28','#5a5270',line=True)
  r.layer(Rc(hx-6.6,hy-6,hx+6.6,hy-1.4),'#2f2a3a',None,'#5a5270',line=True); r.layer(OR(E(hx-1,hy-9,4.4,3.2),Rc(hx-5.2,hy-9,hx+3.4,hy-6)),'#2f2a3a',None,'#5a5270',line=True); r.finish(INK,aa=False); return r
def robe():
  r=O(30,24); r.layer(OR(Poly([(9,4),(21,4),(24,21),(6,21)]),Poly([(9,4),(2,12),(5,15),(11,9)]),Poly([(21,4),(28,12),(25,15),(19,9)])),'#e2566a','#b83a55','#ff8a98'); r.layer(Rc(12,8,18,13),'#ffd76a',line=True); r.finish(INK,aa=False); return r
def seon(): # 천상 선관으로 둔갑한 전우치
  r=O(56,60,16,20); cx=12; g='#ffd76a'
  r.layer(AND(E(cx,8,17,17),NOT(E(cx,8,14.6,14.6))),'#fff0b0','#ffd76a')
  r.layer(Poly([(cx-5.4,18),(cx+5.4,18),(cx+13,38),(cx-13,38)]),'#fdf6ff','#d4c8f0',line=True,sh=(1.4,1.4)); r.layer(Poly([(cx-2,18),(cx+2,18),(cx+3.6,38),(cx-3.6,38)]),'#7fb8ff','#5a8edc',line=True); r.layer(Rc(cx-7,23.4,cx+7,26),g,'#d99a3a',line=True)
  for s in(-1,1): r.layer(Poly([(cx+s*4,19),(cx+s*8,18.4),(cx+s*15,29),(cx+s*8,31)]),'#fdf6ff','#d4c8f0',line=True); r.layer(E(cx+s*11.6,31.4,1.6,1.5),SK,line=True)
  hd=E(cx,11.6,7.5,6.9); r.layer(hd,SK,SKS,sh=(1.3,1.3)); r.layer(AND(hd,lambda x,y:y<8.6 or(abs(x-cx)>5.8 and y<13)),HR,line=True)
  r.layer(Poly([(cx-6,6.4),(cx-7.4,-2),(cx-3,2),(cx,-5),(cx+3,2),(cx+7.4,-2),(cx+6,6.4)]),g,'#d99a3a','#fff6c0',line=True); r.layer(E(cx,2.6,1.4,1.6),'#e0485e',line=True)
  put(r,8,11,["dW","dd","dd"],{'d':EYE,'W':WH}); put(r,14,11,["dW","dd","dd"],{'d':EYE,'W':WH}); r.dot([(6,15),(7,15),(16,15),(17,15)],BL); r.dot([(11,15),(12,15),(11,16),(12,16)],MO); r.finish(INK,aa=False); return r
