# 전우치: 작고 동근 갓, 큰 머리, 반짝이는 눈, 흰 도포와 분홍 허리띠 (고른 4+6+1 그대로, 더 크고 자세하게)
import math
import numpy as np
from fig import *
SKIN = R('#fff1e4', '#ffdcc2', '#f6b799', '#dc8f7c', '#6e3040')
HAIR = R('#75629a', '#413356', '#302543', '#251b36', '#1d142c')
GAT = R('#8a84ba', '#3f395e', '#2d2847', '#221d38', '#17112a')
ROBE = R('#ffffff', '#ebf1ff', '#bfcff4', '#94a9e0', '#3a4280')
HEM = R('#a5bdf8', '#7f9ce6', '#5f79c8', '#4a5fae', '#2e3873')
SASH = R('#ffa6b6', '#f8607f', '#cf3a64', '#a92a55', '#6b1a40')
PANT = R('#ffffff', '#f3ecec', '#cfc3d2', '#a99cb8', '#4a3f63')
SHOE = R('#7d6a92', '#4d3d60', '#392c4a', '#2b2039', '#1d142c')
FARSHADE = dict(PANT, mid='#c9bfd2', hi='#ddd5e2', lo='#a69ab6'); FARSHOE = dict(SHOE, mid='#3a2d4b', hi='#54445f')
E_ = {'d': '#271833', 'W': '#ffffff', 'p': '#8a4a7a', 'b': '#ff9db0', 'm': '#a03a56', 't': '#ff7f98', 'c': '#7cc4ff', 'k': '#3a2a44', 's': '#dc8f7c', 'C': '#d8f1ff'}

def bez(a, b, c, n=12): t = np.linspace(0, 1, n)[:, None]; a, b, c = (np.array(v, float) for v in (a, b, c)); return a * (1 - t) ** 2 + 2 * b * t * (1 - t) + c * t * t
def joint(a, b, l0, l1, bend):  # 두 마디 팔다리의 가운데 마디
  dx, dy = b[0] - a[0], b[1] - a[1]; d = min(math.hypot(dx, dy), (l0 + l1) * .999) or 1e-6; q = (l0 * l0 - l1 * l1 + d * d) / (2 * d); h = math.sqrt(max(0, l0 * l0 - q * q)) * bend; ux, uy = dx / d, dy / d; return a[0] + ux * q - uy * h, a[1] + uy * q + ux * h

def leg(f, hx, hy, foot, near, pant=PANT, shoe=SHOE, r=2.9, bare=None):
  x, y, a = foot; an = (x - 1.0 * math.cos(math.radians(a)), y - 3.0); kn = joint((hx, hy), an, 5.2, 5.2, -1)
  P = pant if near else dict(pant, mid=pant['lo'], hi=pant['mid'], lo=pant['dark']); S = shoe if near else dict(shoe, mid=shoe['lo'], hi=shoe['mid'])
  f.part(limb((hx, hy, r), (kn[0], kn[1], r), (an[0], an[1], r * .62)), bare or P, sh=(1.4, .8), hi=None)
  with f.at(x, y, rot=a): f.part(blob((-2.6, -.2), (-2.5, -2.7), (-.4, -3.1), (1.6, -2.4), (3.4, -1.5), (3.4, -.1)), S if bare is None else bare, sh=(0, 1.0), hi=(.8, .9))

