import sys, math; sys.path.insert(0,'/tmp/hr')
from hr import R,E,Rc,AND,OR,NOT,Cap,Poly,mixc,hx
from PIL import Image

def sticker(r, col='#ffffff'):
  """add a 1px white ring (8-neighbour) around the whole sprite"""
  W,H=r.W,r.H; c=r.c; out=[row[:] for row in c]
  for y in range(H):
    for x in range(W):
      if c[y][x]: continue
      for dx in (-1,0,1):
        for dy in (-1,0,1):
          X,Y=x+dx,y+dy
          if 0<=X<W and 0<=Y<H and c[Y][X]: out[y][x]=col; break
        else: continue
        break
  r.c=out; return r

def put(r, x0, y0, pat, cm, flip=False):
  for j,row in enumerate(pat):
    rr=row[::-1] if flip else row
    for i,ch in enumerate(rr):
      if ch!='.': r.dot([(x0+i,y0+j)],cm[ch])

# ---------------- A: Threads-trend style ----------------
A=dict(ink='#5b3a33',skin='#ffe6d6',skinSh='#f7c9b4',hair='#4a2f2b',hairSh='#3a2320',hairHi='#7d5249',
hat='#3b2a2c',hatHi='#6b5357',brim='#4d393b',brimHi='#7a6266',band='#d9667e',
robe='#dceeff',robeSh='#b4cff0',robeHi='#ffffff',cuff='#9fbbe8',collar='#fffaf3',sash='#ff8aa0',sashSh='#e5677f',
shoe='#6b4a45',shoeHi='#93706a',lash='#3a2222',iris='#5a3446',iris2='#a8708e',white='#ffffff',blush='#ffb3c1',
mouth='#a8455a',tongue='#ff8fa6',paper='#ffe58a',paperSh='#f2c35a',seal='#e2485a')
def hero_a(pose='idle',blink=False):
  W,H=46,58; r=R(W,H,1); cx=22; P=A
  r.layer(OR(E(cx-3.6,53.6,3.2,1.9),E(cx+3.6,53.6,3.2,1.9)),P['shoe'],None,P['shoeHi'],line=True)
  torso=OR(Poly([(cx-6.4,32.5),(cx+6.4,32.5),(cx+10.2,51.2),(cx-10.2,51.2)]),E(cx,51,10.2,2.2))
  r.layer(torso,P['robe'],P['robeSh'],P['robeHi'],sh=(1.2,1.2))
  r.layer(AND(torso,lambda x,y:y>50.2),P['cuff'])
  r.layer(AND(torso,lambda x,y:y<39 and abs(abs(x-cx)-(y-32.5)*0.8)<0.8),P['collar'])
  r.layer(AND(torso,lambda x,y:39<=y<41.4),P['sash'],P['sashSh'])
  r.layer(OR(E(cx+2.8,41.6,1.5,1.6),Poly([(cx+2.2,42),(cx+3.8,42),(cx+4.4,46),(cx+2.9,45.4)])),P['sash'],P['sashSh'],line=True)
  head=E(cx,22,12.2,11.2)
  r.layer(head,P['skin'],P['skinSh'],None,sh=(1.6,1.6))
  hair=AND(head,OR(lambda x,y:y<17.2+1.8*abs(math.sin((x-cx)*0.62)),lambda x,y:abs(x-cx)>9.6 and y<29))
  r.layer(hair,P['hair'],P['hairSh'],P['hairHi'],line=True,sh=(0,1),hl=(0,-1))
  # gat (small crown + wide brim)
  r.layer(OR(AND(E(cx,8.2,5.4,5.8),lambda x,y:y<10.6),Rc(cx-5.4,8,cx+5.4,11.6)),P['hat'],None,P['hatHi'],hl=(-1,-1))
  r.layer(Rc(cx-5.4,9.6,cx+5.4,11.6),P['band'])
  r.layer(E(cx,12.4,15.2,1.7),P['brim'],None,P['brimHi'],line=True,hl=(-1,-1))
  # face (hand placed)
  D,I,J,Wh=P['lash'],P['iris'],P['iris2'],P['white']; cm={'d':D,'W':Wh,'I':I,'J':J,'m':P['mouth'],'t':P['tongue']}
  Lx,Rx,ey=14,25,20
  open_=[".ddd.","dWWId","dWIId","dIIId","dJJWd","dJJJd",".ddd."]
  happy=[".....",".....",".ddd.","d...d","....."]
  shut=[".....",".....",".....",".....","d...d",".ddd."]
  pat=happy if pose=='happy' else shut if blink else open_
  put(r,Lx,ey,pat,cm); put(r,Rx,ey,pat,cm)
  if pat is open_:
    r.dot([(Lx-1,ey),(Lx-1,ey+1),(Rx+5,ey),(Rx+5,ey+1)],D)   # lash flicks
  r.layer(OR(E(cx-8.4,28.6,2.4,1.0),E(cx+8.4,28.6,2.4,1.0)),P['blush'])
  mx,my=20,28
  if pose in ('happy','cast'):
    put(r,mx,my,["mmmm",".tt."],cm)
  else:
    put(r,mx,my,["m..m",".mm."],cm)
  # arms
  def sleeve(s):
    return OR(E(cx+s*8.4,39,3.0,4.2),Poly([(cx+s*5.6,34),(cx+s*9.6,35),(cx+s*11,41.6),(cx+s*6.2,42.4)]))
  def hand(px,py): r.layer(E(px,py,1.7,1.6),P['skin'],P['skinSh'],line=True)
  if pose=='happy':
    for s in (-1,1):
      r.layer(Cap(cx+s*7,36.5,cx+s*12.2,30.5,2.7),P['robe'],P['robeSh'],P['robeHi'],line=True)
      hand(cx+s*13,29)
  else:
    L=sleeve(-1); r.layer(L,P['robe'],P['robeSh'],P['robeHi'],line=True); hand(cx-10.2,43.6)
    if pose=='cast':
      tal=Rc(cx+13.2,1.2,cx+20,11.6)
      r.layer(tal,P['paper'],P['paperSh'],line=True,sh=(-1,0))
      r.layer(AND(E(cx+16.6,4.4,1.8,1.8),NOT(E(cx+16.6,4.4,0.8,0.8))),P['seal'])
      r.layer(OR(Cap(cx+16.6,6.6,cx+15.3,8.2,0.5),Cap(cx+15.3,8.2,cx+17.9,9.2,0.5),Cap(cx+17.9,9.2,cx+16.6,10.6,0.5)),P['seal'])
      r.layer(Cap(cx+6.4,35,cx+15.4,15.8,2.6),P['robe'],P['robeSh'],P['robeHi'],line=True)
      hand(cx+16.4,13.6)
    else:
      Rr=sleeve(1); r.layer(Rr,P['robe'],P['robeSh'],P['robeHi'],line=True); hand(cx+10.2,43.6)
  r.finish(P['ink']); return sticker(r)

