# 천상 선관(크게), 둔갑 연기, 맞는 순간의 별, 발밑 먼지
import math
import numpy as np
from fig import *
from hero import *
from foes import GOLD, WHT, RED
SILK = R('#ffffff', '#fbf6ff', '#d9cdf3', '#b5a3e0', '#4b3f80'); SKY = R('#c9e6ff', '#86bdfb', '#5a8fdc', '#456fc0', '#2a3f80'); ROSE = R('#ffe0ea', '#ffb3c9', '#ec83a6', '#cf6490', '#6b2a55')
def curve(K, n=7):  # 점을 지나는 부드러운 곡선
  c = blob(*K, n=n); return c[n:-2 * n + 1]
def seon(i=0):
  f = Fig(136, 126, 68, 120, 1.66); w = math.sin(i / 4 * TAU)
  for r0, r1, c in ((25.5, 22.5, GOLD), (21.6, 20.8, dict(GOLD, mid=GOLD['hi']))):  # 후광
    m = f.mask(ell(0, -42, r0, r0, n=72)) & ~f.mask(ell(0, -42, r1, r1, n=72)); f.part(m, c, sh=(1.5, 1.5), hi=(1.2, 1.2))
  for q in range(12):
    a = q * TAU / 12 + i * TAU / 48; f.part(ell(27.6 * math.cos(a), -42 + 27.6 * math.sin(a), 1.0, 1.0), GOLD, sh=(1, 1), hi=None)
  for s in (-1, 1):  # 날개옷 띠
    K = [(4, -24), (6, -27), (17, -36 - w), (29, -40), (34, -30 + w), (28.5, -19), (31, -8 - w), (37, -3)]; P = [(s * x, y) for x, y in curve(K)]; f.part(rib(P, 3.2, 4.4), ROSE, sh=(.6, 1.6), hi=(.4, .9))
  sk = f.part(blob((-6, -16), (6, -16), (11, -6), (15 + w * .6, 0), (0, 1.6), (-15 + w * .6, 0), (-11, -6)), SILK, sh=(3.4, 1.0), hi=(1.2, 1)); f.over([rib([(-6, -12), (-9, -1)], 1, 1.6), rib([(6, -12), (9.4, -1)], 1, 1.6), rib([(-10, -5), (-12.6, 0)], .8, 1.2)], SILK['lo'], SILK['out'], clip=sk); f.over(sk & ~f.shift(sk, 0, 3.2), SKY['mid'], SILK['out'])
  f.part(blob((-3.2, -15), (3.2, -15), (4.4, 0), (0, 1.0), (-4.4, 0), n=6), SKY, sh=(1.8, .6), hi=(1, .6)); m = f.last[0]
  for y in (-9.5, -4.4): f.over(ell(0, y, 1.6, 1.6), GOLD['mid'], SKY['out'], clip=m)
  t = f.part(blob((-7, -26), (0, -28), (7, -26), (7, -16), (5.6, -13), (-5.6, -13), (-7, -16)), SILK, sh=(2.6, .6), hi=(1.2, 1)); f.over(rib([(-3.4, -28), (0, -21), (0, -14)], 2.6, 2.6), SKY['mid'], SILK['out'], clip=t); f.over(rib([(3.4, -28), (0, -21)], 2.6, 2.6), SKY['lo'], SILK['out'], clip=t)
  f.part(blob((-6.6, -17.4), (0, -16.6), (6.6, -17.4), (6.6, -13.8), (0, -13), (-6.6, -13.8), n=5), GOLD, sh=(1.4, 1.2), hi=(1, .9))
  for s in (-1, 1):  # 넓은 소매, 두 손으로 옥황상제의 두루마리를 펼침
    f.part(blob((s * 5, -26), (s * 9, -25), (s * 17, -19), (s * 18.5, -8 + w * s * .5), (s * 13, -6), (s * 9.6, -13), (s * 5.6, -19)), SILK, sh=(2.4, 1.8), hi=(1.2, 1.1)); m = f.last[0]; f.over(m & ~f.shift(m, s * .1, 3.0), SKY['mid'], SILK['out'])
  f.part(poly((-9, -25.5), (9, -25.5), (9, -17.5), (-9, -17.5)), R('#fffbe8', '#ffedb8', '#efcb80', '#cf9f50', '#6b431f'), sh=(1.4, 1.4), hi=(1, 1)); m = f.last[0]
  for x in (-5.4, -1.8, 1.8, 5.4): f.over(rib([(x, -24), (x, -19 - (x == 5.4) * 1.6)], 1.0, 1.0), '#a03a4a', '#6b431f', clip=m)
  for s in (-1, 1): f.part(poly((s * 9 - 1.3, -27), (s * 9 + 1.3, -27), (s * 9 + 1.3, -16), (s * 9 - 1.3, -16)), RED, sh=(1.2, .6), hi=(.8, .6)); f.part(ell(s * 10.6, -21.4, 2.3, 2.2), SKIN, sh=(1.4, 1.4), hi=None)
  # 머리
  with f.at(0, -37.6 + .25 * w):
    f.part(blob((-10.4, -3), (-9, -8.6), (0, -10), (9, -8.6), (10.4, -3), (8.8, 5), (-8.8, 5)), HAIR, sh=None, hi=None)
    for s in (-1, 1): f.part(ell(s * 9.4, 1.6, 1.7, 2.5), SKIN, sh=(1, 1), hi=None)
    hd = f.part(blob((-9.2, -3), (-6, -8), (0, -9), (6, -8), (9.2, -3), (9, 4), (5.4, 8.6), (0, 9.4), (-5.4, 8.6), (-9, 4)), SKIN, sh=(2.6, 3.0), hi=None); g = f.g; fr = blob((-10.6, 2), (-10.4, -6), (-5, -10), (5, -10), (10.4, -6), (10.6, 2), (8.6, .4), (6.6, -4), (3.6, -5.2), (0, -3.4), (-3.6, -5.2), (-6.6, -4), (-8.6, .4))
    with f.at(0, 1.2): f.over(fr, SKIN['lo'], SKIN['out'], clip=hd, g=g)
    f.part(fr, HAIR, sh=None, hi=None); f.over([blob((-8, -4), (-5, -7.4), (-1, -8), (-2, -6.6), (-6, -4.4))], HAIR['hi'], HAIR['out'], clip=f.last[0])
    for s in (-1, 1):
      x = s * 4.5; f.over(ell(x, .9, 1.9, 2.9), E_['d'], E_['d'], g=g); f.over(ell(x, 2.4, 1.3, 1.1), E_['p'], E_['d'], g=g); f.over(ell(x - .5, -.5, .85, 1.0), '#ffffff', E_['d'], g=g); f.over(ell(x + .7, 1.7, .45, .5), '#ffffff', E_['d'], g=g); f.over(rib(bez((x - 2, -3.6), (x, -4.6), (x + 2, -3.6)), .8, .8), E_['k'], E_['d'], g=g); f.over(ell(s * 6.8, 4.4, 1.7, .8), E_['b'], E_['b'], clip=hd, g=g)
    f.over(blob((-1.8, 4.8), (0, 5.2), (1.8, 4.8), (1.0, 7.2), (-1.0, 7.2)), E_['m'], E_['m'], g=g); f.over(ell(0, 6.6, .9, .6), E_['t'], E_['m'], g=g); f.over(ell(0, -2.6, .7, .9), '#e2465a', E_['m'], g=g)
    f.part(blob((-8.6, -6.4), (-9.6, -14.6), (-5.4, -11.4), (-3.8, -17.6), (-1.6, -13), (0, -20.6), (1.6, -13), (3.8, -17.6), (5.4, -11.4), (9.6, -14.6), (8.6, -6.4), (0, -5.0), n=5), GOLD, sh=(1.8, 1.0), hi=(1.1, 1.0))
    for x, y, c in ((0, -10.4, RED), (-5.4, -9.2, SKY), (5.4, -9.2, SKY)): f.part(ell(x, y, 1.5, 1.6), c, sh=(1, 1), hi=(.8, .8))
  return f.finish()

