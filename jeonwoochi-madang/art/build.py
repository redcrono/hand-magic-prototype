# 그림을 한 장으로 모아 ../sprites.js 로:  python3 art/build.py
import sys,os,json,base64,io
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
from multiprocessing import Pool
from PIL import Image
import chars as c, world as w, foes as f
KEEP=('idle0','idle1','blink','run','hurt','happy','sad','seal','taunt')
def job(a):
  k,fn,args=a; m=f if hasattr(f,fn) and fn not in('E','O') else c if hasattr(c,fn) else w; r=getattr(m,fn)(*args); return k,(r if isinstance(r,Image.Image) else r.img(1))
def many(_): return [(k,v.img(1)) for k,v in c.hero_frames().items() if k.startswith(KEEP) and not k.startswith('runc')]
J=[]
for n,fn in(('g','guard'),('G','giant')): J+=[(f'{n}_idle{i}',fn,('idle',i)) for i in(0,1)]+[(f'{n}_run{i}',fn,('run',i)) for i in range(4)]+[(f'{n}_wind{i}',fn,('wind',i)) for i in(0,1)]+[(f'{n}_hit{i}',fn,('hit',i)) for i in(0,1)]+[(f'{n}_{p}',fn,(p,)) for p in('hurt','bow','dizzy')]
for s in range(3): J+=[(f's{s}_idle{i}','sato',('idle',i,s)) for i in(0,1)]+[(f's{s}_run{i}','sato',('run',i,s)) for i in range(4)]+[(f's{s}_{p}','sato',(p,0,s)) for p in('hurt','bow','dizzy','shout')]
J+=[(f'v{v}{l}','headonly',(v,l)) for v in range(6) for l in(0,1)]+[('in','seal',('in',)),('sa','seal',('sa',)),('o','seal',('o',)),('bf0','bfly',(0,)),('bf1','bfly',(1,)),('samo','samo',()),('robe','robe',()),('seon','seon',()),('hall','hall',()),('pine0','pine',(0,)),('cloud','cloud',()),('sack','crate',()),('heart','heart',()),('heart0','heart',(False,)),('lamp','paperlantern',())]
if __name__=='__main__':
  with Pool() as p: a=p.map_async(job,J,1); b=p.map(many,[0]); its=b[0]+a.get()
  its+=[(k,im) for k,im in(('far_d',w.ridge(480,120,40,72,5,('#c9d2ee','#e6ebfa','#b4c0e2'),mist='#eef0f8')),('mid_d',w.ridge(560,110,34,60,11,('#9cc0b8','#bcd8cc','#84aaa6'),True,mist='#dce8e0')))]
  D='/tmp/spr2'; os.makedirs(D,exist_ok=True); [im.save(f'{D}/{k}.png') for k,im in its]
  ent=[]
  for k,im in its: bb=im.getbbox() if k[:3] not in('far','mid') else (0,0)+im.size; ent.append((k,im.size,bb,im.crop(bb)))
  ent.sort(key=lambda e:(-e[3].height,-e[3].width)); W=1024; x=y=rh=0; pos={}
  for k,sz,bb,im in ent:
    if x+im.width+1>W: x=0; y+=rh+1; rh=0
    pos[k]=(x,y); x+=im.width+1; rh=max(rh,im.height)
  A=Image.new('RGBA',(W,y+rh+1),(0,0,0,0)); M={}
  for k,sz,bb,im in ent: A.paste(im,pos[k]); M[k]=[*pos[k],im.width,im.height,bb[0],bb[1],*sz]
  buf=io.BytesIO(); A.save(buf,'PNG',optimize=True); d=buf.getvalue(); print(A.size,len(d),len(its))
  open(H+'/../sprites.js','w').write('// art/build.py 가 만든 파일. 값: [x, y, 너비, 높이, 원래 칸에서의 왼쪽, 위, 원래 너비, 높이]\nwindow.ATLAS='+json.dumps(M,separators=(',',':'))+';\nwindow.ATLAS_SRC="data:image/png;base64,'+base64.b64encode(d).decode()+'";\n')
