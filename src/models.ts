import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import type {Library} from './surfaces'
import type {Data} from './sim'
function part(lib:Library,name:string){
 const group=new T.Group()
 lib.moving.children.filter(o=>o.userData.part===name).forEach(o=>group.add(o.clone()))
 return group
}
function contact(g:T.Group,w:number,d:number,h=.025){
 const cv=document.createElement('canvas');cv.width=cv.height=128
 const c=cv.getContext('2d')!,grad=c.createRadialGradient(64,64,1,64,64,64)
 grad.addColorStop(0,'#151710dd');grad.addColorStop(.65,'#0b0c0ada');grad.addColorStop(1,'#0b0d0a00');c.fillStyle=grad;c.fillRect(0,0,128,128)
 const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:new T.CanvasTexture(cv),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}))
 m.rotation.x=-Math.PI/2;m.position.y=h;m.renderOrder=1;g.add(m);return m
}
export function car(lib:Library,i:number){
 const g=new T.Group(),shell=part(lib,'Body'),door=part(lib,'Door'),wheels:T.Group[]=[],brakes:T.MeshStandardMaterial[]=[]
 g.add(shell);const occlusion=contact(g,3.88,6.3,.012),pads:T.Mesh[]=[]
 const reflections:T.MeshStandardMaterial[]=[]
 shell.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  const k=o.userData.finish
  if(k==='Brake'){o.material=o.material.clone();brakes.push(o.material)}
  if(k==='Paint'||k==='CarGlass'||k==='Chrome'){
   o.material=o.material.clone();reflections.push(o.material)
   if(k==='CarGlass'){o.material.color.set('#9fb5bb');o.material.opacity=.47}
   if(k==='Paint'){o.material.roughness=.173;o.material.envMapIntensity=1.87}
  }
  if(k==='Paint'&&i){o.material.color.set(['#3b454e','#9eabae','#7b3b32','#d7cfc1'][i%4])}
 })
 door.position.set(.906,0,.948);shell.add(door)
 for(const side of [-1,1])for(const z of [1.39,-1.39]){
  pads.push(contact(g,.71,1.44,.014))
  const knot=new T.Group();knot.position.set(.857*side,.372,z);g.add(knot);wheels.push(knot);knot.add(part(lib,'Wheel'))
 }
 let near=false
 function lighting(x:number,z:number){
  const use=Math.hypot(x-16.43,z+7.42)<(near?27:22)
  if(use===near)return
  near=use;for(const m of reflections){m.envMap=use?lib.carLight:null;m.needsUpdate=true}
 }
 return {g,shell,wheels,door,brakes,lighting,pads,occlusion}
}
export function person(lib:Library){
 const g=new T.Group(),body=part(lib,'Torso'),limbs:T.Group[]=[]
 g.add(body);contact(g,1.14,.87,.047)
 for(const side of ['L','R'])for(const id of ['Arm','Leg']){
  const joint=new T.Group(),mesh=part(lib,id+side);joint.position.y=id==='Arm'?1.37:.85
  mesh.position.y=-joint.position.y;joint.add(mesh);body.add(joint);limbs.push(joint)
 }
 return {g,body,limbs}
}
type Place=[number,number,number,number,number,number,number]
const cuts=new Map<string,T.BufferGeometry>()
export function planting(lib:Library,parent:T.Group,name:string,placements:Place[],lod=1){
 if(!placements.length)return
 const dummy=new T.Object3D()
 for(const o of (['Window','Entry','Drain'].includes(name)?lib.details:lib.plants).children){
  if(!(o instanceof T.Mesh)||o.userData.part!==name)continue
  const key=o.uuid+':'+lod
  let geometry=cuts.get(key)
  if(!geometry){
   geometry=o.geometry as T.BufferGeometry
   if(lod>1&&geometry.index&&o.userData.finish!=='Oak'&&o.userData.finish!=='Silver'){
    geometry=geometry.clone()
    const a=geometry.index!.array,out:number[]=[]
    for(let j=0;j<a.length;j+=6*lod)for(let k=j;k<j+6&&k<a.length;k++)out.push(a[k])
    geometry.setIndex(out)
   }
   geometry.userData.shared=true;cuts.set(key,geometry)
  }
  const mesh=new T.InstancedMesh(geometry,o.material,placements.length)
  mesh.castShadow=lod<=2&&name!=='Grass';mesh.receiveShadow=true
  placements.forEach(([x,y,z,w,h,d,r],i)=>{
   dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=r;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
   mesh.setColorAt(i,new T.Color().setScalar(.91+.16*Math.sin(x*6+z*17)))
  })
  parent.add(mesh)
 }
}
const profiles=new Map<string,[T.BufferGeometry,T.Material]>()
function distant(lib:Library,parent:T.Group,name:string,items:Place[]){
 if(!items.length)return
 if(!profiles.has(name)){
  const h=name==='Hedge'?1.65:name==='Shrub'?2.42:name==='Pine'||name==='Spruce'?10.12:10.42
  const a=new T.PlaneGeometry(h*2/3,h).translate(0,h*.477,0)
  const geometry=mergeGeometries([a,a.clone().rotateY(Math.PI/2)])
  geometry.userData.shared=true
  const material=new T.MeshBasicMaterial({map:lib.atlas.get(name),side:T.DoubleSide,alphaTest:.4,toneMapped:false})
  profiles.set(name,[geometry,material])
 }
 const [geometry,material]=profiles.get(name)!
 const mesh=new T.InstancedMesh(geometry,material,items.length),dummy=new T.Object3D()
 items.forEach(([x,y,z,w,h,d,r],i)=>{
  dummy.position.set(x,y,z);dummy.scale.set(w,h,d);dummy.rotation.y=r;dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix)
  const tone=Math.sin(x*.81+z*2.1),light=.92+.12*Math.sin(x*6+z*17)
  mesh.setColorAt(i,new T.Color(light*(1+.15*tone),light*(1-.062*tone),light*(.94-.122*tone)))
 })
 mesh.castShadow=true;parent.add(mesh)
}
export function garden(lib:Library,parent:T.Group,data:Data,H:(x:number,z:number)=>number,u:number,v:number,level:number,eye:number[]){
 const inside=(x:number,z:number)=>x>=u-50&&x<u+50&&z>=v-50&&z<v+50
 function scatter(name:string,points:Place[]){
  const near:Place[]=[],rest:Place[]=[]
  if(level===2)points.sort((a,b)=>(a[0]-eye[0])**2+(a[2]-eye[1])**2-(b[0]-eye[0])**2-(b[2]-eye[1])**2)
  for(const p of points)(level===2&&Math.hypot(p[0]-eye[0],p[2]-eye[1])<17&&near.length<12?near:rest).push(p)
  planting(lib,parent,name,near,2);distant(lib,parent,name,rest)
 }
 const types=['Spruce','Pine','Birch','Rowan','Shrub']
 const buckets:Place[][]=[[],[],[],[],[]]
 for(const [x,z,k,h] of data.t){
  if(!inside(x,z)||k===4&&!level)continue
  const w=h/98
  // Preserve the trunk position. Change crown spread and colour independently
  // of height to avoid ranks of identical silhouettes.
  const broad=k===2||k===3,spread=k===4?1:broad?1.39:1.12
  const a=1+.18*Math.sin(1.37*x+2.07*z),b=1+.14*Math.cos(x*2.3-z*.87)
  buckets[k].push([x,H(x,z),z,w*spread*a,w*(1+.12*Math.sin(x)),w*spread*b,x*7])
 }
 types.forEach((name,i)=>scatter(name,buckets[i]))
 const hedge:Place[]=[]
 for(const [k,p] of data.f)if(k==='hedge')for(let i=1;i<p.length;i++){
  const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z,l=Math.hypot(dx,dz)
  const n=Math.ceil(l/(level===2?.59:1.28))
  for(let j=0;j<n;j++){
   const a=x+dx*(j+.5)/n,b=z+dz*(j+.5)/n
   if(inside(a,b)){
     const v=Math.sin(a*2.63+b*1.84),s=Math.sin(7.42*a-10.14*b)
     hedge.push([a,H(a,b)-.08,b,1.07+.12*v,.89+.082*v+.04*s,(1.72+.18*s)*l/n,Math.atan2(dx,dz)+.115*s+(s>0?Math.PI:0)])
    }
  }
 }
 scatter('Hedge',hedge)
 if(u||v||level<2)return
 const shrubs:Place[]=[],grass:Place[]=[],dry:Place[]=[]
 for(const x of [-7,-5.5,-4,2.3,4,5.7,7])shrubs.push([x,H(x,-5.92),-5.92,1,.96+.22*Math.sin(x*17),1,x])
 for(let i=0;i<700;i++){
  const rand=(j:number)=>.5+.5*Math.sin(195.351*i+j*41.257+Math.sin(i*3.11)*21.58)
  const x=-11+34*rand(8),z=-9.51+(x*.031)+4.68*rand(4)
  if((x>13.26&&x<20.32)||Math.abs(x+.41+2.7*Math.max(0,Math.min(1,(-z-6.04)/2)))<1.04||z<-9.52+.031*x)continue
  grass.push([x,H(x,z)+.041,z,1,.41+.36*rand(21),1,i])
 }
 for(let i=0;i<36;i++){
  const x=-11+i*.985,z=-9.823+x*.031
  dry.push([x,H(x,z)+.031,z,1,.61,.49,0])
 }
 planting(lib,parent,'Shrub',shrubs);planting(lib,parent,'Grass',grass,3);planting(lib,parent,'Litter',dry)
}