QA=dict(ink='#5b3a33',pole='#b07d58',poleSh='#87593f',straw='#f6d273',strawSh='#dcab4a',strawHi='#fff2b0',
sack='#f6e2bf',sackSh='#dcbb8c',sackHi='#fff6e2',hat='#d1955a',hatSh='#a86c3a',hatHi='#ecbc80',band='#e2485a',
shirt='#9fd3ae',shirtSh='#74ab88',shirtHi='#cdeed4',patch='#ffb8c6',patchSh='#e894a8',eye='#3a2222',blush='#ffb3c1',white='#ffffff',mouth='#a8455a')
def scare_body(r,k,Q,cx):
  sc=lambda *v:None
  r.layer(Rc(cx-1.1,20,cx+1.1,44),Q['pole'],Q['poleSh'],None,sh=(1,0))
  r.layer(Rc(cx-14,23,cx+14,25.6),Q['pole'],Q['poleSh'],None,sh=(0,1))
  for s in (-1,1):
    ex=cx+s*15.2
    r.layer(Poly([(ex-s*1.5,22),(ex+s*3.2,19.6),(ex+s*1.8,22.6),(ex+s*3.6,24.2),(ex+s*1.8,25.6),(ex+s*3,28.4),(ex-s*1.5,26.6)]),Q['straw'],Q['strawSh'],Q['strawHi'],line=True)
  sh=Poly([(cx-6.5,21.5),(cx+6.5,21.5),(cx+7.8,35),(cx+5,34),(cx+3,36),(cx,34.6),(cx-3,36),(cx-5,34),(cx-7.8,35)])
  r.layer(sh,Q['shirt'],Q['shirtSh'],Q['shirtHi'],line=True)
  sl=OR(Poly([(cx-6,21.8),(cx-13,22.4),(cx-13,26.6),(cx-6,27)]),Poly([(cx+6,21.8),(cx+13,22.4),(cx+13,26.6),(cx+6,27)]))
  r.layer(sl,Q['shirt'],Q['shirtSh'],Q['shirtHi'],line=True)
  r.layer(Rc(cx+1.2,27,cx+4.6,30.4),Q['patch'],Q['patchSh'],line=True)
  head=E(cx,14.6,7.6,7)
  r.layer(head,Q['sack'],Q['sackSh'],Q['sackHi'])
  r.layer(AND(Rc(cx-3,20.2,cx+3,22.6),NOT(head)),Q['straw'],Q['strawSh'])
  r.layer(Poly([(cx-12.6,9.6),(cx+12.6,9.6),(cx+10.4,11.2),(cx-10.4,11.2)]),Q['hat'],Q['hatSh'],Q['hatHi'],line=True)
  r.layer(Poly([(cx,1.4),(cx+7.6,9.8),(cx-7.6,9.8)]),Q['hat'],Q['hatSh'],Q['hatHi'],line=True)
  r.layer(Poly([(cx-6.4,8.2),(cx+6.4,8.2),(cx+7.4,9.8),(cx-7.4,9.8)]),Q['band'])
