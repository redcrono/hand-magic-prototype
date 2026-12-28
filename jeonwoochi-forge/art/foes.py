# 포졸, 장사, 사또(세 겹), 구경꾼, 천상 선관, 날아가는 모자와 관복
import math
import numpy as np
from fig import *
from hero import SKIN, HAIR, GAT, ROBE, HEM, SASH, PANT, SHOE, E_, TAU, bez, joint, leg, sleeve, step, whole, spark, rib
SK2 = R('#ffe6cf', '#fbcda6', '#e9a37c', '#cb7a62', '#66303a')
WHT = R('#ffffff', '#f7f1ea', '#d5c9d2', '#a99bb4', '#4a3d5c')
FELT = R('#7d7899', '#3a3650', '#2a263e', '#1f1b30', '#17112a')
WOOD = R('#f0a56c', '#cf7244', '#9c4a30', '#74322a', '#45202a')
GOLD = R('#fff3b0', '#ffd24f', '#e39a2e', '#b8701f', '#6b3d1c')
BLUE = R('#8ba6ea', '#5672c6', '#3f549f', '#2f3f80', '#1f2858')
BROWN = R('#c98f6c', '#98604a', '#744436', '#55302a', '#361c22')
RED = R('#ff8f8f', '#e2465a', '#b22c4c', '#8a2044', '#541433')
UND = R('#ffffff', '#fff6ea', '#e2d3da', '#bda9bf', '#5d4a68')
def dim(r): return dict(r, mid=r['lo'], hi=r['mid'], lo=r['dark'])

G0 = dict(kind='g', k=1.0, skin=SK2, vest=BLUE, sash=GOLD, wrap=BLUE)
G1 = dict(kind='G', k=1.26, skin=SK2, vest=BROWN, sash=SASH, wrap=BROWN)
S = [dict(kind='s', k=1.0, skin=SKIN, st=i) for i in range(3)]

# ───── 얼굴
def fface(f, P, eye, mouth, look=0):
  X, Y = f.pt(0, 0); x, y = round(X), round(Y); kd = P['kind']; g = kd == 'G'; C = dict(E_, r='#e88a78', h='#33243c', g='#d8cfe0'); L, Rr = x - 4 - g + look, x + 5 + g + look; ey = y + g; f.stamp
  if eye == 'x': f.stamp(L - 1, ey - 1, ['dd...', '.ddd.', '...dd', '.ddd.', 'dd...'], C); f.stamp(Rr - 1, ey - 1, ['...dd', '.ddd.', 'dd...', '.ddd.', '...dd'], C)
  elif eye == 'swirl': f.stamp(L - 1, ey - 1, ['.ddd.', 'd...d', 'd.d.d', 'd.dd.', '.d...'], C); f.stamp(Rr - 1, ey - 1, ['.ddd.', 'd...d', 'd.d.d', '.dd.d', '...d.'], C)
  elif eye == 'shut': f.stamp(L, ey + 1, ['d..d', '.dd.'], C); f.stamp(Rr, ey + 1, ['d.d', '.d.'], C)
  elif eye == 'sq': f.stamp(L, ey, ['dddd', '.dW.', '.dd.'], C); f.stamp(Rr, ey, ['dddd', '.dW.', '.dd.'], C)
  elif eye == 'wide': f.stamp(L - 1, ey - 1, ['.ddd.', 'dWWWd', 'dWdWd', 'dWWWd', '.ddd.'], C); f.stamp(Rr - 1, ey - 1, ['.ddd.', 'dWWWd', 'dWdWd', 'dWWWd', '.ddd.'], C)
  elif eye == 'mad': f.stamp(L, ey, ['dd..', 'dddd', '.Wd.', '.dd.'], C); f.stamp(Rr, ey, ['..dd', 'dddd', '.Wd.', '.dd.'], C)
  else: f.stamp(L, ey - 1, ['.dd.', '.Wd.', '.dd.', '.dd.'], C); f.stamp(Rr, ey - 1, ['.dd.', '.Wd.', '.dd.', '.dd.'], C)
  b = {'mad': (['hhh..', '.hhhh', '...hh'], ['..hhh', 'hhhh.', 'hh...']), 'x': (['...hh', 'hhh..'], ['hh...', '..hhh']), 'wide': (['.hhh.', 'h....'], ['.hhh.', '....h']), 'swirl': (['.hhh.'], ['.hhh.'])}.get(eye, (['hhhh', 'hhhh'] if g else ['.hhh', 'hhh.'], ['hhhh', 'hhhh'] if g else ['hhh.', '.hhh']))
  if kd == 's' and eye not in ('x', 'wide', 'swirl'): b = (['hh...', '.hhh.'], ['...hh', '.hhh.'])
  f.stamp(L - 1, ey - 4 - (eye == 'wide'), b[0], C); f.stamp(Rr - 1 + (eye not in ('mad', 'x', 'wide', 'swirl') and kd != 's'), ey - 4 - (eye == 'wide'), b[1], C)
  f.stamp(x + 2 + look, ey + 2, ['rrr', '.r.'] if kd != 's' else ['rr'], C); f.stamp(L - 2, ey + 4, ['bbb'], C); f.stamp(Rr + 2 + g, ey + 4, ['bb'], C)
  mx, my = x + 1 + look, ey + 5
  if kd == 's': f.stamp(mx - 3, my - 1, ['...h.h...', '.hhh.hhh.', 'h.......h'], C); my += 1
  if g: f.stamp(mx - 3, my - 1, ['h.......h', 'h.......h', 'hh.....hh', '.hhhhhhh.', '..hhhhh..'], C)
  M = {'flat': ['mmmm'], 'frown': ['.mmm.', 'm...m'], 'yell': ['mmmmm', 'mtttm', '.mmm.'], 'teeth': ['mmmmm', 'WWWWW', 'mmmmm'], 'o': ['.mm.', 'mttm', '.mm.'], 'wob': ['m.m.m', '.m.m.'], 'grin': ['m...m', '.mmm.']}[mouth]
  f.stamp(mx, my, M, C)
  if kd == 's': f.stamp(mx + 1, my + len(M), ['hhh', '.hh', '.h.'], C)

