# 전우치 액션판 캐릭터 도트. 2026-12-18에 고른 4+6+1 전우치(작고 동근 갓, 큰 머리, 반짝 눈)를 그대로 쓰고 옆으로 달리는 동작을 더했어요.
import math
from hr import R,E,Rc,AND,OR,NOT,Cap,Poly
from cute import B, QB, FA, scare_b, fire_b
INK=B['ink']
class O(R):  # 좌표를 옮겨 그리는 판
  def __init__(s,W,H,ox=0,oy=0): super().__init__(W,H,1); s.ox,s.oy=ox,oy
  def layer(s,t,*a,**k):
    ox,oy=s.ox,s.oy; return super().layer(lambda x,y:t(x-ox,y-oy),*a,**k)
  def dot(s,pts,col): super().dot([(x+s.ox,y+s.oy) for x,y in pts],col)
def put(r,x0,y0,pat,cm):
  for j,row in enumerate(pat):
    for i,ch in enumerate(row):
      if ch!='.': r.dot([(x0+i,y0+j)],cm[ch])

HW,HH,HOX,HOY=44,42,9,8   # 발끝 = (cx+HOX, 31+HOY) = (21,39)
def hero(legs=((-2.3,0),(2.3,0)), by=0, arm='rest', eye='open', mouth='dot', tail=0, hem=0, lean=0, hy_=0, tal=True, sway=0, soot=False):
  P=dict(B,drop='#7cc4ff',dropSh='#3f82c9'); r=O(HW,HH,HOX,HOY); cx=12
  # 허리띠 꼬리 (뒤로 날림)
  t0=(cx-4.6,23.2+by)
  for i,(L,w) in enumerate(((4.2,0),(7.6,1.1))):
    a=math.sin(tail+i*1.3)*1.7
    p1=(cx-4.6-L*(0.45 if hem==0 and arm=='rest' and by==0 else 1), 23.8+by+a+(2.6 if hem==0 and arm=='rest' and by==0 else 0)+i*1.0)
    r.layer(Cap(t0[0],t0[1],p1[0],p1[1],0.85),P['sash'],line=True)
  for (lx,ly) in legs:
    r.layer(Cap(cx+lx*0.55,26.5+by,cx+lx,28.6-ly,1.2),'#f1ece6','#cfc6c8',line=True)
    r.layer(E(cx+lx+0.4,29.7-ly,2.1,1.35),P['shoe'],line=True)
  ty=18.2+by; bb=28.9+by-(1.0 if hem else 0)
  fl=hem
  torso=AND(Poly([(cx-4.6,ty),(cx+4.6,ty),(cx+6.2+max(0,-fl),bb),(cx-6.4-max(0,fl)*1.6,bb-(0.8 if fl>0 else 0))]),E(cx-0.5*fl,(ty+bb)/2+0.2,6.9+0.5*abs(fl),5.9))
  r.layer(torso,P['robe'],P['robeSh'],None,sh=(1,1))
  r.layer(AND(torso,lambda x,y:y>bb-1.3),P['cuff'])
  r.layer(AND(torso,lambda x,y:22.4+by<=y<23.8+by),P['sash'])
  sy=ty+0.4
  def hand(px,py): r.layer(E(px,py,1.2,1.1),P['skin'],line=True)
  def slv(x0,y0,x1,y1,hx,hy,w=1.75):
    r.layer(Cap(cx+x0,sy+y0,cx+x1,sy+y1,w),P['robe'],P['robeSh'],line=True); hand(cx+hx,sy+hy)
  # 뒤쪽 팔
  A={'rest':((-4.4,1.4,-5.9-sway,5.0,-5.9-sway,6.9),(4.4,1.4,5.9+sway,5.0,5.9+sway,6.9)),
     'runA':((-4.2,1.4,-7.6,3.6,-9.2,4.4),(3.6,1.8,6.6,3.6,8.2,2.8)),
     'runB':((-4.2,1.6,-5.4,4.6,-5.0,6.4),(3.6,1.8,4.6,4.6,5.4,6.2)),
     'up':((-4.2,1.4,-7.8,-1.2,-9.0,-2.4),(4.2,1.4,7.4,3.4,9.0,3.8)),
     'fall':((-4.4,2.0,-7.4,-2.2,-8.0,-3.6),(4.4,2.0,7.4,-2.2,8.0,-3.6)),
     'hurt':((-4.4,1.6,-7.8,0.2,-9.4,-0.4),(4.4,1.6,7.8,0.2,9.4,-0.4)),
     'cast':((-4.2,1.4,-7.2,3.6,-8.6,4.6),(4.0,1.6,9.2,1.0,11.0,0.8)),
     'seal1':((-4.0,1.8,-1.0,3.4,0.2,3.0),(4.0,1.8,3.4,3.4,2.0,3.0)),
     'seal2':((-4.0,1.6,-0.6,0.8,0.6,-0.8),(4.0,1.6,3.6,0.8,2.2,-0.8)),
     'taunt':((-4.4,1.6,-7.4,-0.4,-6.4,-2.6),(4.4,1.6,7.4,-0.4,6.4,-2.6)),
     'net':((3.0,2.8,8.0,3.0,9.8,2.8),(4.0,1.4,9.0,-1.6,10.6,-2.6)),
     'happy':((-4.4,2.0,-7.4,-2.2,-8.0,-3.6),(4.4,2.0,7.4,-2.2,8.0,-3.6))}[arm]
  if arm!='net': slv(*A[0])
  # 머리
  hx=cx+lean; hy=12.6+by+hy_; dy=by+hy_
  head=E(hx,hy,7.5,6.9)
  r.layer(head,P['skin'],P['skinSh'],None,sh=(1.3,1.3))
  hair=AND(head,OR(lambda x,y:y<9.8+dy+0.9*abs(math.sin((x-hx)*0.9)),lambda x,y:x-hx<-5.0 and y<hy+2.4,lambda x,y:x-hx>6.6 and y<hy))
  r.layer(hair,P['hair'],None,P['hairHi'],line=True,hl=(0,-1))
  r.layer(OR(AND(E(hx,4.6+dy,2.6,2.8),lambda x,y:y<5.6+dy),Rc(hx-2.6,4.4+dy,hx+2.6,6.8+dy)),P['hat'],None,P['hatHi'],hl=(-1,-1))
  r.layer(Rc(hx-2.6,5.6+dy,hx+2.6,6.8+dy),P['band'])
  r.layer(E(hx,7.2+dy,6.8,1.0),P['brim'],line=True)
  X=round(lean); ey=13+round(dy); f=2  # f: 얼굴을 앞쪽으로 2칸
  lx,rx=8+f+X,14+f+X
  cm={'d':P['eye'],'W':P['white']}
  if eye=='happy':
    for e in (lx,rx): r.dot([(e-1,ey+1),(e,ey),(e+1,ey+1)],P['eye'])
  elif eye=='blink':
    for e in (lx,rx): r.dot([(e,ey+1),(e+1,ey+1)],P['eye'])
  elif eye=='hurt':
    r.dot([(lx-1,ey-1),(lx,ey),(lx+1,ey),(lx-1,ey+1)],P['eye']); r.dot([(rx+1,ey-1),(rx,ey),(rx-1,ey),(rx+1,ey+1)],P['eye'])
  elif eye=='sad':
    r.dot([(lx,ey+1),(lx+1,ey),(rx,ey),(rx+1,ey+1)],P['eye'])
  else:
    put(r,lx,ey-1,["dW","dd","dd"],cm); put(r,rx,ey-1,["dW","dd","dd"],cm)
  r.dot([(lx-2,ey+3),(lx-1,ey+3),(rx+2,ey+3)],P['blush'])
  my=ey+3; mx=lx+3
  if mouth=='tongue': r.dot([(mx-1,my),(mx,my),(mx+1,my),(mx+2,my)],P['mouth']); r.dot([(mx,my+1),(mx+1,my+1),(mx,my+2),(mx+1,my+2)],'#ff7f98')
  elif mouth=='open': r.dot([(mx,my),(mx+1,my),(mx,my+1),(mx+1,my+1)],P['mouth'])
  elif mouth=='sad': r.dot([(mx-1,my+1),(mx,my),(mx+1,my),(mx+2,my+1)],P['mouth'])
  else: r.dot([(mx,my),(mx+1,my)],P['mouth'])
  if arm=='net': slv(*A[0])
  if arm=='cast' and tal:
    r.layer(Rc(cx+11.4,sy-5.4,cx+15.4,sy+1.6),P['paper'],P['paperSh'],line=True,sh=(-1,0))
    q=round(sy-5.4); r.dot([(cx+12,q+2),(cx+13,q+2),(cx+12,q+3),(cx+13,q+3),(cx+13,q+5)],P['seal'])
  slv(*A[1])
  if eye=='sad':
    r.layer(OR(E(hx-7.4,12.6+dy,1.1,1.4),Poly([(hx-8.3,12.2+dy),(hx-6.5,12.2+dy),(hx-7.4,9.6+dy)])),P['drop'],P['dropSh'],line=True)
  r.finish(INK,aa=False); return r

