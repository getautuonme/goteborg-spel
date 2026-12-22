import os,sys
sys.path.insert(0,os.getcwd()+'/art')
from kit import *
import struct
elev=struct.unpack('<361201h',(root/'public/world/ground.bin').read_bytes())
def H(x,z):
 a=x/5+300;b=z/5+300;i=int(a);j=int(b);u=a-i;v=b-j;k=i+601*j
 return ((elev[k]*(1-u-v)+elev[k+1]*u+elev[k+601]*v) if u+v<1 else (elev[k+602]*(u+v-1)+elev[k+1]*(1-v)+elev[k+601]*(1-u)))/100-64.57
group('Masonry')
# Front and end walls are partitioned around openings. Their coordinates come from the footprint.
def facade(x,z,x1,z1,openings,height=2.76):
 a=atan2(z1-z,x1-x);c=cos(a);s=sin(a);length=math.hypot(x1-x,z1-z)
 def at(u,w,y):return (x+c*u-s*w,z+s*u+c*w,y)
 def panel(m,u,w,y,l,d,h,b=.005):cub(m,*at(u,w,y),l,d,h,b,a)
 panel('Granite',length/2,.15,.015,length,.298,.33,.012)
 prev=0
 def wall(u,v,lo,hi):
  if v-u>.005 and hi-lo>.005:panel('Brick',(u+v)/2,.146,(lo+hi)/2,v-u,.292,hi-lo,.003)
 for u,width,kind in openings:
  left=u-width/2;right=u+width/2
  sill=.855 if kind=='w' else .08 if kind=='g' else .405
  lintel=2.38 if kind=='w' else 2.33 if kind=='g' else 2.57
  wall(prev,left,.18,height);wall(left,right,.18,sill);wall(left,right,lintel,height);prev=right
  yc=(sill+lintel)*.5;wh=lintel-sill
  for j in [-1,1]:
   panel('Frame',u+j*(width/2-.038),.113,yc,.075,.145,wh,.008)
   panel('Frame',u+j*(width/2+.028),-.013,yc,.072,.05,wh+.15)
   panel('Frame',u,.109,yc+j*(wh/2-.039),width,.135,.078)
  panel('Frame',u,-.008,lintel+.04,width+.18,.066,.082)
  panel('Zinc',u,-.02,lintel+.1,width+.23,.106,.023)
  if kind=='w':
   panel('Night',u,.335,yc,width,.05,wh)
   panel('Glass',u,.178,yc,width-.13,.018,wh-.13,.006)
   for j in [-1,1]:
    for edge in [-1,1]:
     panel('Ivory',u+j*(width/2-.107),.115,yc,.055,.05,wh-.145)
     panel('Ivory',u,.115,yc+j*(wh/2-.11),width-.158,.055,.047)
   for cut in ([-.235,.235] if width>2 else [.187]):
    panel('Frame',u+cut*width,.101,yc,.074,.099,wh-.11)
    panel('Joint',u+cut*width-.036,.071,yc,.014,.012,wh-.18)
   panel('Zinc',u,-.045,sill-.013,width+.15,.296,.042)
   panel('Eaves',u,-.182,sill-.04,width+.16,.032,.061)
   # Woven interior folds, visible through glazing.
   for side in [-1,1]:
    pp=[]
    for j in range(6):
     for i in range(41):
      t=i/40;pp.append(at(u+side*width*(.47-.259*t+.042*t*sin(j*.8)),.26+.034*sin(i*1.73+j*.16),sill+.04+(wh-.06)*j/5))
    grid('Flax',pp,41,6)
   for j in range(4):panel('Flax',u,.214,lintel-.15-.045*j,width-.14,.036,.028)
  elif kind=='g':
   panel('Night',u,.15,yc,width,.07,wh)
   for j in range(7):
    panel('Ivory',u,.074,sill+.16+j*.319,width-.16,.086,.307,.012)
    panel('Frame',u,.027,sill+.16+j*.319,width-.18,.012,.012,.003)
   panel('Night',u,-.013,.985,.32,.056,.047,.013)
   panel('Zinc',u,.018,.108,width-.05,.092,.072)
  else:
   panel('Frame',u,.107,yc,width-.13,.088,wh-.12,.01)
   for j in range(11):panel('Ivory',u+(j-5)*.087,.056,yc,.083,.021,wh-.2)
   panel('Frame',u,.036,1.93,.66,.058,.59)
   panel('Glass',u,.002,1.93,.569,.036,.509)
   panel('Night',u+.389,.015,1.41,.058,.047,.244)
   panel('Steel',u+.335,-.042,1.4,.165,.047,.032,.012)
   panel('Slate',u+.87,-.092,1.97,.182,.175,.336,.016)
   panel('Flax',u+.87,-.18,1.97,.136,.055,.23)
   for j in range(3):panel('Granite',u,-.76-j*.22,.337-j*.135,2.1,1.51-j*.43,.136,.016)
   for sign in [-1,1]:
    for j in range(8):panel('Frame',u+sign*.99,-.14-j*.18,.866,.055,.055,.93)
    panel('Frame',u+sign*.99,-.8,1.342,.085,1.5,.092,.012)
    panel('Frame',u+sign*.99,-.8,.536,.079,1.43,.067)
    panel('Frame',u+sign*.99,-1.49,.842,.111,.11,1.125)
    panel('Frame',u+sign*.99,-1.49,1.419,.146,.145,.055,.01)
    panel('Frame',u+sign*1.14,-1.079,1.52,.1,.11,2.434)
   panel('Eaves',u,-.677,2.738,2.65,1.453,.128,.013)
   panel('Zinc',u,-.677,2.81,2.723,1.52,.067,.015)
 wall(prev,length,.18,height)
 if height>2.6:
  panel('Eaves',length/2,.046,2.973,length,.146,.424)
  for i in range(round(length/.125)):panel('Ivory',.055+i*.125,-.04,2.96,.069,.031,.402,.004)