def fhead(f, P, eye='dot', mouth='flat', look=0, hat=0, ht=0, tph=0, bald=False):
  kd = P['kind']; SKI = P['skin']; st = P.get('st')
  f.part(blob((-10.0, -4), (-8.8, -8.4), (0, -9.4), (8.6, -8), (9.4, -3), (6, 3), (-6, 5.0), (-9.2, 3.0)), HAIR, sh=None, hi=None)
  sh_ = {'g': ((-8.2, -3), (-6, -8), (1, -9), (8, -7), (10, -1), (9.4, 4.8), (5.4, 8.4), (0, 8.8), (-5.4, 8.0), (-8.2, 3.8)), 'G': ((-8.4, -4), (-5, -8), (1, -8.6), (7.4, -7), (9.8, -1), (10.4, 5), (7, 9.4), (0, 10), (-6.4, 9), (-9, 4)), 's': ((-8.6, -3), (-6, -8), (1, -9), (8, -7), (10.2, -1), (10.8, 5), (6.4, 9.0), (0, 9.6), (-6.2, 8.6), (-9.2, 4))}[kd]
  hd = f.part(blob(*sh_), SKI, sh=(1.6, 1.8), hi=None); g = f.g
  fr = blob((-10.4, 1.2), (-10.2, -6), (-5, -9.7), (4, -9.6), (10.4, -5.6), (10.0, -3.4), (4, -5.0), (-3, -5.0), (-6.4, -3.6), (-7.4, 2.6), (-9.2, 1.6))
  if kd == 's' and st: # 망건과 상투
    f.part(fr, HAIR, sh=None, hi=None); m = f.last[0]; f.over(rib([(-10, -3.6), (-3, -5.4), (4, -5.4), (10.4, -3.6)], 2.0, 2.0), FELT['mid'], FELT['out'], clip=hd | m); f.over(blob((-6, -6.6), (-2, -8.2), (3, -8.2), (1, -7), (-4, -5.8)), HAIR['hi'], HAIR['out'], clip=m)
  else:
    with f.at(.2, 1.4): f.over(fr, SKI['lo'], SKI['out'], clip=hd, g=g)
    f.part(fr, HAIR, sh=None, hi=None)
  f.part(ell(-8.2, 2.6, 1.9, 2.4), SKI, sh=(1.0, .8), hi=None)
  fface(f, P, eye, mouth, look)
  with f.at(0, -hat if not st else 0, rot=ht if not st else 0, py=-7):
    if kd != 's': # 벙거지: 둥근 모자, 안쪽이 붉은 챙, 뒤로 넘어가는 상모
      f.part(ell(.3, -5.9, 12.6, 2.9), RED if kd == 'g' else BROWN, sh=(1.5, 1.2), hi=None); f.part(ell(.3, -6.9, 12.8, 2.3), FELT, sh=(2, 1.0), hi=(0, .9))
      f.part(blob((-7.2, -7.2), (-6.8, -11), (-4.4, -14.2), (0, -15.4), (4.6, -14.2), (7.2, -11), (7.6, -7.2), (0, -6.0)), FELT, sh=(2.6, .4), hi=None); cr = f.last[0]
      f.over(blob((-5.2, -10.2), (-4.2, -12.4), (-2.0, -13.6), (-1.6, -12.8), (-3.4, -11.4), (-3.9, -9.8)), FELT['hi'], FELT['out'], clip=cr); bd = f.mask(poly((-10, -9.4), (0, -8.2), (10, -9.4), (10, -4), (-10, -4))) & cr; f.over(bd, P['sash']['mid'], FELT['out']); f.over(bd & ~f.shift(bd, 3.4, 0), P['sash']['lo'], FELT['out'])
      f.part(ell(.4, -15.6, 1.6, 1.4), GOLD, sh=(.7, .7), hi=None); w = math.sin(tph) * 1.6
      f.part(blob((.2, -17.4), (-3, -18.4 - w * .3), (-7.6, -16.4 + w * .5), (-10.6, -11.2 + w), (-9.4, -10.4 + w), (-7.4, -12.8 + w * .6), (-3.6, -14.8), (.2, -15.6)), RED, sh=(.4, 1.4), hi=(.2, .9))
    elif st == 0: # 사모: 두 단 모자와 양옆 날개
      a = math.sin(tph) * 5
      with f.at(8.0, -9.4, rot=-6 + a): f.part(ell(4.6, 0, 4.8, 1.9), FELT, sh=(.8, .9), hi=(0, .8))
      with f.at(-7.6, -9.4, rot=6 - a): f.part(ell(-4.6, 0, 4.8, 1.9), FELT, sh=(.8, .9), hi=(0, .8))
      f.part(blob((-6.6, -9), (-6.4, -13.4), (-4.4, -16.8), (-1, -17.8), (3, -16.8), (4.6, -13.2), (4.6, -9)), FELT, sh=(1.8, .3), hi=None); f.over(blob((-4.6, -12.0), (-3.6, -14.8), (-1.8, -15.8), (-1.8, -14.6), (-3, -12)), FELT['hi'], FELT['out'], clip=f.last[0])
      f.part(blob((-9.2, -4.6), (-8.8, -9.2), (-5, -11.2), (4, -11.2), (8.4, -9.4), (9.6, -4.8), (0, -4.0), n=6), FELT, sh=(2.4, .4), hi=(0, .9))
    else:
      f.part(blob((-2.2, -8.4), (-3.2, -12.0), (-1.8, -15.0), (1.0, -15.4), (3.2, -13.2), (2.6, -9.6), (2.2, -8.4)), HAIR, sh=(1.2, .6), hi=(.9, .9)); f.part(blob((-2.7, -10.4), (0, -9.8), (2.9, -10.4), (2.7, -8.2), (0, -7.8), (-2.6, -8.2), n=5), SASH, sh=(.9, .7), hi=None)
      if st == 2: f.part(rib(bez((1, -15), (3.6, -18), (6.4, -16.6)), 1.2, .7), HAIR, sh=None, hi=None)

