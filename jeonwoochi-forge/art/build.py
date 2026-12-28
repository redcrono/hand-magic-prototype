# 그림을 모두 그려 ../sprites.js 로 묶어요:  FORGE=<agent-sprite-forge 폴더> python3 art/build.py [장면을 낱장으로 둘 폴더]
import sys, os, json, base64, io, glob
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
from multiprocessing import Pool
import numpy as np
from PIL import Image
import hero, foes, fx
def jobs():
  J = [(k, *v) for k, v in hero.frames().items()]
  for n, P in (('g', foes.G0), ('G', foes.G1), ('s0', foes.S[0]), ('s1', foes.S[1]), ('s2', foes.S[2])): J += [(f'{n}_{k}', *v) for k, v in foes.frames(P).items()]
  J += [(f'v{v}{l}', foes.villager, dict(v=v, lol=l)) for v in range(6) for l in (0, 1)] + [('samo', foes.samo, {}), ('robe', foes.robe, {})]
  J += [(f'seon{i}', fx.seon, dict(i=i)) for i in range(4)] + [(f'puf{i}', fx.puff, dict(i=i)) for i in range(6)] + [(f'star{i}', fx.star, dict(i=i)) for i in range(3)] + [(f'dust{i}', fx.dust, dict(i=i)) for i in range(4)]
  return J
J = jobs()
def job(i): k, fn, a = J[i]; return k, fn(**a)
if __name__ == '__main__':
  D = sys.argv[1] if len(sys.argv) > 1 else '/tmp/jwc-frames'; os.makedirs(D, exist_ok=True)
  with Pool() as p: its = p.map(job, range(len(J)), 4)
  for k, im in its: im.save(f'{D}/{k}.png')
  its += [(os.path.basename(f)[:-4], Image.open(f).convert('RGBA')) for f in sorted(glob.glob(H + '/keep/*.png'))]
  ent = []
  for k, im in its: bb = im.getbbox() if k[:3] not in ('far', 'mid') else (0, 0) + im.size; ent.append((k, im.size, bb, im.crop(bb)))
  ent.sort(key=lambda e: (-e[3].height, -e[3].width, e[0])); W = 1024; x = y = rh = 0; pos = {}; seen = {}
  for k, sz, bb, im in ent:
    h = (im.size, im.tobytes())
    if h in seen: pos[k] = seen[h]; continue
    if x + im.width + 1 > W: x = 0; y += rh + 1; rh = 0
    pos[k] = seen[h] = (x, y); x += im.width + 1; rh = max(rh, im.height)
  A = Image.new('RGBA', (W, y + rh + 1), (0, 0, 0, 0)); M = {}
  for k, sz, bb, im in ent: A.paste(im, pos[k]); M[k] = [*pos[k], im.width, im.height, bb[0], bb[1], *sz]
  a = np.array(A); a[a[..., 3] == 0] = 0; u, inv = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True); buf = io.BytesIO()
  if len(u) <= 256:  # 색이 256 가지 이하면 색 손실 없이 색인 PNG 로
    P = Image.fromarray(inv.reshape(a.shape[:2]).astype(np.uint8), 'P'); P.putpalette(u[:, :3].tobytes()); P.save(buf, 'PNG', optimize=True, transparency=bytes(u[:, 3].tolist()))
  else: Image.fromarray(a).save(buf, 'PNG', optimize=True)
  assert np.array_equal(np.array(Image.open(io.BytesIO(buf.getvalue())).convert('RGBA'))[a[..., 3] > 0], a[a[..., 3] > 0])
  d = buf.getvalue(); print(A.size, len(d), len(its), '장', len(u), '색')
  open(H + '/../sprites.js', 'w').write('// art/build.py 가 만든 파일. 값: [x, y, 너비, 높이, 원래 칸에서의 왼쪽, 위, 원래 너비, 높이]\nwindow.ATLAS=' + json.dumps(M, separators=(',', ':')) + ';\nwindow.ATLAS_SRC="data:image/png;base64,' + base64.b64encode(d).decode() + '";\n')