def scare_a(dizzy=False):
  k=1.3; r=R(round(42*k),round(44*k),k); cx=21; Q=QA
  scare_body(r,k,Q,cx)
  # face: big shiny eyes (sack face centre ~ x27.3, y19)
  cm={'d':Q['eye'],'W':Q['white'],'m':Q['mouth']}
  if dizzy:
    pat=["d...d",".d.d.","..d..",".d.d.","d...d"]; put(r,20,16,pat,cm); put(r,30,16,pat,cm)
    put(r,25,23,[".mm.","m..m",".mm."],cm)
  else:
    pat=[".dd.","dWdd","dddd","ddWd",".dd."]; put(r,20,16,pat,cm); put(r,31,16,pat,cm)
    put(r,25,23,["m..m",".mm."],cm)
  r.dot([(18,22),(19,22),(36,22),(37,22)],Q['blush'])
  r.finish(Q['ink']); return sticker(r)
FA=dict(ink='#8a3a40',a='#ff7452',b='#ffbd55',c='#fff3a8',e='#5a2030',bl='#ff9db0',w='#ffffff')
def fire_body(r,k,F,cx,cy,f):
  wob=0.8 if f else -0.8
  r.layer(OR(E(cx,cy,5.6,5.2),Poly([(cx-4.6,cy-2.4),(cx-2.6+wob,cy-8.6),(cx-0.6,cy-4.8),(cx+1.2+wob,cy-9.6),(cx+2.8,cy-4.4),(cx+4.8+wob,cy-7.4),(cx+5,cy-1.6)])),F['a'])
  r.layer(OR(E(cx,cy+0.6,4.2,3.9),Poly([(cx-3,cy-1.4),(cx-1.2+wob,cy-5.6),(cx+0.6,cy-2.6),(cx+2.6+wob,cy-5.2),(cx+3.6,cy-0.8)])),F['b'])
  r.layer(E(cx,cy+1.4,2.6,2.3),F['c'])
def fire_a(f=0):
  k=1.3; r=R(round(18*k),round(18*k),k); F=FA
  fire_body(r,k,F,9,10.4,f)
  cm={'d':F['e'],'W':F['w']}
  put(r,8,13,["dd","Wd","dd"],cm); put(r,14,13,["dd","Wd","dd"],cm)
  r.dot([(11,16),(12,16)],F['e']); r.dot([(7,16),(16,16)],F['bl'])
  r.finish(F['ink']); return sticker(r)