def club(f, hand, a, L=17, r=WOOD, wide=1.0):
  x, y = hand
  with f.at(x, y, rot=a):
    f.part(blob((-3.4, -1.0), (0, -1.05), (L * .5, -1.9 * wide), (L - 1.6, -2.6 * wide), (L + .4, -1.3 * wide), (L + .4, 1.3 * wide), (L - 1.6, 2.6 * wide), (L * .5, 1.9 * wide), (0, 1.05), (-3.4, 1.0), n=5), r, sh=(.6, 1.4), hi=(.4, .9)); m = f.last[0]
    for t in (.62, .74): f.over(poly((L * t, -4), (L * t + 1.1, -4), (L * t + 1.1, 4), (L * t, 4)), r['lo'], r['out'], clip=m)
def grip(a, L=17, wide=1.0, skin=SK2):
  def h(f, hand, u): club(f, hand, a, L, wide=wide); f.part(ell(hand[0], hand[1], 2.2, 2.1), skin, sh=(1, 1), hi=None)
  return h
def swoosh(cx, cy, r0, r1, a0, a1, c=('#ffffff', '#fff2b8', '#ffd676')):  # 휘두른 자국
  def g(f):
    n = 18; A = np.radians(np.linspace(a0, a1, n)); T = np.linspace(0, 1, n)
    for i, (q, w) in enumerate(((1, 2), (.72, 1), (.4, 0))):
      ro = r1 - (1 - q) * (r1 - r0) * .25; ri = r1 - (r1 - r0) * T ** 1.1 * q - .3; o = np.stack([cx + ro * np.cos(A), cy + ro * np.sin(A)], 1); n_ = np.stack([cx + ri * np.cos(A), cy + ri * np.sin(A)], 1); f.add(f.mask(np.concatenate([o, n_[::-1]])), c[w], '#e08a3a', 950)
  return g