def sleeve(f, sh, hand, R_=ROBE, cuff=HEM, wide=1.0, drop=1.0, bend=1, swing=0, hr=2.05, handfn=None, skin=SKIN, hand_first=False, L=5.6):
  el = joint(sh, hand, L, L, bend); dx, dy = hand[0] - el[0], hand[1] - el[1]; d = math.hypot(dx, dy) or 1; ux, uy = dx / d, dy / d; wr = (hand[0] - ux * 1.6, hand[1] - uy * 1.6)
  def H():
    if handfn: handfn(f, hand, (ux, uy))
    else: f.part(ell(hand[0] + ux * .5, hand[1] + uy * .5, hr, hr * .95), skin, sh=(1, 1), hi=None)
  H()
  low = 3.4 * drop; q = [(sh[0], sh[1], 2.7), (el[0], el[1], 2.9 * wide), (wr[0], wr[1], 2.6 * wide)]
  S = limb(*q) + [blob((el[0] - ux * 1, el[1]), (wr[0], wr[1] - 1), (wr[0] + ux * .6 + swing, wr[1] + low + 1.0), (el[0] + swing * .8 + ux * .4, el[1] + low + .6))]
  m = f.part(S, R_, sh=(1.5, 1.5), dk=None, hi=(1.0, 1.1)); g = f.g
  if cuff: # 소매 끝동
    nx, ny = -uy, ux; c = [poly((wr[0] - ux * 1.0 + nx * 9, wr[1] - uy * 1.0 + ny * 9), (wr[0] + ux * 9 + nx * 9, wr[1] + uy * 9 + ny * 9), (wr[0] + ux * 9 - nx * 9, wr[1] + uy * 9 - ny * 9), (wr[0] - ux * 1.0 - nx * 9, wr[1] - uy * 1.0 - ny * 9))]
    k = f.over(c, cuff['mid'], cuff['out'], clip=m); f.over(m & f.mask(c) & ~f.shift(m, 1.3, 1.3), cuff['lo'], cuff['out'])
  return m

def face(f, hx, hy, eye='open', mouth='smile', look=0, brow=None, blush=True):
  """hx,hy: 머리 가운데가 놓인 화면 칸"""
  x, y = round(hx), round(hy); L, Rr = x - 4 + look, x + 5 + look; ey = y - 1; C = E_
  if eye == 'open': f.stamp(L, ey - 1, ['ddd.', 'dWWd', 'dWdd', 'dddd', 'dppd', '.dd.'], C); f.stamp(Rr, ey - 1, ['ddd', 'WWd', 'Wdd', 'ddd', 'ppd', 'dd.'], C)
  elif eye == 'blink': f.stamp(L, ey + 2, ['d..d', '.dd.'], C); f.stamp(Rr, ey + 2, ['d.d', '.d.'], C)
  elif eye == 'half': f.stamp(L, ey, ['dddd', 'dWdd', 'dppd', '.dd.'], C); f.stamp(Rr, ey, ['ddd', 'Wdd', 'ppd', 'dd.'], C)
  elif eye == 'happy': f.stamp(L - 1, ey, ['.ddd.', 'dd.dd', 'd...d'], C); f.stamp(Rr - 1, ey, ['.ddd.', 'dd.dd', 'd...d'], C)
  elif eye == 'hurt': f.stamp(L, ey - 1, ['dd...', '.ddd.', '...dd', '.ddd.', 'dd...'], C); f.stamp(Rr - 1, ey - 1, ['...dd', '.ddd.', 'dd...', '.ddd.', '...dd'], C)
  elif eye == 'wink': f.stamp(L, ey - 1, ['ddd.', 'dWWd', 'dWdd', 'dddd', 'dppd', '.dd.'], C); f.stamp(Rr - 1, ey, ['.dd.', 'd..d'], C); f.stamp(Rr, ey + 1, ['.'], C)
  elif eye == 'sad': f.stamp(L, ey + 1, ['..dd', 'dd..', '....'], C); f.stamp(Rr, ey + 1, ['dd.', '..d'], C)
  if brow == 'up': f.stamp(L, ey - 4, ['.dd.'], {'d': E_['k']}); f.stamp(Rr, ey - 4, ['dd.'], {'d': E_['k']})
  elif brow == 'down': f.stamp(L, ey - 3, ['kk..', '..kk'], C); f.stamp(Rr, ey - 3, ['..k', 'kk.'], C)
  if blush: f.stamp(L - 2, ey + 5, ['bbb'], C); f.stamp(Rr + 1, ey + 5, ['bb'], C)
  mx, my = x + 1 + look, y + 5
  P = {'smile': ['mmmm', '.tt.'], 'calm': ['m..m', '.mm.'], 'dot': ['mm'], 'open': ['mmmm', 'mttm', '.mm.'], 'grin': ['mmmmm', 'mWWWm', '.mmm.'], 'o': ['.mm.', 'mttm', '.mm.'], 'tongue': ['mmmmm', '.ttt.', '.ttt.', '..t..'], 'sad': ['.mm.', 'm..m'], 'yell': ['mmmmm', 'mtttm', 'mtttm', '.mmm.'], 'cat': ['m.m.m', '.m.m.']}[mouth]
  f.stamp(mx, my, P, C)

