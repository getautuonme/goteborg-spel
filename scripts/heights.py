import math,subprocess
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates,gaussian_filter
from pyproj import Transformer
forward=Transformer.from_crs(4326,3007,always_xy=True).transform
inverse=Transformer.from_crs(3007,4326,always_xy=True).transform
X,Y=forward(11.9691502,57.7575361)
def heights():
 # Terrarium pixels are sampled at centres. Work in metres and store centimetres.
 z=13
 x,y=np.meshgrid(np.arange(-1500,1501,5),np.arange(-1500,1501,5))
 lon,lat=inverse(X+x,Y-y)
 u=(lon+180)/360*(2**z)*256-.5
 v=(1-np.arcsinh(np.tan(np.radians(lat)))/math.pi)/2*(2**z)*256-.5
 a,b=int(u.min()//256),int(v.min()//256)
 cols,rows=int((u.max()+1)//256)-a+1,int((v.max()+1)//256)-b+1
 mosaic=np.empty((rows*256,cols*256))
 for i in range(cols):
  for j in range(rows):
   f=Path(f'data/{z}-{a+i}-{b+j}.png')
   if not f.exists():
    data=subprocess.check_output(['curl','-fsSL','--max-time','60','--retry','1',f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{a+i}/{b+j}.png'])
    assert data.startswith(b'\x89PNG')
    f.write_bytes(data)
   rgb=np.asarray(Image.open(f).convert('RGB'),dtype=float)
   mosaic[j*256:(j+1)*256,i*256:(i+1)*256]=rgb[:,:,0]*256+rgb[:,:,1]+rgb[:,:,2]/256-32768
 h=map_coordinates(mosaic,[v-256*b,u-256*a],order=1)
 return gaussian_filter(h,1.15)
if __name__=='__main__':
 h=heights();print(h.min(),h.max(),h[300,300])