# ───── 몸
def fbody(f, P, hem=0, flare=0, kick=0, breathe=0):
  kd = P['kind']
  if kd == 's':
    st = P['st']; C = RED if st < 2 else UND; b = breathe * .4
    if st < 2:
      sk = f.part(blob((-7, -2), (7, -2), (9.6, 3), (9.6 + flare + hem, 7.8 - kick), (4 + hem, 9.4 - kick * .5), (-3 + hem, 9.4), (-9.2 - flare + hem, 8.0), (-9.4, 3)), C, sh=(2.8, 1.0), hi=None); f.over(sk & ~f.shift(sk, 0, 1.6), C['dark'], C['out']); f.over([rib([(-4, 3), (-5 + hem * .6, 7)], 1, 1.3), rib([(4.6, 3), (5.6 + hem * .6, 7)], 1, 1.3)], C['lo'], C['out'], clip=sk)
      t = f.part(blob((-6.4, -8.6), (0, -9.8), (6.6, -8.6), (9.6 + b, -3), (9.8 + b, 1.6), (6, 4.6), (-6, 4.6), (-9.6 - b, 1.6), (-9.2 - b, -3)), C, sh=(2.6, 1.6), hi=(1.2, 1.0))
      f.over(rib([(-4, -9.8), (.8, -7.2), (5.6, -9.8)], 2.0, 2.0), '#ffffff', C['out'], clip=t)
      f.part(poly((-3.4, -5.6), (5.0, -5.6), (5.0, 1.0), (-3.4, 1.0)), GOLD, sh=(1.1, 1.1), hi=(.9, .9)); X, Y = f.pt(.8, -2.3); f.stamp(round(X) - 2, round(Y) - 1, ['W..W', 'WWWr', '.WW.'], {'W': '#ffffff', 'r': '#e2465a'})
      bl = f.part(rib(bez((-10.4, 1.0), (0, 5.0), (10.6, 1.0)), 2.7, 2.7), FELT, sh=None, hi=None)
      for x in (-6.6, -1.4, 3.8, 8.0): f.over(poly((x, 0), (x + 1.9, 0), (x + 1.9, 6), (x, 6)), GOLD['mid'], FELT['out'], clip=bl)
    else:
      t = f.part(blob((-6.0, -8.6), (0, -9.6), (6.2, -8.6), (9.0 + b, -3), (9.6 + b, 2.6), (7.4, 6.4), (0, 7.4), (-7.4, 6.4), (-9.4 - b, 2.6), (-8.8 - b, -3)), UND, sh=(2.6, 1.8), hi=(1.1, 1.0)); f.over(rib([(-3, -9.6), (1, -5), (1.6, 1)], 1.8, 1.4), UND['lo'], UND['out'], clip=t)
      f.part(blob((-9.4, 2.4), (0, 4.4), (9.6, 2.4), (9.0, 6.6), (4, 9.4), (.4, 7.6), (-4, 9.4), (-8.8, 6.6)), R('#ffd3dc', '#ffb0c2', '#ee7f9c', '#d95f86', '#7a2f52'), sh=(2.0, 1.4), hi=None); m = f.last[0]
      for x, y in ((-6, 5.4), (4.4, 5.6), (-1, 6.0)): X, Y = f.pt(x, y); f.stamp(round(X), round(Y) - 1, ['W.W', 'WWW', '.W.'], {'W': '#ffffff'})
      for x, y in ((-5.4, -2.2), (5.2, -4.6)): X, Y = f.pt(x, y); f.stamp(round(X), round(Y), ['rrr', 'rrr', 'rrr'], {'r': '#ffb7a8'})
    return
  V = P['vest']; w = 1.0 if kd == 'g' else 1.22
  sk = f.part(blob((-5 * w, -1), (5 * w, -1), (6.2 * w, 3), (7.6 * w + flare + hem, 6.4 - kick), (3 * w + hem, 7.4 - kick * .5), (-2 * w + hem, 7.4), (-7.4 * w - flare + hem, 6.6), (-6.2 * w, 3)), V, sh=(2.4, .8), hi=None); f.over(sk & ~f.shift(sk, 0, 1.7), V['dark'], V['out']); f.over(rib([(1.4, 1), (1.8 + hem * .5, 7.6)], .9, 2.0), WHT['lo'], V['out'], clip=sk); f.over(rib([(-3, 2), (-3.6 + hem * .6, 6)], .9, 1.1), V['lo'], V['out'], clip=sk)
  t = f.part(blob((-6.2 * w, -8.2), (-2, -9.6), (3, -9.6), (6.4 * w, -8.0), (6.4 * w, -3), (5.6 * w, 1), (-5.6 * w, 1), (-6.2 * w, -3)) if kd == 'g' else blob((-7.6, -8.2), (-2, -9.8), (3, -9.8), (7.8, -8.0), (8.8, -3), (8.2, 2.2), (0, 3.6), (-8.0, 2.2), (-8.6, -3)), V, sh=(2.2, .8), hi=(1.0, .8))
  f.over(blob((-2.6, -10), (5.0, -10), (3.4, -5.6), (2.4, .8), (.4, .8), (-.4, -5.4), n=5), WHT['mid'], V['out'], clip=t); f.over(rib([(-1.8, -9.8), (1.6, -5.4), (1.6, 1)], .9, .9), WHT['dark'], V['out'], clip=t); f.over(poly((-9, -10), (9, -10), (9, -7.8), (-9, -8.1)), V['lo'], V['out'], clip=t)
  if kd == 'G': f.over([blob((3.6, -4.4), (6, -4.4), (6, -2), (3.6, -2), n=2)], '#e0b070', V['out'], clip=t)
  sa = P['sash']; f.part(blob((-6.0 * w, -1.6), (0, -.9), (6.0 * w, -1.6), (6.0 * w, 1.5), (0, 2.4), (-6.0 * w, 1.5), n=5), sa, sh=(1.8, 1.0), hi=None); f.part(rib([(-3.4 * w, 1), (-4.0 * w + hem * .7, 6.0)], 2.0, 2.9), sa, sh=(.8, .6), hi=None)