def whole(f, x, y):  # 머리는 칸에 딱 맞춰 놓아야 움직일 때 갓이 떨리지 않아요
  X, Y = f.pt(x, y); return x + (round(X) - X) / f.k, y + (round(Y) - Y) / f.k

def gat(f, tilt=0, lift=0, string=0):
  """작고 동근 갓. 넓고 납작한 양태, 좁은 모자집, 붉은 띠"""
  with f.at(0, -lift, rot=tilt, px=0, py=-7):
    f.part(ell(.2, -7.0, 14.6, 2.7), GAT, sh=(2.2, 1.2), hi=(0, .9)); br = f.last[0]
    f.part(blob((-4.9, -7.4), (-4.7, -11.5), (-4.1, -15.0), (-2.0, -16.2), (2.2, -16.2), (4.3, -15.0), (4.9, -11.5), (5.1, -7.4), (0, -6.4)), GAT, sh=(2.0, .3), hi=None); cr = f.last[0]
    f.over(poly((-3.4, -10.2), (-3.4, -14.4), (-2.4, -14.8), (-2.4, -10.2)), GAT['hi'], GAT['out'], clip=cr)
    bd = f.mask(poly((-9, -9.6), (0, -8.9), (9, -9.6), (9, -5), (-9, -5))) & cr
    f.over(bd, SASH['mid'], GAT['out']); f.over(bd & f.mask(poly((2.0, -11), (9, -11), (9, -5), (2.0, -5))), SASH['lo'], GAT['out'])

def head(f, eye='open', mouth='smile', look=0, brow=None, gt=0, gl=0, wind=0, hat=True, blush=True, string=0):
  """머리 가운데가 (0,0)"""
  # 뒷머리와 귀
  f.part(blob((-10.4, -4), (-9.0, -8.5), (0, -9.6), (8.6, -8), (9.6, -3), (6, 3), (-6, 5.2), (-9.4, 3.0)), HAIR, sh=None, hi=None)
  hd = f.part(blob((-8.3, -3), (-6, -8), (1, -9.2), (8, -7), (10.2, -1), (9.2, 4.6), (5, 8.2), (0, 8.9), (-5, 7.8), (-8.2, 3.6)), SKIN, sh=(1.5, 1.7), hi=None); g = f.g
  # 앞머리 그늘, 앞머리
  fr = blob((-10.8, 1.5), (-10.6, -6), (-5, -9.9), (4, -9.8), (10.6, -5.6), (10.6, -1.8), (8.6, -4.0), (6.4, -2.4), (4.4, -4.2), (1.6, -2.6), (-1.0, -4.4), (-3.6, -2.6), (-5.6, -3.8), (-6.4, -1.0), (-7.2, 2.6), (-9.2, 1.6))
  with f.at(.2, 1.1): f.over(fr, SKIN['lo'], SKIN['out'], clip=hd, g=g)
  f.part(fr, HAIR, sh=None, hi=None); m = f.last[0]
  f.over([blob((-8.4, -3.4), (-5.4, -6.0), (-1, -6.4), (-1.4, -5.2), (-5, -4.6), (-7.6, -2.2)), blob((3.2, -6.4), (6.8, -5.6), (8.2, -4.2), (6.4, -4.6))], HAIR['hi'], HAIR['out'], clip=m)
  f.part(ell(-8.4, 2.4, 1.9, 2.5), SKIN, sh=(1.0, .8), hi=None)
  X, Y = f.pt(0, 0); face(f, X, Y, eye, mouth, look, brow, blush)
  if hat:  # 턱 밑으로 늘어진 갓끈 구슬
    for q in range(4):
      X1, Y1 = f.pt(1.0 - (q + 1) * wind * 1.5 + math.sin(string + q) * wind, 9.6 + q * (1 - wind * .55)); f.stamp(math.floor(X1), math.floor(Y1), ['b'], {'b': '#e0385e' if q % 2 == 0 else '#ffb648'})
  if hat: gat(f, gt, gl)

