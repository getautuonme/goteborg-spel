import os,sys
sys.path.insert(0,os.getcwd()+'/art')
from kit import *
for i,c in enumerate(['37492a','4c612d','5f732c','819244','485e36','344c3c','566e45','667f38','839441','n'][:-1]):mat('Leaves'+str(i),c)
mat('Bough','ffffff');mat('Needles','ffffff')
mat('Silver','b8b5a1');mat('Dry','9f713a');mat('Buds','c3c780');mat('Sprig','354d2b')
def leaf(m,o,a,r,l=1):
 u=V((cos(a),sin(a),rand(-.38,.79))).normalized()*r
 v=V((-sin(a),cos(a),rand(-.62,.62))).normalized()*r*.31*l
 mid=o+u*.52
 mesh(m,[o,mid-v,o+u,mid+v,mid+V((0,0,r*.083))],[(0,1,4),(1,2,4),(2,3,4),(3,0,4)])
def hedge(name,roundtop):
 group(name)
 for j in range(26):
  a=j*2.4;top=rand(.18,1.12)
  end=V((cos(a)*rand(.11,.32),sin(a)*rand(.06,.23),top))
  tube('Oak',(0,0,0),end,.014,.003,5,False)
 for j in range(670 if roundtop else 430):
  a=rand(0,tau);b=rand(-1,1)
  if roundtop:
   radius=rand(.39,.7)*sqrt(1-b*b)*(1+.071*cos(a*5.))
   stem=V((radius*cos(a),radius*sin(a),.732+.625*b))
  else:
   x=rand(-.24,.24);z=rand(-.32,.32);y=rand(.16,1.25)
   if j%4<2:x=rand(.251,.35)*random.choice([-1,1])
   if j%4==2:y=rand(1.218,1.316)
   stem=V((x,z,y))
  end=stem+V((cos(a)*.126,sin(a)*.125,rand(.02,.133)))
  if j%2==0:tube('Oak',stem,end,.003,.0012,3,False)
  for i in range(4):
   shade=random.choice([0,0,1,1,2,3]) if end.z>.75 else random.choice([0,0,0,1,2])
   leaf('Leaves'+str(shade),stem.lerp(end,i*.333),a+1.77*i,rand(.055,.116))
hedge('Hedge',False);hedge('Shrub',True)
for species in ['Spruce','Pine','Birch','Rowan']:
 group(species);conifer=species in ['Spruce','Pine'];bark='Silver' if species=='Birch' else 'Oak'
 trunk=9 if conifer else 7.6
 tube(bark,(0,0,-.2),(.135,.15,trunk),.215,.021,10)
 for i in range(43 if conifer else 18):
  f=i/(43 if conifer else 18);a=i*2.399+rand(-.17,.17)
  base=4.28 if species=='Pine' else 1.19 if conifer else 2.19
  h=base+f*(trunk-base);length=(1.2 if conifer else 1.35)*rand(.645,1.047)*(1.75-f*1.4)
  o=V((.135*f,.15*f,h));r=V((cos(a),sin(a),0))
  tip=o+r*length+V((0,0,rand(-.49,.12) if conifer else rand(.44,1.97)))
  tube(bark,o,tip,.049,.006,5)
  for j in range(7 if conifer else 9):
   d=a+(-1)**j*rand(.51,1.79);k=(j+1)/10
   base=o.lerp(tip,k);end=base+V((cos(d),sin(d),rand(-.46,.29) if conifer else rand(.36,1.22)))*rand(.3,.885)
   tube('Oak',base,end,.013,.003,4,False)
   if conifer:
    for l in range(4):
     twig=base.lerp(end,l*.299)
     v=V((cos(d+1.64),sin(d+1.64),rand(-.77,.56)))*rand(.068,.209)
     apex=twig+V((.42*cos(d),.42*sin(d),.23*sin(l*1.61)))
     if l%2:v=V((0,0,.19))
     mesh('Needles',[twig-v,twig+v,apex+v,apex-v],[(0,1,2,3)])
    for l in range(9):
     t=base.lerp(end,l*.108);v=V((.02*sin(d),-.02*cos(d),0))
     mesh('Sprig',[t-v,t+v,t+V((rand(-.17,.17),rand(-.17,.17),rand(-.18,.16)))],[(0,1,2)])
   else:
    for l in range(16):
     t=end+V((rand(-.47,.47),rand(-.48,.48),rand(-.51,.46)))
     u=V((rand(-.2,.2),rand(-.2,.2),rand(.07,.24)));v=V((-u.y,u.x,rand(-.065,.065)))
     mesh('Bough',[t-u-v,t-u+v,t+u+v,t+u-v],[(0,1,2,3)])
group('Grass')
for i in range(139):
 o=V((rand(-.24,.24),rand(-.23,.23),-.004));d=rand(0,tau)
 w=V((cos(d),sin(d),0))*rand(.002,.006)
 tip=V((rand(-.028,.028),rand(-.028,.028),rand(.028,.09)))
 mid=V((tip.x*.24,tip.y*.24,tip.z*.59))
 mesh('Leaves'+str(random.choice([0,1,2,3,7,8])),[o-w,o+w,o+mid-w*.71,o+mid+w*.71,o+tip],[(0,1,3,2),(2,3,4)])
group('Litter')
for i in range(9):leaf('Dry' if i%2 else 'Ochre',V((rand(-.43,.43),rand(-.085,.085),.015)),rand(-pi,pi),rand(.048,.109))
create();export('flora')
