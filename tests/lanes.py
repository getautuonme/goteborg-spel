"""Find a passable line inside each drivable corridor. OSM geometry never moves."""
import json,shapely as S,numpy as np
from pathlib import Path
d=json.load(open('public/world/map.json'))
obs=[S.LineString(p).buffer(.32 if k=='hedge' else .06) for k,p in d['f']]+[S.Polygon(p).buffer(.045) for b in d['b'] for p in b.get('base',[b['p']])]+[S.Point(x,z).buffer(.17) for x,z,k,h in d['t'] if k!=4]+[S.Point(x,z).buffer(.09) for x,z in d['l']]+[S.Point(x,z).buffer(.06) for x,z,*_ in d['s']]+[S.Point(x,z).buffer(1.94) for x,z,_ in d['cars']]
tree=S.STRtree(obs);out={}
for r in d['r']:
 if r['k'] not in ('residential','living_street','unclassified','tertiary','service','track'):continue
 line=S.LineString(r['p'])
 samples=np.linspace(0,line.length,max(2,1+int(line.length/1.14)))
 at=lambda s:S.get_coordinates(S.line_interpolate_point(line,s.clip(0,line.length)))
 a=at(samples);t=at(samples+2.4)-at(samples-2.4);t/=np.maximum(.0001,np.linalg.norm(t,axis=1)[:,None])
 right=t[:,[1,0]]*np.array([-1.,1.])
 width=max(.01,r['w']/2-.92);lanes=np.linspace(-width,width,11)
 paths=a[:,None,:]+right[:,None,:]*lanes[None,:,None]
 flat=paths.reshape(-1,2)
 dist=np.full(len(flat),2.6)
 # Tree returns input indices first, in order when no maximum distance is given.
 ix,ds=tree.query_nearest(S.points(flat),max_distance=2.6,return_distance=True,all_matches=False)
 dist[ix[0]]=ds
 clearance=dist.reshape(len(a),-1)
 preferred=r['w']*.225 if r['w']>=5.4 else 0
 loss=np.maximum(0,1.41-clearance)**2*65+np.maximum(0,1.08-clearance)*120+(lanes-preferred)**2*.24
 change=(lanes[None,:]-lanes[:,None])**2*17
 cost=loss[0];prev=[]
 for risk in loss[1:]:
  trial=cost[:,None]+change;prev.append(trial.argmin(axis=0));cost=risk+trial.min(axis=0)
 lane=[cost.argmin()]
 for back in reversed(prev):lane.append(back[lane[-1]])
 pts=paths[np.arange(len(a)),lane[::-1]]
 out[str(r['id'])]=pts.round(3).tolist()
Path('results').mkdir(exist_ok=True)
Path('results/lanes.json').write_text(json.dumps(out))