def tail(f, x, y, wind, ph, L=12):  # 허리띠 꼬리 두 가닥
  for i, (l, w) in enumerate(((L, 0), (L * .72, 1))):
    P = []; 
    for t in np.linspace(0, 1, 12): P.append((x - l * t * (.25 + .75 * wind) - .5 * t, y + l * t * (1 - wind) * .85 + (w * 2.6 + math.sin(ph + t * 4.2 + w * 1.1) * 1.9 * wind) * t))
    f.part(rib(P, 2.2, 3.7), SASH if not i else dict(SASH, mid=SASH['lo'], hi=SASH['mid'], lo=SASH['dark']), sh=(.2, 1.1), hi=None)

def body(f, hem=0, flare=0, split=0, kick=0, lean=0, belt=True):
  """허리 (0,0) 기준. 위로 어깨 -8.6, 아래로 도포 끝 +8.6"""
  a, b = -7.0 - flare + hem * .9, 7.0 + flare + hem * .9; y = 7.6
  sk = f.part(blob((-4.8, -1), (4.9, -1), (5.9, 3), (b + .4, y - 1.4 - kick), (b * .55, y + .6 - kick * .6), (0 + hem, y + .9), (a * .6, y + .5), (a - .2, y - 1.2 - max(0, hem) * .0), (-5.9, 3)), ROBE, sh=(2.4, .6), hi=None); g = f.g
  f.over(f.shift(sk, 0, 2.0) ^ sk, HEM['mid'], HEM['out'], clip=sk & ~f.shift(sk, 0, 2.0)); f.over(sk & ~f.shift(sk, 0, 2.0) & ~f.shift(sk, 2.8, 0), HEM['lo'], HEM['out'])
  # 주름
  f.over([rib([(-2.8, 1.6), (-3.6 + hem * .3, 4), (-4.4 + hem * .7, 6.4)], .9, 1.2), rib([(2.0, 1.4), (2.6 + hem * .3, 6.4)], .9, 1.3)], ROBE['lo'], ROBE['out'], clip=sk & f.shift(sk, 0, 2.0))
  t = f.part(blob((-5.6, -8.2), (-2, -9.6), (3, -9.6), (6.0, -8.0), (5.7, -3), (5.1, .8), (-5.1, .8), (-5.6, -3)), ROBE, sh=(2.2, .4), hi=(1.0, .8))
  # 깃(여밈)
  f.over(rib([(-2.6, -9.6), (.6, -6.0), (2.4, -1)], 2.4, 2.0), HEM['mid'], HEM['out'], clip=t); f.over(rib([(4.6, -9.6), (3.2, -7.6), (1.4, -5.6)], 2.2, 1.6), HEM['lo'], HEM['out'], clip=t); f.over(rib([(-1.2, -9.8), (1.6, -6.8)], 1.1, .9), '#ffffff', ROBE['out'], clip=t)
  f.over(poly((-6, -9.8), (7, -9.8), (7, -7.8), (-6, -8.2)), ROBE['lo'], ROBE['out'], clip=t)
  if belt:
    f.part(blob((-5.6, -2.3), (0, -1.7), (5.6, -2.3), (5.7, 1.3), (0, 2.1), (-5.7, 1.3), n=5), SASH, sh=(1.8, 1.0), hi=None)