def hero_frames():
  F={}
  F['idle0']=hero(); F['idle1']=hero(sway=0.9,tail=1.2); F['blink']=hero(eye='blink')
  for i in range(6):
    p=i/6*2*math.pi
    legs=[(4.6*math.cos(q),max(0,3.0*math.sin(q))) for q in (p+math.pi,p)]
    by=-round(1.4*abs(math.sin(p)))
    kw=dict(legs=legs,by=by,tail=i/6*2*math.pi,hem=1,lean=1)
    F[f'run{i}']=hero(arm='runA' if i%3!=1 else 'runB',**kw)
    F[f'runc{i}']=hero(arm='cast',mouth='open',tal=False,**kw)
  F['jump']=hero(legs=((-3.2,1.6),(3.0,3.2)),by=0,arm='up',tail=2.2,hem=1,lean=1)
  F['fall0']=hero(legs=((-3.2,0.4),(2.8,1.0)),arm='fall',tail=3.6,hem=1,mouth='open')
  F['fall1']=hero(legs=((-3.2,0.6),(2.8,0.8)),arm='fall',tail=5.0,hem=1,mouth='open')
  F['air']=hero(legs=((-3.2,1.2),(3.0,2.4)),arm='cast',tail=2.8,hem=1,mouth='open',tal=False)
  F['cast0']=hero(arm='cast',mouth='open',tail=1.0,hem=1)
  F['cast1']=hero(legs=((-3.6,0),(2.8,0)),arm='cast',mouth='open',tal=False,tail=2.0,hem=1,lean=1)
  F['net']=hero(legs=((-3.4,0),(2.8,0)),arm='net',mouth='open',tail=2.0,hem=1,lean=0)
  F['hurt']=hero(legs=((-1.0,1.2),(4.2,2.2)),arm='hurt',eye='hurt',mouth='open',tail=0.5,hem=-1,lean=-1)
  F['happy0']=hero(arm='happy',eye='happy',mouth='open'); F['happy1']=hero(arm='happy',eye='happy',mouth='open',by=-2,legs=((-2.3,2),(2.3,2)),tail=2)
  F['sad']=hero(eye='sad',mouth='sad',by=1)
  F['seal1']=hero(arm='seal1',eye='open',tail=1.5,hem=1,legs=((-3.4,0),(3.2,0))); F['seal2']=hero(arm='seal2',mouth='open',tail=3,hem=1,legs=((-3.4,0),(3.2,0)))
  F['taunt0']=hero(arm='taunt',eye='hurt',mouth='tongue',lean=1); F['taunt1']=hero(arm='taunt',eye='hurt',mouth='tongue',lean=-1,by=-1)
  F['duck']=hero(legs=((-3,0),(3,0)),by=2,hy_=0)
  return F