SZ = {'g': (100, 82, 44, 68), 'G': (126, 104, 54, 88), 's': (92, 78, 44, 66)}
def person(P, bob=0, lean=0, hip=0, nf=(-4.0, 0, 0), ff=(3.8, 0, 0), nh=(-8.4, -10), fh=(8.8, -11.5), nhand=None, fhand=None, nb=1, fb=-1, hd=(0, 0, 0), eye='dot', mouth='flat', look=0, hem=0, flare=0, kick=0, up=False, fup=False, hat=0, ht=0, tph=0, sw=0, br=0, back=None, front=None, air=0):
  kd = P['kind']; f = Fig(*SZ[kd], P['k']); st = P.get('st', 0); y = -13.0 + bob; w = {'g': 1, 'G': 1.24, 's': 1.12}[kd]
  with f.at(0, -air):
    if back: back(f)
    Sp = lambda x, yy: (x + hip + math.sin(math.radians(lean)) * -yy, y + yy)
    fs, ns = Sp(4.9 * w, -7.0), Sp(-5.0 * w, -7.0); sk = P['skin']
    if kd == 's': RB, CF, wd, dr = (RED, dict(RED, mid=RED['dark'], lo=RED['dark']), 1.05, 1.0) if st < 2 else (UND, None, .8, .1)
    else: RB, CF, wd, dr = WHT, dict(P['wrap']), .82, .12
    farA = lambda: sleeve(f, fs, fh, dim(RB) if not fup else RB, CF and (dim(CF) if not fup else CF), wide=wd, drop=dr, bend=fb, swing=sw, handfn=fhand, skin=sk)
    nearA = lambda: sleeve(f, ns, nh, RB, CF, wide=wd, drop=dr, bend=nb, swing=sw, handfn=nhand, skin=sk)
    if not fup: farA()
    pa, sh, br_ = (PANT, SHOE, None) if kd != 's' else (PANT, dict(SHOE, mid='#3a3350', hi='#6a6290'), None) if st < 2 else (SKIN, SKIN, SKIN)
    leg(f, hip + 2.0 * w, y + 2, ff, False, pa, sh, 2.9 if st < 2 else 1.9, br_ and dim(SKIN)); leg(f, hip - 1.8 * w, y + 2, nf, True, pa, sh, 2.9 if st < 2 else 1.9, br_)
    with f.at(hip, y, rot=lean): fbody(f, P, hem, flare, kick, br)
    if not up: nearA()
    hx, hy = Sp(1.0, -17.2 if kd != 'G' else -16.4)
    with f.at(*whole(f, hx + hd[0], hy + hd[1]), rot=hd[2]): fhead(f, P, eye, mouth, look, hat, ht, tph)
    if fup: farA()
    if up: nearA()
    if front: front(f)
  return f.finish()

def fan(a):  # 사또의 부채
  def h(f, hand, u):
    x, y = hand
    with f.at(x, y, rot=a):
      A = np.radians(np.linspace(-48, 48, 14)); m = f.part(np.concatenate([np.stack([12 * np.cos(A), 12 * np.sin(A)], 1), [[0, 0]]]), R('#ffffff', '#fff3d2', '#ecca96', '#c9985f', '#6b4030'), sh=(1.0, 1.0), hi=None)
      for q in (-30, -10, 10, 30): f.over(rib([(1, 0), (12 * math.cos(math.radians(q)), 12 * math.sin(math.radians(q)))], .7, .9), '#e0b87e', '#6b4030', clip=m)
    f.part(ell(x, y, 2.1, 2.0), SKIN, sh=(1, 1), hi=None)
  return h