W, H, OX, OY = 76, 72, 36, 62
def hero(bob=0, lean=0, hip=0, nf=(-3.8, 0, 0), ff=(3.6, 0, 0), nh=(-7.6, -9.4), fh=(8.0, -10.0), hd=(0, 0, 0), eye='open', mouth='smile', look=0, brow=None, hem=0, flare=0, kick=0, wind=.12, tph=0, nb=1, fb=-1, up=False, fup=False, gt=0, gl=0, sq=1, nhand=None, fhand=None, sw=0, drop=1.0, fx=None, wide=1.0, W_=W, H_=H, blush=True, rot=0, air=0, prop=None, hat=True):
  """손 좌표는 발끝 기준. bob<0 이면 몸이 올라가요"""
  f = Fig(W_, H_, OX, OY); y = -13.2 + bob
  with f.at(0, -air, rot=rot, px=0, py=-14):
    if fx: fx(f, 0)
    S = lambda x, yy: (x + hip + math.sin(math.radians(lean)) * -(yy) * 1.0, y + yy)
    with f.at(hip, y): 
      with f.at(0, 0, rot=lean): tail(f, -4.6, .3, wind, tph)
    fs, ns = S(4.6, -7.0), S(-4.7, -7.0)
    farR = dict(ROBE, mid=ROBE['lo'], hi=ROBE['mid'], lo=ROBE['dark'])
    if not fup: sleeve(f, fs, fh, farR, dict(HEM, mid=HEM['lo'], lo=HEM['dark']), bend=fb, swing=sw, handfn=fhand, drop=drop, wide=wide)
    leg(f, hip + 2.0, y + 1.5, ff, False); leg(f, hip - 1.6, y + 1.5, nf, True)
    with f.at(hip, y, rot=lean, sy=sq): body(f, hem, flare, kick=kick)
    if not up: sleeve(f, ns, nh, bend=nb, swing=sw, handfn=nhand, drop=drop, wide=wide)
    if prop: prop(f)
    hx, hy = S(1.0, -17.4)
    with f.at(*whole(f, hx + hd[0], hy + hd[1]), rot=hd[2]): head(f, eye, mouth, look, brow, gt, gl, wind, hat=hat, blush=blush, string=tph)
    if fup: sleeve(f, fs, fh, ROBE, HEM, bend=fb, swing=sw, handfn=fhand, drop=drop, wide=wide)
    if up: sleeve(f, ns, nh, bend=nb, swing=sw, handfn=nhand, drop=drop, wide=wide)
    if fx: fx(f, 1)
  return f.finish()

TAU = 2 * math.pi
def step(p, L=8.4, up=5.6):
  """달리기 발 하나. p 0..1: 앞에서 딛고(0) 뒤로 밀고(.45) 들어서 앞으로"""
  p %= 1
  if p < .42: q = p / .42; return (L * (1 - 2 * q), 0, 0 if q < .7 else 28 * (q - .7) / .3)
  q = (p - .42) / .58; return (-L + 2 * L * (q * q * (3 - 2 * q)), up * math.sin(q * math.pi) ** .8 + .3, 46 * math.cos(q * math.pi * .9) - 8)
def runframe(i, n=8, fn=None, **kw):
  p = i / n; a, b = step(p), step(p + .5); hop = abs(math.sin((p + .06) * TAU)) * 2.6; s = math.sin(p * TAU + .5)
  g = dict(nf=(a[0] - .6, -a[1], a[2]), ff=(b[0] + .6, -b[1], b[2]), bob=1.0 - hop, lean=6, hip=-.6, nh=(-5.0 + 8.4 * -s, -13.8 - 2.0 * abs(s)), fh=(5.0 + 8.0 * s, -14.0 - 2.4 * abs(s)), nb=1, fb=-1, hd=(.2, .5 * math.cos(p * 2 * TAU), 2), hem=-2.0 - .8 * math.sin(p * 2 * TAU), kick=1.6 + math.sin(p * 2 * TAU), flare=.6, wind=1, tph=-p * TAU, sw=-1.4 - .8 * s, drop=.9, gt=-2)
  g.update(kw); return (fn or hero)(**g)

def spark(pts, c=('#ffffff', '#ffe58a', '#ffb648')):  # 손끝 도력
  def fx(f, layer):
    if layer: 
      for x, y, r in pts: f.add(f.mask([poly((x, y - r), (x + r * .28, y - r * .28), (x + r, y), (x + r * .28, y + r * .28), (x, y + r), (x - r * .28, y + r * .28), (x - r, y), (x - r * .28, y - r * .28))]), c[1], '#d9742c', 900); f.add(f.mask(ell(x, y, r * .3, r * .3)), c[0], '#d9742c', 900)
  return fx
def seal_hand(kind):  # 두 손 모아 인 맺기
  def h(f, hand, u):
    x, y = hand; f.part(ell(x, y, 2.3, 2.0), SKIN, sh=(1, 1), hi=None); 
    if kind: f.part(limb((x + .2, y - 1, .85), (x + .5, y - 4.6, .8)), SKIN, sh=(.6, 0), hi=None)
  return h