SMOKE = R('#ffffff', '#f3f1ff', '#cdc8ee', '#a49cd6', '#6a60a8')
def puff(i):  # 둔갑 연기 6장: 확 퍼졌다가 조각나 사라짐
  f = Fig(84, 76, 42, 56); t = i / 5; rng = np.random.default_rng(7); R0 = [9, 17, 20, 22, 23.5, 25][i]
  for n in range(11):
    a = n / 11 * TAU + .3; r = R0 * (.72 + .28 * rng.random()); q = [6.4, 8.8, 7.8, 5.6, 3.6, 1.9][i] * (.8 + .4 * rng.random()); f.part(ell(r * math.cos(a), -18 + r * .82 * math.sin(a) - 4 * t, q, q), SMOKE, sh=(2.2, 2.2) if q > 3 else (1, 1), hi=None, g=1 if i < 2 else None)
  if i < 2: f.part(ell(0, -18, [9, 13][i], [8, 11][i]), SMOKE, sh=None, hi=None, g=1)
  if i in (2, 3): 
    m = f.mask(ell(0, -19, [10, 16][i - 2], [8, 13][i - 2])); 
    for s in f.slots: s['alpha'] = s['alpha'] & ~m
  return f.finish()
def star(i):  # 퍽! 네 장
  f = Fig(72, 72, 36, 36); n = 9; r1 = [11, 25, 29, 31][i]; r0 = [6, 9.5, 17, 26][i]; P = []
  for q in range(n * 2): a = q / (n * 2) * TAU - 1.4; r = (r1 * (1 if q % 4 else .8)) if q % 2 == 0 else r0; P.append((r * math.cos(a), r * math.sin(a)))
  P = np.array(P); C = [('#ff7a3a', 1.0), ('#ffd24f', .78), ('#ffffff', .5)]; hole = f.mask(P * .001 if i < 2 else P * [0, 0, .62, .86][i])
  for c, k in C[:3 if i < 3 else 2]: f.add(f.mask(P * k) & ~hole, c, '#8a2f2a', 1)
  return f.finish()
def dust(i):
  f = Fig(56, 30, 28, 24); D = R('#fffaf0', '#f3e4c4', '#d6bd92', '#b89a6c', '#8a6a48'); t = i / 3
  for s in (-1, 1):
    for q in range(3): x = s * (5 + q * 4 + t * 9); r = [3.6, 4.4, 3.0, 1.5][i] * (1 - q * .2); f.part(ell(x, -r * .8 - q * 1.6 * t - t * 2, r, r), D, sh=(1.3, 1.3) if r > 2 else (.8, .8), hi=None)
  return f.finish()
if __name__ == '__main__':
  out = sys.argv[1]; os.makedirs(out, exist_ok=True)
  for i in range(4): seon(i).save(f'{out}/seon{i}.png'); i < 3 and star(i).save(f'{out}/star{i}.png'); dust(i).save(f'{out}/dust{i}.png')
  for i in range(6): puff(i).save(f'{out}/puf{i}.png')