def frames(P):
  F = {}; kd = P['kind']; s = kd == 's'; big = kd == 'G'; CL = 17 if not big else 19; wd = 1.0 if not big else 1.12; st = P.get('st', 0)
  g = lambda a: None if s else grip(a, CL, wd)
  for i in range(4):
    p = i / 4 * TAU; b = .5 - .5 * math.cos(p); k = dict(bob=b * .9, br=b, hd=(0, .3 * (1 - math.cos(p - 1)), 0), tph=p, hem=.3 * math.sin(p), sw=.3 * math.sin(p - .6))
    k.update(dict(nh=(-10.8, -9.6 + b * .6), fh=(6.6, -13.4 + b * .5), fup=True, fhand=fan(-58) if st < 2 else None, eye='sq', mouth='flat') if s else dict(nh=(-8.8, -10 + b * .6), fh=(9.6, -13.4 + b * .6), fup=True, fhand=g(-64 + 2 * b)))
    if s and st == 2: k.update(nh=(-3.4, -8.6), fh=(4.4, -8.0), up=True, eye='wide', mouth='wob', bob=1 + .5 * (i % 2))
    F[f'idle{i}'] = k
  for i in range(8):
    p = i / 8; a, c = step(p, 7.6 if not s else 6.4), step(p + .5, 7.6 if not s else 6.4); hop = abs(math.sin((p + .06) * TAU)) * 2.4; q = math.sin(p * TAU + .5)
    k = dict(nf=(a[0] - .6, -a[1], a[2]), ff=(c[0] + .6, -c[1], c[2]), bob=.9 - hop, lean=7, hip=-.6, hd=(.2, .5 * math.cos(p * 2 * TAU), 2), hem=-1.6 - .6 * math.sin(p * 2 * TAU), kick=1.0, flare=.4, tph=-p * TAU * 2, sw=-1, eye='mad', mouth='teeth', nh=(-5.4 - 7.6 * q, -13.8 - 1.8 * abs(q)), hat=max(0, hop - 1.4) * .6)
    k.update(dict(fh=(5.6 + 7.4 * q, -14 - 2 * abs(q)), eye='wide' if st else 'sq', mouth='yell' if st else 'o', lean=9) if s else dict(fh=(11.4 + 1.0 * q, -14.2 - hop * .4), fup=True, fhand=g(-50 + 9 * q)))
    F[f'run{i}'] = k
  if not s:
    # 몽둥이: 번쩍 → 버팀(떨림) → 뒤로 젖힘 → 휘두름 → 땅을 침 → 거둠
    F['wind0'] = dict(bob=1.8, lean=4, nf=(-5.4, 0, 0), ff=(4.6, 0, 0), nh=(-9.6, -13), fh=(12, -21), fhand=g(-52), fup=True, eye='mad', mouth='frown')
    for i in (1, 2): F[f'wind{i}'] = dict(bob=-.4 + .4 * (i - 1), lean=-7, hip=-.6, nf=(-5.4, 0, 0), ff=(5.2, -1.4 if i == 1 else 0, -10), nh=(-13.0, -18 + (i - 1)), nb=-1, fh=(12.4, -29.4 + .6 * (i - 1)), fb=1, fhand=g(-86 + 5 * (i - 1)), fup=True, eye='mad', mouth='teeth', hd=(-.4, 0, -4), tph=i * 2.4)
    F['wind3'] = dict(bob=1.0, lean=-15, hip=-1.6, nf=(-6.0, 0, 0), ff=(6.6, -3.6, -22), nh=(-14.4, -15.6), nb=-1, fh=(6.0, -31), fb=1, fhand=g(-118), fup=True, eye='mad', mouth='yell', hd=(-.4, .4, -9), tph=4.4, hem=1.2)
    F['hit0'] = dict(bob=1.6, lean=20, hip=2.4, nf=(-9.0, 0, 16), ff=(8.4, 0, 0), nh=(-9.4, -19), nb=-1, fh=(17.4, -15), fb=-1, fhand=g(8), fup=True, eye='mad', mouth='yell', hd=(.4, 1.0, 9), hem=-3.0, kick=.6, tph=0, front=swoosh(6.6, -19.5, 21, 32, -100, 18))
    F['hit1'] = dict(bob=3.2, lean=24, hip=2.6, nf=(-9.4, 0, 18), ff=(8.8, 0, 0), nh=(-10.4, -17), nb=-1, fh=(17.2, -8.6), fb=-1, fhand=g(20), fup=True, eye='shut', mouth='teeth', hd=(.4, 2.0, 12), hem=-1.6, kick=.6, tph=3, hat=1.6, ht=4)
    F['hit2'] = dict(bob=2.0, lean=13, hip=1.6, nf=(-7.6, 0, 6), ff=(7.4, 0, 0), nh=(-8.6, -12), nb=1, fh=(15.4, -9.4), fb=-1, fhand=g(26), fup=True, eye='dot', mouth='frown', hd=(.2, .8, 5), hem=-.6, tph=5)
  F['hurt0'] = dict(bob=.6, lean=-20, hip=1.5, nf=(-.6, 0, 0), ff=(6.8, -3.8, -26), nh=(-13.4, -21), fh=(11.6, -23), nb=-1, fb=1, hd=(-.6, .6, -14), eye='x', mouth='yell', hem=1.6, hat=4.2, ht=14, tph=2)
  F['hurt1'] = dict(bob=1.2, lean=-13, hip=1.0, nf=(-2.4, -1.6, 10), ff=(6.0, -1.0, -14), nh=(-13.0, -16), fh=(12.4, -18), nb=-1, fb=1, hd=(-.4, .8, -8), eye='x', mouth='o', hem=1.0, hat=1.6, ht=5, tph=4)
  for i in range(4):
    q = math.sin(i / 4 * TAU); F[f'dizzy{i}'] = dict(bob=1.4 + .4 * (i % 2), lean=8 * q, hip=-1.4 * q, nf=(-4.6, 0, 0), ff=(4.6, 0, 0), nh=(-9.4 + 2.6 * q, -10.6), fh=(9.6 + 2.6 * q, -11.0), hd=(1.0 * q, .4, 8 * q), eye='swirl', mouth='wob', hem=-1.0 * q, tph=i * 1.6, ht=-5 * q, hat=.6)
  if s:
    for i in range(3): F[f'shout{i}'] = dict(bob=[1.8, -.6, .2][i], lean=[-8, 9, 7][i], nf=(-5.2, 0, 0), ff=[(4.6, 0, 0), (6.0, 0, 0), (6.0, 0, 0)][i], nh=(-11.0, -13), nb=[1, -1, -1][i], fh=[(9, -22), (18.6, -20.8), (18.0, -19.6)][i], fb=[1, -1, -1][i], fup=True, fhand=fan([-90, -22, -12][i]) if st < 2 else None, eye='mad', mouth=['frown', 'yell', 'yell'][i], hd=(.4 * i, .2, [-7, 5, 4][i]), hem=[1, -1.4, -1][i], tph=i * 2, hat=[0, 1.6, .4][i])
  return {n: (person, dict(P=P, **k)) for n, k in F.items()} | {f'bow{i}': (bow, dict(P=P, i=i)) for i in range(2)}

