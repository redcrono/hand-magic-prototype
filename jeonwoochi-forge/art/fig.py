# 뼈대와 판. 모양은 점 목록으로 만들고, 도트로 바꾸는 일(칸 고르기, 안쪽 선, 색 있는 테두리)은
# agent-sprite-forge 1.1.2 codeart2d 의 pixel_finish 가 해요. FORGE 에 그 저장소 폴더를 알려 주세요.
import math, os, sys
import numpy as np
from PIL import Image, ImageDraw
FORGE = os.environ.get('FORGE', os.path.expanduser('~/work/forge'))
sys.path.insert(0, os.path.join(FORGE, 'skills/codeart2d/scripts'))
import codeart_core as core
SS = 8
INK = '#231631'

def R(hi, mid, lo, dark, out): return dict(hi=hi, mid=mid, lo=lo, dark=dark, out=out)
def ell(cx, cy, rx, ry, rot=0, n=40, a0=0, a1=360):
  a = np.radians(np.linspace(a0, a1, n)); x, y = rx * np.cos(a), ry * np.sin(a); c, s = math.cos(math.radians(rot)), math.sin(math.radians(rot))
  return np.stack([cx + x * c - y * s, cy + x * s + y * c], 1)
def poly(*p): return np.array(p, float)
def blob(*p, n=8):  # 점을 부드럽게 잇는 닫힌 곡선
  P = np.array(p, float); m = len(P); out = []
  for i in range(m):
    a, b, c, d = P[i - 1], P[i], P[(i + 1) % m], P[(i + 2) % m]
    for t in np.linspace(0, 1, n, endpoint=False): out.append(0.5 * ((2 * b) + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
  return np.array(out)
def limb(*c):  # (x, y, 반지름) 을 잇는 굵기가 변하는 막대
  out = []
  for x, y, r in c: out.append(ell(x, y, r, r, n=20))
  for (x0, y0, r0), (x1, y1, r1) in zip(c, c[1:]):
    d = math.hypot(x1 - x0, y1 - y0) or 1e-6; nx, ny = -(y1 - y0) / d, (x1 - x0) / d
    out.append(poly((x0 + nx * r0, y0 + ny * r0), (x1 + nx * r1, y1 + ny * r1), (x1 - nx * r1, y1 - ny * r1), (x0 - nx * r0, y0 - ny * r0)))
  return out
def rib(pts, w0, w1):  # 띠: 가운데 선과 양 끝 너비
  P = np.array(pts, float); n = len(P); T = np.gradient(P, axis=0); T /= np.maximum(np.hypot(T[:, 0], T[:, 1])[:, None], 1e-6); N = np.stack([-T[:, 1], T[:, 0]], 1); w = np.linspace(w0, w1, n)[:, None] / 2
  return np.concatenate([P + N * w, (P - N * w)[::-1]])

class Fig:
  """원점은 발끝 가운데, 위가 음수. at() 안에서는 돌리고 옮긴 좌표로 그려요."""
  def __init__(s, W, H, ox, oy, k=1.0): s.W, s.H, s.ox, s.oy, s.k = W, H, ox, oy, k; s.slots = []; s.st = []; s.T = [np.eye(3)]; s.g = 0
  def push(s, x=0, y=0, rot=0, sx=1, sy=1, px=0, py=0):  # (px,py) 를 축으로 rot, 그다음 (x,y) 이동
    a = math.radians(rot); c, d = math.cos(a), math.sin(a); M = np.array([[1, 0, px + x], [0, 1, py + y], [0, 0, 1]]) @ np.array([[c, -d, 0], [d, c, 0], [0, 0, 1]]) @ np.diag([sx, sy, 1]) @ np.array([[1, 0, -px], [0, 1, -py], [0, 0, 1]])
    s.T.append(s.T[-1] @ M); return s
  def __enter__(s): return s
  def __exit__(s, *a): s.T.pop()
  def at(s, *a, **k): return s.push(*a, **k)
  def pt(s, x, y): v = s.T[-1] @ np.array([x, y, 1.0]); return v[0] * s.k + s.ox, v[1] * s.k + s.oy
  def mask(s, shapes):
    im = Image.new('1', (s.W * SS, s.H * SS)); d = ImageDraw.Draw(im)
    for p in ([shapes] if isinstance(shapes, np.ndarray) else shapes):
      q = np.c_[p, np.ones(len(p))] @ s.T[-1].T; q = q[:, :2] * s.k + (s.ox, s.oy); d.polygon([tuple(v) for v in q * SS], fill=1)
    return np.asarray(im)
  @staticmethod
  def shift(m, dx, dy):  # m(x+dx, y+dy)
    ax, ay = round(dx * SS), round(dy * SS); o = np.zeros_like(m); H, W = m.shape
    ys, xs = slice(max(0, -ay), min(H, H - ay)), slice(max(0, -ax), min(W, W - ax)); o[ys, xs] = m[slice(max(0, ay), min(H, H + ay)), slice(max(0, ax), min(W, W + ax))]; return o
  def add(s, m, c, out, g): s.slots.append({'alpha': m, 'ramp': {'mid': c, 'out': out}, 'group': g})
  def part(s, shapes, r, sh=(1.8, 1.6), dk=None, hi=(1.2, 1.2), clip=None, g=None, cut=None):
    m = s.mask(shapes) if not (isinstance(shapes, np.ndarray) and shapes.dtype == bool) else shapes
    if clip is not None: m = m & clip
    if cut is not None: m = m & ~cut
    if g is None: s.g += 1; g = s.g
    s.add(m, r['mid'], r['out'], g)
    if hi: s.add(m & ~s.shift(m, -hi[0], -hi[1]), r['hi'], r['out'], g)
    if sh: s.add(m & ~s.shift(m, sh[0], sh[1]), r['lo'], r['out'], g)
    if dk: s.add(m & ~s.shift(m, dk[0], dk[1]), r['dark'], r['out'], g)
    s.last = m, g; return m
  def over(s, shapes, c, out, clip=None, g=None):  # 같은 묶음 위에 색만 얹기(안쪽 선 없음)
    m = s.mask(shapes) if not (isinstance(shapes, np.ndarray) and shapes.dtype == bool) else shapes; s.add(m if clip is None else m & clip, c, out, s.g if g is None else g); return m
  def stamp(s, x, y, pat, cm):  # 손으로 찍는 도트. (x,y) 는 화면 칸
    for j, row in enumerate(pat):
      for i, ch in enumerate(row):
        if ch != '.': s.st.append((x + i, y + j, cm[ch], len(s.slots)))
  def finish(s, edge=False):
    st = []
    for x, y, c, n in s.st:  # 나중에 그린 모양이 가리면 찍지 않음
      if not (0 <= x < s.W and 0 <= y < s.H): continue
      if any(q['alpha'][y * SS:(y + 1) * SS, x * SS:(x + 1) * SS].mean() >= 0.5 for q in s.slots[n:]): continue
      st.append((x, y, c))
    a, rep = core.pixel_finish(s.slots, (s.W, s.H), ss=SS, outline='selout', outline_color=INK, light=None, stamps=st)
    if rep['border_contact_px'] and not edge: raise SystemExit(f"그림이 판 밖으로 나가요 {rep['border_contact_px']}")
    return Image.fromarray(a)