def talisman(x, y, rot=0):
  def fx(f, layer):
    if not layer: return
    with f.at(x, y, rot=rot):
      m = f.part(poly((-2.6, -9.6), (2.8, -9.6), (2.8, 0), (-2.6, 0)), R('#fff6c0', '#ffe07a', '#efb848', '#d9962a', '#7a4a1a'), sh=(1, 1), hi=(.8, .8)); f.over([ell(.1, -7.2, 1.3, 1.3), rib([(.1, -5.4), (-.9, -4.2), (1.0, -3.2), (.1, -1.6)], 1.0, 1.0)], '#d9364e', '#7a4a1a', clip=m)
  return fx

def frames():
  F = {}
  for i in range(6):
    p = i / 6 * TAU; b = .55 - .55 * math.cos(p)
    k = dict(bob=b, nh=(-7.6 - .35 * b, -9.4 + b * .8), fh=(8.0 + .35 * b, -10.0 + b * .8), hd=(0, .35 * (1 - math.cos(p - .9)) * .8, 0), wind=.14 + .05 * math.sin(p), tph=p, hem=.35 * math.sin(p), sw=.4 * math.sin(p - .6))
    F[f'idle{i}'] = (hero, k)
  F['blink'] = (hero, dict(F['idle0'][1], eye='blink')); F['half'] = (hero, dict(F['idle0'][1], eye='half'))
  for i in range(8): F[f'run{i}'] = (runframe, dict(i=i))
  # 맞음: 뒤로 젖혀짐 → 버둥
  F['hurt0'] = (hero, dict(bob=.6, lean=-20, hip=1.5, nf=(-.6, 0, 0), ff=(6.4, -3.4, -24), nh=(-12.4, -21), fh=(10.6, -23), nb=-1, fb=1, hd=(-.6, .6, -13), eye='hurt', mouth='yell', wind=.75, tph=2, hem=1.6, gt=10, gl=2.2, sw=.6))
  F['hurt1'] = (hero, dict(bob=1.0, lean=-13, hip=1.0, nf=(-2.0, 0, 0), ff=(5.6, -1.2, -14), nh=(-12.0, -15.5), fh=(11.4, -17), nb=-1, fb=1, hd=(-.4, .8, -8), eye='hurt', mouth='o', wind=.5, tph=3.4, hem=1.0, gt=4, gl=.8, sw=1.2))
  # 신남
  for i in range(4):
    j = [0, 5.6, 8.0, 4.0][i]
    F[f'happy{i}'] = (hero, dict(air=j, bob=[2.6, -.4, -.2, .2][i], sq=1, nf=[(-4.2, 0, 0), (-4, -.4, 22), (-5.0, -3.4, 40), (-4.4, -1.4, 12)][i], ff=[(4.2, 0, 0), (3.4, -.6, 24), (4.6, -4.4, 6), (4.2, -1.2, 0)][i], nh=[(-9.6, -13.6), (-11.0, -28), (-11.6, -31), (-12, -25)][i], fh=[(10, -14.2), (11.8, -28), (12.4, -31), (12.6, -25)][i], nb=[1, -1, -1, -1][i], fb=[-1, 1, 1, 1][i], up=i > 0, fup=False, eye='happy', mouth='yell' if i in (1, 2) else 'open', wind=[.1, .1, .45, .9][i], tph=i * 1.5, hem=0, flare=[.8, -.6, .6, 1.8][i], gl=[0, 0, .8, 1.8][i], sw=0))
  # 주저앉음
  for i in range(2): F[f'sad{i}'] = (sit, dict(i=i))
  # 인 맺기: 모으고 → 떨리며 버팀, 그다음 앞으로 뻗음
  for i in range(3):
    t = [0, 1, 2][i]; F[f'seal1{i}'] = (hero, dict(bob=1.6 + (.0, .3, 0)[i], nf=(-5.6, 0, 0), ff=(5.4, 0, 0), nh=(2.6, -14.6), fh=(3.2, -14.0), nb=1, fb=-1, up=True, nhand=seal_hand(1), fhand=seal_hand(0), eye='half', mouth='calm', brow='down', wind=.55 + .2 * (i % 2), tph=t * 2.1, hem=-.6 + .7 * i, flare=1.2 + .5 * (i % 2), sw=-1 + t * .5, hd=(0, .4, 0), drop=1.2, fx=spark([[(3.4, -21, 2.6)], [(3.4, -21, 4.0)], [(3.4, -21, 3.2), (-3.4, -18, 1.8), (9.8, -19, 1.8)]][i])))
    F[f'seal2{i}'] = (hero, dict(bob=1.8, lean=[4, 10, 7][i], hip=[0, 1.6, 1.2][i], nf=(-7.4, 0, 0), ff=(6.6, 0, 0), nh=[(-3, -18), (-12.6, -17.5), (-12.2, -15.6)][i], fh=[(10.4, -14.6), (17.4, -21.4), (16.8, -20.6)][i], nb=[1, -1, -1][i], fb=-1, fup=True, eye='open', mouth='yell', brow='down', wind=1, tph=2 + i * 1.8, hem=-2.4 + i * .5, flare=1.6, kick=1, sw=-2.0 + .6 * i, hd=(1.2, .6, 2), gt=-4, gl=[0, 1.2, .6][i], drop=1.2, fx=spark([[(14.6, -15.6, 2.2)], [(21.6, -23.6, 4.8)], [(21.6, -23.4, 3.4), (17.4, -29.4, 2.0), (25, -18, 1.8)]][i])))
  # 약 올리기: 메롱, 두 손 팔랑, 엉덩이 씰룩
  for i in range(4):
    s = [1, 0, -1, 0][i]; F[f'taunt{i}'] = (hero, dict(bob=1.2 - .8 * (i % 2), lean=7 * s, hip=-1.6 * s, nf=(-3.8, 0, 0) if s >= 0 else (-4.6, -3.2, 14), ff=(4.0, 0, 0) if s <= 0 else (6.0, -3.4, -14), nh=(-13.0 + 2.6 * s, -26 - 2.0 * (i % 2)), fh=(14.6 + 2.6 * s, -26.6 + 2.0 * (i % 2) - 1), nb=-1, fb=1, up=True, eye='wink', mouth='tongue', wind=.4, tph=i * 1.6, hem=1.4 * s, hd=(.8 * s, 0, 7 * s), gt=0, gl=.6 * (i % 2)))
  return F
