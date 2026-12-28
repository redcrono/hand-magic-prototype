# 낱장을 agent-sprite-forge 로 검사하고(pixel_qa, sheet_qc) 묶고(build_animation_clips) 내보내요(export_engine: Aseprite JSON, Godot 4)
# FORGE=<폴더> python3 art/export.py <build.py 가 낱장을 둔 폴더> <새 출력 폴더>
import sys, os, json, glob, subprocess, shutil
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image
FORGE = os.environ.get('FORGE', os.path.expanduser('~/work/forge')); SK = FORGE + '/skills/'; src, out = map(os.path.abspath, sys.argv[1:3]); os.makedirs(out)
C = lambda n, ms, loop=True, **k: dict(n=n, ms=ms, loop=loop, **k)
H = dict(idle=C(6, 167), run=C(8, 68), hurt=C(2, 210, False), happy=C(4, 111), sad=C(2, 400), seal1=C(3, 110), seal2=C(3, [50, 130, 160], False), taunt=C(4, 83))
F = dict(idle=C(4, 200), run=C(8, 80), wind=C(4, [100, 125, 125, 260], False), hit=C(3, [70, 170, 180], False), hurt=C(2, 200, False), dizzy=C(4, 167), bow=C(2, 167))
S = {k: v for k, v in F.items() if k not in ('wind', 'hit')} | dict(shout=C(3, [100, 111, 111], False))
SETS = dict(jeonwoochi=('', H, (36, 62), 'player'), pojol=('g_', F, (44, 68), 'enemy'), jangsa=('G_', F, (54, 88), 'enemy'), sato=('s0_', S, (44, 66), 'enemy'), sato_topknot=('s1_', S, (44, 66), 'enemy'), sato_underwear=('s2_', S, (44, 66), 'enemy'))
def run(*a):
  r = subprocess.run([sys.executable, *map(str, a)], capture_output=True, text=True); return r.returncode, (r.stdout + r.stderr).strip()[-600:]
def one(name):
  pre, clips, anc, role = SETS[name]; D = f'{out}/{name}'; os.makedirs(D + '/frames'); fr = []; M = {}; lines = []
  for c, v in clips.items():
    ns = [f'{pre}{c}{i}' for i in range(v['n'])]; M[c] = dict(frames=ns, duration_ms=v['ms'], loop=v['loop'], role=role); fr += ns
    if c == 'hit': M[c]['events'] = [dict(at=1, name='hit')]
  if name == 'jeonwoochi': fr += ['half', 'blink']; M['blink'] = dict(frames=['half', 'blink', 'half'], duration_ms=[40, 80, 40], loop=False, role=role)
  for n in fr: shutil.copy(f'{src}/{n}.png', f'{D}/frames/{n}.png')
  cols = {tuple(p) for n in fr for p in np.unique(np.array(Image.open(f'{D}/frames/{n}.png')).reshape(-1, 4), axis=0).tolist() if p[3]}; pal = sorted('#%02x%02x%02x' % p[:3] for p in cols); json.dump(dict(colors={f'c{i}': c for i, c in enumerate(pal)}), open(D + '/palette.json', 'w'))
  json.dump(dict(schema='generate2dsprite.animation_clips.v2', frames=[dict(name=n, file=f'frames/{n}.png') for n in fr], anchor_px=list(anc), clips=M, states=dict(idle='idle', moving='run'), sampling='nearest', pixel_art=True, art_source='code', placeholder=False), open(D + '/clips.json', 'w'), indent=1)
  lines.append(('build', run(SK + 'generate2dsprite/scripts/build_animation_clips.py', '--manifest', D + '/clips.json', '--output-dir', D + '/clips', '--preview-scale', 3, '--no-reviews')))
  lines.append(('export', run(SK + 'generate2dsprite/scripts/export_engine.py', '--clips', D + '/clips/animation-clips.json', '--target', 'all', '--name', name, '--output-dir', D + '/engine')))
  lines.append(('pixel_qa', run(SK + 'codeart2d/scripts/pixel_qa.py', '--input', D + '/frames/*.png', '--palette', D + '/palette.json', '--anchor', '%d,%d' % anc, '--report', D + '/pixel-qa.json')))
  lines.append(('run_qa', run(SK + 'codeart2d/scripts/pixel_qa.py', '--input', D + f'/frames/{pre}run?.png', '--onion', '--anchor', '%d,%d' % anc, '--review', D + '/run-review.png', '--scales', '1,3', '--report', D + '/run-qa.json')))
  return name, len(fr), len(pal), lines
if __name__ == '__main__':
  with ThreadPoolExecutor(4) as p:
    for n, k, c, L in p.map(one, SETS):
      print(f'== {n}: {k}장 {c}색'); [print('  ', a, rc, t[:500]) for a, (rc, t) in L]