def bow(P, i=0):  # 엎드려 이마를 땅에
  kd = P['kind']; f = Fig(*SZ[kd], P['k']); st = P.get('st', 0); s = kd == 's'; d = [0, 1.0][i]; C = P['vest'] if not s else RED if st < 2 else UND; A = WHT if not s else C; sk = P['skin']
  with f.at(-12.6, -1.4, rot=30): f.part(blob((-2.9, -.2), (-2.7, -2.7), (-.4, -3.1), (2.0, -2.4), (4.0, -1.5), (4.0, -.1)), SHOE if st < 2 else SKIN, sh=(0, 1.0), hi=(.8, .9))
  f.part(limb((-7, -4, 3.6), (-11, -2.6, 2.6), (-3, -2.6, 2.6)), PANT if st < 2 else SKIN, sh=(.6, 1.4), hi=None)
  f.part(limb((4, -6 + d, 2.4), (12.6, -2.6, 2.0)), dim(A), sh=(.6, 1.2), hi=None); f.part(ell(15.4, -1.9, 2.2, 1.7), sk, sh=(.8, .8), hi=None)
  b = f.part(blob((-12, -5), (-10, -11.4 + d), (-3, -14.2 + d), (4, -12.6 + d), (7.4, -7.4 + d), (4, -3.0), (-6, -2.6)), C, sh=(1.6, 2.4), hi=(1.0, 1.2))
  if s and st == 2: 
    X, Y = f.pt(-8.6, -7.4 + d); f.stamp(round(X), round(Y), ['r.r', 'rrr', '.r.'], {'r': '#ff8aa8'})
  else: f.part(rib(bez((-4.4, -14.4 + d), (-2.0, -8), (-4.4, -2.8)), 2.6, 2.6), P['sash'] if not s else FELT, sh=(1.0, .4), hi=None)
  with f.at(*whole(f, 9.6, -9.2 + d), rot=34): fhead(f, P, 'shut', 'wob', hat=[0, 1.4][i], tph=i * 2)
  f.part(limb((1, -7 + d, 2.5), (10.4, -2.2, 2.1)), A, sh=(.6, 1.2), hi=None); f.part(ell(13.4, -1.7, 2.2, 1.7), sk, sh=(.8, .8), hi=None)
  if i == 0: pass
  return f.finish()