def sit(i=0):  # 졌을 때: 바닥에 털썩
  f = Fig(W, H, OX, OY); y = -5.6 + .4 * i
  with f.at(0, y): tail(f, -4.6, .3, .15, i)
  farR = dict(ROBE, mid=ROBE['lo'], hi=ROBE['mid'], lo=ROBE['dark']); sleeve(f, (4.6, y - 7), (9.4, -4.0), farR, dict(HEM, mid=HEM['lo'], lo=HEM['dark']), bend=-1)
  with f.at(0, y): body(f, 0, 2.4, kick=2.6)
  for x, near, r in ((6.4, False, -58), (1.4, True, -72)):
    P = PANT if near else dict(PANT, mid=PANT['lo'], hi=PANT['mid'], lo=PANT['dark']); f.part(limb((x - 4, -3.4, 2.9), (x + 3.6, -2.6, 2.2)), P, sh=(.6, 1.2), hi=None)
    with f.at(x + 5.4, -1.2, rot=r): f.part(blob((-2.6, -.2), (-2.5, -2.7), (-.4, -3.1), (1.6, -2.4), (3.4, -1.5), (3.4, -.1)), SHOE, sh=(0, 1.0), hi=(.8, .9))
  with f.at(.8, y - 16.6 + .5 * i, rot=-5): head(f, 'sad', 'sad', gt=-9, gl=1.0, wind=.1)
  sleeve(f, (-4.7, y - 7), (-8.6, -3.0), bend=1)
  a = [0, 2.6][i]; f.part(blob((13.4, -26 + a), (14.8, -23.4 + a), (13.4, -21.8 + a), (12, -23.4 + a)), R('#e4f7ff', '#8fd0ff', '#4f97e0', '#3f82c9', '#2a4a8a'), sh=(.7, .7), hi=None)
  return f.finish()
if __name__ == '__main__':
  from multiprocessing import Pool
  import sys
  out = sys.argv[1]; os.makedirs(out, exist_ok=True); F = frames()
  for k, (fn, a) in F.items(): fn(**a).save(f'{out}/{k}.png')