# ---------- 여우 ----------
FX=dict(a='#ffa860',ash='#e27f45',ahi='#ffcd8f',c='#fff3df',csh='#f2d3b2',ear='#8a4440',sock='#6b3a3c',eye='#22161f',blush='#ff9aa8',mouth='#a8455a',nose='#3a2028',white='#ffffff')
WX=dict(FX,a='#fff6f0',ash='#e3cfe0',ahi='#ffffff',c='#ffffff',csh='#e8d8e6',ear='#ff8fa8',sock='#ffb4c4',blush='#ff9ab4')
SX=dict(FX,a='#6a5560',ash='#4b3a46',ahi='#8d7682',c='#b9a6ab',csh='#94808a',sock='#3d2d38',blush='#a86a78')
def fox(ph=0,mode='walk',P=FX,pot=False):
  # 32x28, 발끝 (15,26)
  r=O(34,32,1,4); by=[0,-1,0,-1][ph%4] if mode=='walk' else 0
  if mode=='jump': by=-1
  # 꼬리
  tw=[0,-1.2,0,1.2][ph%4]
  r.layer(OR(E(5.4,14.4+by+tw*0.5,3.6,3.2),Cap(8.6,19.4+by,5.2,14.8+by+tw*0.5,2.6),E(4.2,11.2+by+tw,2.5,2.8)),P['a'],P['ash'],P['ahi'],line=True)
  r.layer(AND(E(4.2,10.6+by+tw,2.8,2.8),lambda x,y:y<11.6+by+tw),P['c'])
  # 다리
  st=[(2.0,0),(0,1),(-2.0,0),(0,1)][ph%4]
  legs=[(10+st[0],0),(12.4-st[0],st[1]),(17+st[0],st[1]),(19.4-st[0],0)] if mode in('walk',) else [(9,1),(11,2),(19,2),(21,1)] if mode=='jump' else [(10,0),(12.6,0),(17,0),(19.6,0)]
  for lx,ly in legs: r.layer(Cap(lx,21+by,lx,24.8-ly,1.15),P['sock'],line=True)
  r.layer(E(14.6,19.6+by,6.6,3.9),P['a'],P['ash'],P['ahi'],line=True)
  r.layer(AND(E(16.6,21.6+by,4.4,2.4),E(14.6,19.6+by,6.6,3.9)),P['c'])
  # 귀, 머리
  h=by
  for ex,s in ((13.6,-1),(23.2,1)):
    r.layer(Poly([(ex-3,9.4+h),(ex+3,9.4+h),(ex+s*1.4,1.8+h)]),P['a'],P['ash'],line=True)
    r.layer(Poly([(ex-1.3,8.6+h),(ex+1.3,8.6+h),(ex+s*1.0,4.8+h)]),P['ear'])
  hd=E(18.4,12.8+h,8.2,6.6)
  r.layer(hd,P['a'],P['ash'],P['ahi'],line=True,sh=(0.9,1.2))
  r.layer(AND(OR(E(20.4,16.8+h,5.6,3.6),E(14.6,16.6+h,2.8,2.2)),hd),P['c'],P['csh'],sh=(0,1.2))
  ey=12+h
  if mode=='dizzy':
    for e in (15,22): r.dot([(e,ey-1),(e+2,ey-1),(e+1,ey),(e,ey+1),(e+2,ey+1)],P['eye'])
    r.dot([(20,ey+4),(21,ey+4),(20,ey+5),(21,ey+5)],P['mouth'])
  else:
    for e in (16,22):
      r.dot([(e,ey-1),(e,ey),(e,ey+1),(e+1,ey),(e+1,ey+1)],P['eye']); r.dot([(e+1,ey-1)],P['white'])
    r.dot([(15,ey-3),(16,ey-3),(23,ey-3),(24,ey-3)] ,P['ash'])
    r.dot([(20,ey+2),(21,ey+2)],P['nose']); r.dot([(19,ey+4),(20,ey+3),(21,ey+3),(22,ey+4)],P['mouth'])
  r.dot([(13,ey+3),(14,ey+3),(25,ey+3)],P['blush'])
  if pot: # 솥뚜껑 방패
    r.layer(E(27.6,17.4+h,2.6,8.2),'#5a5a72','#3c3a50','#8b8ca8',line=True,hl=(-0.9,-0.9))
    r.layer(E(30.2,17.4+h,1.4,1.7),'#8b8ca8','#5a5a72',line=True)
  r.finish(INK,aa=False); return r