# ───── 담 너머 구경꾼
def villager(v, lol=0):
  f = Fig(34, 38, 17, 36, .78); hair = [HAIR, HAIR, R('#ffffff', '#ece6f0', '#c4b8d0', '#9d8fb0', '#544a68'), R('#a8705a', '#6b4238', '#4c2c2a', '#38201f', '#2a1518'), HAIR, HAIR][v]
  cl = [R('#c8f0cc', '#92d3a2', '#66ab83', '#4d8a6b', '#28503f'), R('#ffdbe4', '#ffaebf', '#e67f9b', '#c8607f', '#6b2a48'), WHT, R('#fff0bd', '#ffd476', '#e0a347', '#b87f33', '#6b431f'), R('#e0ecff', '#a9c6fb', '#7a9ade', '#5b78bd', '#2f4278'), R('#eedcff', '#d0adf2', '#a883d2', '#8764b0', '#452f68')][v]
  f.part(blob((-10, 3), (-9, -6), (-4, -9), (4, -9), (9.4, -6), (10.4, 3)), cl, sh=(2, .4), hi=(1, .9)); f.over(rib([(-3, -9.6), (.8, -5), (4.6, -9.6)], 2, 2), '#ffffff', cl['out'], clip=f.last[0])
  bn = [1, 0, 0, 1, 0, 1][v] if lol else 0
  with f.at(*whole(f, .4, -17.4), rot=[0, 0, 0, 0, 0, 0][v]):
    if v == 1: f.part(blob((-9, 0), (-12.6, 3), (-12, 8), (-8, 8.4), (-6, 4)), hair, sh=(1.2, 1.2), hi=(.8, .8))
    if v == 3: f.part(limb((7, 3, 2.6), (9.8, 9, 2.3), (9.4, 14, 1.7)), hair, sh=(1, .6), hi=None); f.part(ell(9.4, 14.4, 2.0, 1.4), SASH, sh=(.6, .6), hi=None)
    f.part(blob((-10.2, -3), (-8.8, -8.4), (0, -9.8), (8.8, -8.2), (10, -3), (7, 4), (-7, 4)), hair, sh=None, hi=None)
    hd = f.part(blob((-8.8, -3), (-6, -8), (0, -9), (6, -8), (9, -3), (8.8, 4), (5, 8), (0, 8.6), (-5, 8), (-8.8, 4)), SKIN if v != 2 else SK2, sh=(1.4, 1.6), hi=None); g = f.g
    fr = blob((-10.4, 1.5), (-10, -6), (-5, -9.9), (5, -9.9), (10.2, -6), (10.4, 1.5), (8.6, 0), (6.4, -4.6), (0, -6.4) if v in (1, 3, 5) else (0, -5.0), (-6.4, -4.6), (-8.6, 0)); f.part(fr, hair, sh=None, hi=None); m = f.last[0]; f.over(blob((-7.6, -5), (-4, -8), (0, -8.6), (-2, -7.4), (-6, -4.8)), hair['hi'], hair['out'], clip=m)
    if v in (0, 2): f.part(blob((-2.4, -8.6), (-3.2, -12), (0, -15), (3.2, -12), (2.4, -8.6)), hair, sh=(1.2, .8), hi=(.8, .8)); f.over(rib([(-10, -4.4), (0, -6.6), (10, -4.4)], 2.2, 2.2), '#ffffff', hair['out'], clip=hd | m)
    if v == 4: f.part(ell(0, -7.0, 14.6, 2.8), GAT, sh=(2, 1.2), hi=(0, .9)); f.part(blob((-4.9, -7.4), (-4.6, -14), (-2, -16), (2, -16), (4.6, -14), (4.9, -7.4), (0, -6.6)), GAT, sh=(2, .3), hi=(1.2, 0))
    if v == 5: f.part(blob((-5, -8.6), (-4.6, -12.4), (0, -14), (4.6, -12.4), (5, -8.6)), hair, sh=(1.4, .9), hi=(.9, .9))
    X, Y = f.pt(0, 0); x, y = round(X), round(Y); C = dict(E_, h=hair['mid'])
    if lol: f.stamp(x - 6, y - 1, ['.dd.', 'd..d'], C); f.stamp(x + 2, y - 1, ['.dd.', 'd..d'], C); f.stamp(x - 2, y + 2, ['mmmm', 'mttm', '.mm.'], C)
    else: f.stamp(x - 5, y - 1, ['Wd', 'dd', 'dd'], C); f.stamp(x + 3, y - 1, ['Wd', 'dd', 'dd'], C); f.stamp(x - 1, y + 3, ['mm'] if v % 2 else ['mmm'], C)
    f.stamp(x - 6, y + 2, ['bb'], C); f.stamp(x + 4, y + 2, ['bb'], C)
    if v == 2: f.stamp(x - 2, y + 5 + (0 if not lol else 0), ['hhhh', '.hh.'], C)
  return f.finish(edge=True)

def samo(): 
  f = Fig(40, 30, 20, 24)
  with f.at(8.0, -5.0, rot=-6): f.part(ell(4.2, 0, 4.8, 1.9), FELT, sh=(.8, .9), hi=(0, .8))
  with f.at(-7.6, -5.0, rot=6): f.part(ell(-4.2, 0, 4.8, 1.9), FELT, sh=(.8, .9), hi=(0, .8))
  f.part(blob((-6.6, -5), (-6.4, -9.4), (-4.4, -12.8), (-1, -13.8), (3, -12.8), (4.6, -9.2), (4.6, -5)), FELT, sh=(1.8, .3), hi=(1.4, .8)); f.part(blob((-9.2, -.8), (-8.8, -5.2), (-5, -7.2), (4, -7.2), (8.4, -5.4), (9.6, -1), (0, -.2), n=6), FELT, sh=(2.4, .4), hi=(0, .9)); return f.finish()
def robe():
  f = Fig(46, 34, 23, 30)
  for s in (-1, 1): f.part(blob((s * 5, -25), (s * 12, -21), (s * 19, -12), (s * 14, -7), (s * 7, -14)), RED, sh=(1.6, 1.4), hi=(1, 1))
  m = f.part(blob((-6, -26), (0, -24.4), (6, -26), (9, -12), (11.4, -1), (0, .4), (-11.4, -1), (-9, -12)), RED, sh=(2.4, 1.2), hi=(1.1, 1)); f.over(rib([(-4, -26), (0, -22), (4, -26)], 2.2, 2.2), '#ffffff', RED['out'], clip=m); f.over(m & ~f.shift(m, 0, 1.8), RED['dark'], RED['out']); f.part(poly((-4, -18.6), (4.2, -18.6), (4.2, -11.4), (-4, -11.4)), GOLD, sh=(1.1, 1.1), hi=(.9, .9)); return f.finish()

if __name__ == '__main__':
  out = sys.argv[1]; os.makedirs(out, exist_ok=True)
  for n, P in (('g', G0), ('G', G1), ('s0', S[0]), ('s1', S[1]), ('s2', S[2])):
    for k, (fn, a) in frames(P).items(): fn(**a).save(f'{out}/{n}_{k}.png')
  for v in range(6):
    for l in (0, 1): villager(v, l).save(f'{out}/v{v}{l}.png')
  samo().save(out + '/samo.png'); robe().save(out + '/robe.png')
