# 그림을 모두 한 장(atlas)으로 모아 ../sprites.js 로 내보내요:  python3 art/build.py
import sys,os,json,base64,io
H=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,H)
from multiprocessing import Pool
from PIL import Image
import chars as c, world as w
def job(a):
  k,f,args=a; m=c if hasattr(c,f) else w; r=getattr(m,f)(*args); return k,(r if isinstance(r,Image.Image) else r.img(1))
def many(f): 
  if f=='hero': return [(k,v.img(1)) for k,v in c.hero_frames().items()]
  if f=='tiles': return list(w.tile_set().items())
  return list(w.layers().items())
J=[(f'fox{i}','fox',(i,)) for i in range(4)]+[('foxjump','fox',(0,'jump')),('foxhit','fox',(0,'dizzy')),('foxsoot','fox',(0,'dizzy',c.SX))]+[(f'pot{i}','fox',(i,'walk',c.FX,True)) for i in range(4)]
J+=[('b_'+m,'boss',(m,)) for m in('idle','crouch','leap','dash','cast','dizzy','tired')]+[(f't{i}_{s}','tail',(i,s)) for i in range(9) for s in range(3)]
J+=[('fire0','fire_b',(0,)),('fire1','fire_b',(1,)),('blue0','bluefire',(0,)),('blue1','bluefire',(1,)),('big0','bigfire',(0,)),('big1','bigfire',(1,)),('netb0','netball',(0,)),('netb1','netball',(1,)),('netf0','netfly',(0,)),('netf1','netfly',(1,)),('wrap','netwrap',(34,30)),('wrapB','netwrap',(68,58)),('wrapS','netwrap',(24,24))]
J+=[(f'coin{i}','coin',(i,)) for i in range(4)]+[('peach','peach',()),('heart','heart',()),('heart0','heart',(False,)),('scroll','scroll',()),('lan0','lantern',(0,)),('lan1','lantern',(1,)),('cloud','cloud',()),('sack','crate',()),('scare','scare_b',()),('scareX','scare_b',(True,))]
J+=[('thorn','thorn',()),('pine0','pine',(0,)),('pine1','pine',(1,)),('bam0','bamboo',(0,)),('bam1','bamboo',(1,)),('bush','bush',()),('fl0','flower',()),('fl1','flower',('#8fb8ff',)),('rock','rock',()),('jang0','jangseung',(0,)),('jang1','jangseung',(1,)),('tower','stonetower',()),('gate','gate',()),('hall','hall',()),('lamp','paperlantern',()),('lampB','paperlantern',(('#8fc8ff','#5a94d8','#d0ecff'),)),('lampY','paperlantern',(('#ffd76a','#e8a23c','#fff2b8'),)),('sign','sign',()),('moon','moon',())]
if __name__=='__main__':
  with Pool() as p:
    a=p.map_async(job,J,1); b=p.map(many,['hero','tiles','layers'],1); its=[x for l in b for x in l]+a.get()
  if '--prev' in sys.argv: D='/tmp/spr'; os.makedirs(D,exist_ok=True); [im.save(f'{D}/{k}.png') for k,im in its]
  ent=[]
  for k,im in its:
    bb=im.getbbox(); solid=k[0] in 'gbs' and len(k)==3
    if solid: bb=(0,0,16,16)
    if k[:3] in('far','mid') or k[:4]=='near': bb=(0,0)+im.size
    ent.append((k,im.size,bb,im.crop(bb)))
  ent.sort(key=lambda e:(-e[3].height,-e[3].width))
  W=1024; x=y=rh=0; pos={}
  for k,sz,bb,im in ent:
    if x+im.width+1>W: x=0; y+=rh+1; rh=0
    pos[k]=(x,y); x+=im.width+1; rh=max(rh,im.height)
  A=Image.new('RGBA',(W,y+rh+1),(0,0,0,0)); M={}
  for k,sz,bb,im in ent: A.paste(im,pos[k]); M[k]=[*pos[k],im.width,im.height,bb[0],bb[1],sz[0],sz[1]]
  cols=A.getcolors(100000); print('atlas',A.size,'colors',len(cols))
  q=A
  if len(cols)<=256:
    pass
  buf=io.BytesIO(); q.save(buf,'PNG',optimize=True); d=buf.getvalue()
  open(H+'/../sprites.js','w').write('// art/build.py 가 만든 파일. 직접 고치지 마세요. 값: [x, y, 너비, 높이, 원래 칸에서의 왼쪽, 위, 원래 너비, 높이]\nwindow.ATLAS='+json.dumps(M,separators=(',',':'))+';\nwindow.ATLAS_SRC="data:image/png;base64,'+base64.b64encode(d).decode()+'";\n')
  A.save('/tmp/atlas.png'); print(len(d))