# ---------- 구미호 ----------
def boss(mode='idle',soot=0):
  P=WX; r=O(60,52,4,6)
  sq={'crouch':3,'tired':3}.get(mode,0); by=sq
  legs={'idle':[(14,0),(19,0),(30,0),(35,0)],'crouch':[(13,0),(19,0),(31,0),(37,0)],'leap':[(8,4),(12,5),(34,5),(39,3)],'dash':[(7,3),(12,1),(37,1),(42,3)],'cast':[(14,0),(19,0),(30,0),(35,0)],'dizzy':[(12,0),(19,0),(31,0),(38,0)],'tired':[(12,0),(19,0),(31,0),(38,0)]}[mode]
  for lx,ly in legs:
    r.layer(Cap(lx*0.7+7,34+by*0.6,lx,42.4-ly,2.1),P['a'],P['ash'],line=True); r.layer(E(lx+0.6,43-ly,2.8,1.8),P['sock'],line=True)
  bd=E(24.6,33.4+by*0.7,13,7.4-by*0.3); r.layer(bd,P['a'],P['ash'],P['ahi'],line=True,sh=(0.9,1.5))
  # 목 털
  r.layer(OR(E(31,31+by,6.4,5.2),Poly([(26,32+by),(36,32+by),(31.5,39.6+by)])),P['c'],P['csh'],line=True)
  hx,hy=32,20+by+(2 if mode=='dash' else 0)
  for ex,s in ((hx-8.4,-1),(hx+8.2,1)):
    fold=2.5 if mode in('dizzy','tired') else 0
    r.layer(Poly([(ex-5.0,hy-5.0),(ex+5.0,hy-5.0),(ex+s*(4.0+fold),hy-19.5+fold*2.4)]),P['a'],P['ash'],line=True)
    r.layer(Poly([(ex-2.4,hy-6.6),(ex+2.4,hy-6.6),(ex+s*(3.0+fold),hy-15.4+fold*2.0)]),P['ear'])
  hd=OR(E(hx,hy-1.4,13.0,8.8),Poly([(hx-12.6,hy-1),(hx+12.8,hy-1),(hx+5.4,hy+9.2),(hx+2,hy+10.6),(hx-2,hy+9.4)])); r.layer(hd,P['a'],P['ash'],P['ahi'],line=True,sh=(1,1.6))
  # 이마 구슬
  r.layer(E(hx+2.4,hy-6.2,2.0,2.0),'#6fd3ff','#3f97e0','#d8f6ff',line=True)
  ey=round(hy)-1; lx,rx=round(hx)-6,round(hx)+6
  if mode=='dizzy':
    for e in(lx,rx): put(r,e-1,ey-1,["d...d",".d.d.","..d..",".d.d.","d...d"],{'d':P['eye']})
  elif mode=='tired':
    for e in(lx,rx): r.dot([(e-1,ey+2),(e,ey+1),(e+1,ey+1),(e+2,ey+2)],P['eye'])
    r.layer(E(hx-14.4,hy-3,1.3,1.9),'#7cc4ff','#3f82c9',line=True)
  else:
    for e in(lx,rx): put(r,e,ey-1,["ddd","dWd","ddd","dRd"],{'d':P['eye'],'W':P['white'],'R':'#d0486e'})
    r.dot([(lx-1,ey-1),(lx-2,ey-2),(rx+3,ey-1),(rx+4,ey-2)],'#d0486e')
    if mode in('crouch','dash','leap'): r.dot([(lx,ey-3),(lx+1,ey-3),(lx+2,ey-2),(rx+2,ey-3),(rx+1,ey-3),(rx,ey-2)],P['ash'])
  mx=round(hx)+2; my=round(hy)+4
  r.dot([(mx-1,my),(mx,my)],P['nose'])
  if mode in('cast','dizzy','leap'): r.layer(E(mx,my+3,2.2,1.9),P['mouth'],line=True)
  else: r.dot([(mx-3,my+2),(mx-2,my+3),(mx-1,my+2),(mx,my+2),(mx+1,my+3),(mx+2,my+2)],P['mouth'])
  r.dot([(lx-2,ey+5),(lx-1,ey+5),(lx-3,ey+5),(rx+3,ey+5),(rx+4,ey+5),(rx+5,ey+5)],P['blush'])
  r.finish(INK,aa=False); return r