# ---------------- B: small wizard style (~30px) ----------------
B=dict(ink='#2b1d2a',skin='#ffdcc4',skinSh='#f0b89c',hair='#2f2433',hairHi='#5a4a66',hat='#2b2433',hatHi='#5a5070',
band='#e0566e',brim='#3d3449',robe='#e8f0ff',robeSh='#b6c8ec',cuff='#8aa4dc',sash='#ff6f8a',shoe='#4d3a55',
eye='#22161f',blush='#ffa2b4',mouth='#a8455a',paper='#ffe07a',paperSh='#efbd48',seal='#e2404e',white='#ffffff')
def hero_b(pose='idle',blink=False):
  W,H=28,32; r=R(W,H,1); cx=12; P=B
  r.layer(OR(E(cx-2.3,29.6,2.0,1.3),E(cx+2.3,29.6,2.0,1.3)),P['shoe'],line=True)
  torso=Poly([(cx-3.8,17),(cx+3.8,17),(cx+5.8,28.6),(cx-5.8,28.6)])
  r.layer(torso,P['robe'],P['robeSh'],None,sh=(1,1))
  r.layer(AND(torso,lambda x,y:y>27.4),P['cuff'])
  r.layer(AND(torso,lambda x,y:21.6<=y<23),P['sash'])
  head=E(cx,12,6.6,6.0)
  r.layer(head,P['skin'],P['skinSh'],None,sh=(1.3,1.3))
  hair=AND(head,OR(lambda x,y:y<9.6+0.9*abs(math.sin((x-cx)*0.9)),lambda x,y:abs(x-cx)>4.8 and y<15))
  r.layer(hair,P['hair'],None,P['hairHi'],line=True,hl=(0,-1))
  r.layer(OR(AND(E(cx,3.6,3.2,3.4),lambda x,y:y<5),Rc(cx-3.2,3.4,cx+3.2,6.4)),P['hat'],None,P['hatHi'],hl=(-1,-1))
  r.layer(Rc(cx-3.2,5.2,cx+3.2,6.4),P['band'])
  r.layer(E(cx,6.8,9.0,1.05),P['brim'],line=True)
  # face: dot eyes
  ey=12
  if pose=='happy':
    r.dot([(8,ey+1),(9,ey),(10,ey+1),(13,ey+1),(14,ey),(15,ey+1)],P['eye'])
  elif blink:
    r.dot([(8,ey+1),(9,ey+1),(14,ey+1),(15,ey+1)],P['eye'])
  else:
    r.dot([(9,ey),(9,ey+1),(14,ey),(14,ey+1)],P['eye'])
  r.dot([(7,ey+3),(8,ey+3),(15,ey+3),(16,ey+3)],P['blush'])
  if pose in ('happy','cast'): r.dot([(11,ey+3),(12,ey+3),(11,ey+4),(12,ey+4)],P['mouth'])
  else: r.dot([(11,ey+3),(12,ey+3)],P['mouth'])
  def hand(px,py): r.layer(E(px,py,1.2,1.1),P['skin'],line=True)
  if pose=='happy':
    for s in (-1,1):
      r.layer(Cap(cx+s*4.2,19.5,cx+s*7.4,15.4,1.6),P['robe'],P['robeSh'],line=True); hand(cx+s*8,14.4)
  else:
    r.layer(Poly([(cx-3.6,17.6),(cx-6.2,19),(cx-7,24.6),(cx-4,24.8)]),P['robe'],P['robeSh'],line=True); hand(cx-5.8,25.6)
    if pose=='cast':
      r.layer(Rc(cx+8.6,0.6,cx+13.2,7.6),P['paper'],P['paperSh'],line=True,sh=(-1,0))
      r.dot([(cx+10,2),(cx+11,2),(cx+10,3),(cx+11,3)],P['seal']); r.dot([(cx+10,5),(cx+11,6)],P['seal'])
      r.layer(Cap(cx+4,19,cx+10,9.6,1.5),P['robe'],P['robeSh'],line=True); hand(cx+10.6,8.8)
    else:
      r.layer(Poly([(cx+3.6,17.6),(cx+6.2,19),(cx+7,24.6),(cx+4,24.8)]),P['robe'],P['robeSh'],line=True); hand(cx+5.8,25.6)
  return r.finish(P['ink'],aa=False)
QB=dict(QA,ink='#2b1d2a',eye='#22161f')
def scare_b(dizzy=False):
  k=0.7; r=R(round(42*k),round(44*k),k); cx=21; Q=QB
  scare_body(r,k,Q,cx)
  if dizzy:
    r.dot([(11,8),(13,8),(12,9),(11,10),(13,10),(16,8),(18,8),(17,9),(16,10),(18,10)],Q['eye']); r.dot([(14,12),(15,12)],Q['eye'])
  else:
    r.dot([(12,9),(12,10),(17,9),(17,10)],Q['eye']); r.dot([(14,12),(15,12)],Q['eye'])
  r.dot([(10,11),(19,11)],Q['blush'])
  return r.finish(Q['ink'],aa=False)
def fire_b(f=0):
  k=0.75; r=R(round(18*k),round(18*k),k); F=dict(FA,ink='#7a2a3a')
  fire_body(r,k,F,9,10.4,f)
  r.dot([(5,8),(5,9),(8,8),(8,9)],F['e']); r.dot([(6,10),(7,10)],F['e'])
  return r.finish(F['ink'],aa=False)

if __name__=='__main__':
  bg=(253,241,224,255); out=Image.new('RGBA',(1500,420),bg); X=10
  for im in [hero_a('idle').img(4),hero_a('idle',True).img(4),hero_a('cast').img(4),hero_a('happy').img(4),scare_a().img(3),scare_a(True).img(3),fire_a(0).img(4)]:
    out.alpha_composite(im,(X,410-im.height)); X+=im.width+8
  out2=Image.new('RGBA',(1100,220),bg); X2=10
  for im in [hero_b('idle').img(6),hero_b('idle',True).img(6),hero_b('cast').img(6),hero_b('happy').img(6),scare_b().img(6),scare_b(True).img(6),fire_b(0).img(6)]:
    out2.alpha_composite(im,(X2,210-im.height)); X2+=im.width+8
  out.save('/tmp/cu/a.png'); out2.save('/tmp/cu/b.png'); print(X,X2)