facade(-8.46,-4.6,7.32,-4.61,[(2.24,2.66,'w'),(5.56,1.72,'w'),(8.15,1.118,'d'),(11.12,1.87,'w'),(14.24,1.93,'w')])
facade(7.32,-4.61,7.33,6.31,[(2.35,1.947,'w'),(5.85,2.12,'w'),(9.1,1.36,'w')])
facade(7.33,6.31,-8.46,6.31,[(2.45,2.2,'w'),(9.34,2.7,'w'),(13.7,1.64,'w')])
facade(-8.46,6.31,-8.46,-4.6,[(2.39,2.2,'w'),(8.26,2.13,'w')])
facade(13.4,-3.98,20.2,-4.08,[(1.72,2.85,'g'),(5.07,2.86,'g')],2.57)
facade(20.2,-4.08,20.32,4.14,[(5.2,1.23,'w')],2.57)
facade(20.32,4.14,13.51,4.24,[],2.57)
facade(13.51,4.24,13.4,-3.98,[],2.57)
def roof(x,z,w,d,h,up,axis):
 # axis=1 has ridge along local north/south
 def xyz(u,v,y):return (x-v,z+u,y) if axis else (x+u,z+v,y)
 group('Eaves')
 for side in [-1,1]:
  for j in range(round(d/.118)):
   v=(j+.5)*.118-d/2;rise=up*(1-abs(v)/(d/2))
   if rise>.008:cub('Ivory',*xyz(side*w/2,v,h+rise/2),.116 if axis else .14,.14 if axis else .116,rise,.003)
  edge=side*(d/2+.39);run=w/2+.414
  tube('Zinc',xyz(-run,edge,h-.137),xyz(run,edge,h-.137),.074,n=14)
  for s in [-1,1]:
   u=(w/2-.295)*s
   wire('Zinc',[xyz(u,edge,h-.12),xyz(u,edge,h-.305),xyz(u,side*(d/2+.131),h-.567),xyz(u,side*(d/2+.131),.154),xyz(u,side*(d/2+.28),.075)],.052,12)
   for a in [.48,1.64,h-.59]:tube('Steel',xyz(u,side*(d/2+.131),a),xyz(u,side*(d/2+.131),a+.048),.057,n=12)
   for v0,v1 in [(0,edge)]:
    A=xyz(s*run,v0,h+up);B=xyz(s*run,v1,h-.115)
    quad('Ivory',A,B,(*B[:2],B[2]-.207),(*A[:2],A[2]-.207))
    tube('Zinc',A,B,.046,n=8)
  for v0,v1 in [(0,edge)]:
   quad('Eaves',xyz(-run,v0,h+up-.087),xyz(run,v0,h+up-.087),xyz(run,v1,h-.192),xyz(-run,v1,h-.192))
  group('Roof')
  rows=round(abs(edge)/.349);cols=round(run*2/.259)
  for j in range(rows):
   pp=[]
   for f in (0,.085,1.04):
    v=abs(edge)*(1-(j+f)/rows)
    for i in range(cols*6+1):
     u=-run+2*run*i/(cols*6)
     pp.append(xyz(u,v*side,h+up*(1-v/(d/2))+.034*(1-cos(i*pi/3))+.026*(1-f)+.006*sin(i//6*32+j*13)))
   grid('Clay',pp,cols*6+1,3,smooth=True)
  group('Eaves')
 for i in range(round(w/.38)+2):tube('Clay',xyz(-run+i*.38,0,h+up+.046),xyz(-run+i*.38+.41,0,h+up+.046),.119,.106,11)
roof(-.565,.85,15.79,10.915,3.12,1.65,False)
roof(16.856,.083,8.22,6.86,2.55,1.15,True)
group('Masonry')
cub('Brick',-2.15,1.17,4.85,.854,.718,1.883,.01)
for y,w,h in [(4.831,1.012,.22),(5.762,.983,.092),(6.034,1.03,.072)]:cub('Zinc',-2.15,1.17,y,w,.92,h,.018)
for x in [-2.48,-1.82]:cub('Night',x,1.17,5.89,.05,.63,.28)
# Terrain follows the same five-metre grid as the physics handler.
group('Ground')
def road(x):
 return -12.89+(x+10.73)*.85/27.12 if x<=16.39 else -12.04+(x-16.39)*.28/6.61
def walk(x,z):
 f=min(1,max(0,(-z-6.04)/2))
 return x-2.7*f*f*(3-2*f)
def floor(m,x0,x1,z0,z1,dy):
 n=math.ceil((x1-x0)*2);k=math.ceil(abs(z1(x0)-z0(x0))*2)
 pts=[]
 for j in range(k+1):
  for i in range(n+1):
   x=x0+i/n*(x1-x0);z=z0(x)+(z1(x)-z0(x))*j/k;px=walk(x,z) if m=="Paver" and x<2 else x;pts.append((px,z,H(px,z)+dy))
 grid(m,pts,n+1,k+1)
floor('Street',-13.3,26,lambda x:road(x)-2.9,lambda x:road(x)+2.9,.027)
floor('Lawn',-14.8,25,lambda x:road(x)+2.9,lambda x:12,.039)
floor('Lawn',-13,24,lambda x:-19,lambda x:road(x)-2.9,.032)
floor('Paver',13.57,19.96,lambda x:road(x)+2.875,lambda x:-3.895,.068)
floor('Paver',-1.269,.46,lambda x:road(x)+2.862,lambda x:-4.47,.069)
group('StreetDetail')
for side in [-1,1]:
 for i in range(39):
  x=-12.73+i;z=road(x)+side*2.975
  if side==-1 and (abs(x-23)<2 or abs(x+10.73)<1.66):continue
  cub('Granite',x,z,H(x,z)+.038,.994,.208,.128 if x<13 or x>20 else .066,.012,.033)
for x in [13.58,19.95,.45,-1.274]:
 for i in range(9):
  z=-4.34-i*.56
  xp=walk(x,z) if x<2 else x
  slope=(walk(x,z+.28)-walk(x,z-.28))/.56 if x<2 else 0
  cub('Granite',xp,z,H(xp,z)+.058,.108,.552*sqrt(1+slope*slope),.093,.009,-atan2(slope,1))
for i in range(9):
 x=rand(-11,23);z=road(x)+rand(-2.6,2.6)
 for j in range(14):
  u=x+rand(.048,.236);v=z+rand(-.104,.112)
  tube('Joint',(x,z,H(x,z)+.027),(u,v,H(u,v)+.028),rand(.003,.012),n=4,soft=False);x,z=u,v
for j in range(1150):
 x=rand(-12,23);z=road(x)+2.822+rand(-.13,.077)
 r=rand(.004,.024);tube(random.choice(['Granite','Umber','Slate']),(x,z,H(x,z)+.027),(x+.002,z,H(x,z)+.027+r*.54),r,r*.71,4,False)
# Bin pair and mailbox at the original positions.
for x in [12.4,13.2]:
 cub('Slate',x,-7.2,.557,.59,.707,.886,.052);cub('Night',x,-7.2,1.023,.64,.76,.089,.033)
 for k in [-1,1]:
  tube('Joint',(x+k*.219,-6.886,.132),(x+k*.304,-6.886,.132),.128,n=16)
  cub('Zinc',x+k*.23,-7.568,.63,.022,.019,.629,.008)
tube('Steel',(12.5,-8.7,.05),(12.5,-8.7,1.27),.029,n=12)
cub('Slate',12.5,-8.7,1.174,.399,.206,.544,.034);cub('Night',12.5,-8.738,1.469,.453,.313,.047,.015)
cub('Steel',12.5,-8.812,1.242,.328,.027,.072,.01)
# Other homes are generated by the live address catalogue.
objs=create()
exec((root/'art/bake.py').read_text())