TB=(60,62) # 꼬리 밑동 위치
def tail(i,sw):
  a=math.radians(186-i*16.5+(sw-1)*(4+(i*5)%4)) # 왼쪽 아래 ~ 오른쪽 위
  r=O(104,74); x,y=TB; c=[]; n=12
  for k in range(n+1):
    t=k/n; L=40*t; b=a+(t-0.3)*(4-i)*0.13
    px=x+L*math.cos(b); py=y-L*math.sin(b); rad=1.6+4.8*math.sin(min(1,t*1.15)*math.pi*0.78)**1.2
    if t>0.85: rad*=1-(t-0.85)*3.2
    c.append((px,py,max(1.0,rad)))
  T=OR(*[E(px,py,q,q) for px,py,q in c])
  r.layer(T,WX['a'],WX['ash'],WX['ahi'],sh=(1.0,1.4))
  tip=c[int(n*0.68)]
  r.layer(AND(T,lambda X,Y:(X-x)**2+(Y-y)**2>(tip[0]-x)**2+(tip[1]-y)**2),'#ffb4c8','#f08cab',sh=(1,1.4))
  r.finish(INK,aa=False); return r

# ---------- 불, 그물, 물건 ----------
def bluefire(f=0):
  import cute
  old=dict(cute.FA); cute.FA.update(ink='#24306a',a='#4f8dff',b='#7fd0ff',c='#e6fbff',e='#1c2350',bl='#ff9db0')
  r=cute.fire_b(f); cute.FA.clear(); cute.FA.update(old)
  r.c=[['#24306a' if v=='#7a2a3a' else v for v in row] for row in r.c]; return r
