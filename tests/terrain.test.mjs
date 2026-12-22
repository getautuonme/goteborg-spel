import {test} from 'node:test'
import {execFileSync} from 'node:child_process'

test('Markens fyra kanaler skiljer vägkant och kontakt vid byggnader i samtliga rutor',()=>{
 execFileSync('python3',['-c',`
import json
from PIL import Image
from pathlib import Path
world=Path('public/world')
data=json.loads((world/'map.json').read_text())
samples=[]
for i in range(-2,2):
 for j in range(-2,2):
  with Image.open(world/f'edge_{i}_{j}.png') as m:
   assert m.mode=='RGBA' and m.size==(2000,2000)
   hist=m.histogram()
   assert sum(hist[1:255])>1000 and hist[255]>0 and hist[0]>0
   assert sum(hist[768:988])>0 and hist[-1]>0
   for b in data['b']:
    x,z=b['p'][0]
    u,v=int((x-i*500+250)*4),int((z-j*500+250)*4)
    if 0<=u<2000 and 0<=v<2000:
     samples.append(m.getpixel((u,v))[3])
assert len(samples)>1000 and sum(a<248 for a in samples)>.95*len(samples)
`],{stdio:'inherit'})
})