def bigfire(f=0,P=None):
  P=P or dict(ink='#7a2a3a',a='#ff6a45',b='#ffb648',c='#fff3a8',e='#5a2030',bl='#ff9db0',w='#ffffff')
  r=O(38,28); cx,cy=25,14; w=1.4 if f else -1.4
  r.layer(OR(E(cx,cy,9.6,9.4),Poly([(cx-2,cy-9.2),(cx-14,cy-7+w),(cx-8,cy-4),(cx-22,cy-1-w),(cx-9,cy+3),(cx-15,cy+7+w),(cx-2,cy+9.2)])),P['a'])
  r.layer(OR(E(cx+0.8,cy+0.4,7.2,7.0),Poly([(cx-2,cy-6),(cx-11,cy-3+w),(cx-6,cy-1),(cx-13,cy+2-w),(cx-2,cy+6)])),P['b'])
  r.layer(E(cx+2,cy+1.2,4.8,4.6),P['c'])
  for e in(cx-1,cx+5): put(r,e,cy-2,["dW","dd","dd"],{'d':P['e'],'W':P['w']})
  r.dot([(cx+1,cy+3),(cx+4,cy+3),(cx+2,cy+4),(cx+3,cy+4)],P['e']); r.dot([(cx-3,cy+2),(cx+8,cy+2)],P['bl'])
  r.finish(P['ink'],aa=False); return r
G=dict(g='#ffd24a',gh='#fff2a8',gs='#d9962a',ink='#7a4a1a')
def netball(f=0):
  r=O(16,16); r.layer(E(8,8,5.6,5.6),G['g'],G['gs'],G['gh'])
  for i in range(16):
    for j in range(16):
      if (i-8+.5)**2+(j-8+.5)**2<26 and ((i+j+f*2)%4==0 or (i-j+f*2)%4==0): r.dot([(i,j)],G['ink'] if (i+j)%8==0 else G['gs'])
  r.finish(G['ink'],aa=False); return r
def netwrap(w,h):
  r=O(w,h); el=E(w/2,h/2,w/2-1,h/2-1); inn=E(w/2,h/2,w/2-2.2,h/2-2.2)
  for y in range(h):
    for x in range(w):
      if not el(x+.5,y+.5): continue
      edge=not inn(x+.5,y+.5)
      if edge or (x+y)%6==0 or (x-y)%6==0: r.dot([(x,y)],G['gh'] if (x+y)%6==0 and (x-y)%6==0 else G['gs'] if edge and y>h*.6 else G['g'])
  return r
def netfly(f=0): # 펼쳐져 날아가는 그물
  r=O(26,30); rx=8+f*2; ry=11+f*2
  el=E(13,15,rx,ry); inn=E(13,15,rx-1.3,ry-1.3)
  for y in range(30):
    for x in range(26):
      if el(x+.5,y+.5):
        if not inn(x+.5,y+.5): r.dot([(x,y)],G['gs'] if (x+y)%4 else G['ink'])
        elif (x+y)%5==0 or (x-y)%5==0: r.dot([(x,y)],G['gh'] if (x+y)%5==0 and (x-y)%5==0 else G['g'])
  return r
def coin(i):
  w=[5.4,3.8,1.6,3.8][i]; r=O(16,16); r.layer(E(8,8,w,5.6),'#ffcf4a','#d9912a','#fff0a0')
  if i!=2: r.layer(Rc(8-w*.32,6.2,8+w*.32,9.8),'#8a5520')
  r.finish('#7a4a1a',aa=False); return r
def peach():
  r=O(20,20); r.layer(OR(E(7.6,11,5.2,5.6),E(12,11,5.2,5.6),Poly([(6,14),(14,14),(9.8,17.8)])),'#ffb3ab','#f4818c','#ffe0cf')
  r.layer(Cap(10,6.5,9.4,11.5,0.5),'#f4818c'); r.layer(E(13.6,4.4,3.4,1.7),'#8ccf7a','#57a05c',line=True); r.layer(E(6.8,4.8,2.8,1.4),'#8ccf7a','#57a05c',line=True)
  r.finish('#7a2f42',aa=False); return r
def heart(full=True):
  r=O(13,12); a,b,c=('#ff5f7d','#d93a5c','#ffc2cd') if full else ('#6a5870','#554560','#7d6a84')
  pat=['..aa...aa..','.caaa.aaaa.','caaaaaaaaab','caaaaaaaaab','aaaaaaaaabb','.aaaaaaabb.','..aaaaabb..','...aaabb...','....abb....','.....b.....']
  put(r,1,1,pat,{'a':a,'b':b,'c':c}); r.finish(INK,aa=False); return r
def scroll():
  r=O(30,24); r.layer(Rc(6,4,24,19),'#fff3d0','#ecd3a0')
  for x in(4.6,25.4): r.layer(OR(Rc(x-1.6,2.6,x+1.6,20.4)),'#d9485c','#a83248','#ff8a94',line=True); r.layer(OR(E(x,2,1.8,1.2),E(x,21.2,1.8,1.2)),'#ffd24a',line=True)
  for x in(10,14,18): r.dot([(x+dx,y) for y in range(7,17) for dx in(0,1) if (x*3+y*5+dx)%4!=0],'#5a4048')
  r.finish(INK,aa=False); return r
def lantern(on): # 석등
  r=O(30,44); s,ss,sh=('#c9c5d6','#9a94b0','#eceaf4')
  r.layer(Rc(5,38.6,25,42.4),s,ss,sh,line=True); r.layer(Poly([(8,38.6),(22,38.6),(19,34.8),(11,34.8)]),s,ss,sh,line=True)
  r.layer(Rc(12,24,18,35),s,ss,sh,line=True); r.layer(Poly([(8,21),(22,21),(20,25),(10,25)]),s,ss,sh,line=True)
  r.layer(Rc(9,11.6,21,21),s,ss,sh,line=True); r.layer(Rc(11.6,13.4,18.4,20),'#ffd76a' if on else '#54506a','#ff9d4a' if on else '#403c56',line=True)
  if on: r.layer(E(15,17.2,2,2.6),'#fff6cc')
  r.layer(Poly([(3,12),(27,12),(21,6),(9,6)]),s,ss,sh,line=True); r.layer(E(15,4.4,2.2,2.4),s,ss,sh,line=True)
  r.finish(INK,aa=False); return r
def cloud(): # 오색구름 발판 48폭
  r=O(56,24); C=[('#ffd0de',10),('#ffe6b0',19),('#c9f0d4',28),('#bfe2ff',37),('#dccbff',46)]
  for c,x in C: r.layer(E(x,12.6,7.6,6.6 if x!=28 else 7.4),c,None,'#ffffff',hl=(0,-2.4))
  r.layer(Poly([(5,15),(51,15),(44,19.4),(12,19.4)]),'#ffffff','#d8d6f2',sh=(0,1.6)); r.finish('#7a6a9a',aa=False); return r
def crate(): # 쌀가마
  r=O(24,20); r.layer(OR(E(12,11,9.6,7.2)),'#f0d08a','#cfa056','#fff0c0'); 
  for x in(7,12,17): r.layer(AND(Rc(x-0.8,3,x+0.8,19),E(12,11,9.6,7.2)),'#a8743c')
  r.finish(INK,aa=False); return r
