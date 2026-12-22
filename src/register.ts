import * as T from 'three'
import type {Data} from './sim'
import {resource} from './surfaces'
export type RecordInfo={fasad:string,färg:string,tak:string,höjd:number|string,våningar:number|string,dörr:string,fönster:string,hustyp:string,portar:[number,number,number,number,number,number|null][]}
export type Catalog={hus:Record<number,RecordInfo>,skanningar:Record<string,string>}

export async function scans(book:Catalog,raw:Data,H:(x:number,z:number)=>number,scene:T.Scene,world:T.Group,renderer:T.WebGLRenderer){
 const active=new Set<number>()
 if(!Object.keys(book.skanningar).length)return active
 const {SparkRenderer,SplatMesh}=await import('@sparkjsdev/spark')
 scene.add(new SparkRenderer({renderer}))
 for(const [id,path] of Object.entries(book.skanningar)){
  const b=raw.b.find(o=>o.id===Number(id))
  if(!b||!/^scans\/\d+\.(ply|spz)$/.test(path))continue
  try{
   const model=new SplatMesh({url:resource('world/'+path),fileName:path,raycastable:false})
   await model.initialized
   const box=model.getBoundingBox(true),center=box.getCenter(new T.Vector3())
   const [dx,dz]=b.p.map(([x,z],i,p)=>[p[(i+1)%p.length][0]-x,p[(i+1)%p.length][1]-z]).sort((a,b)=>Math.hypot(...b)-Math.hypot(...a))[0]
   const yaw=-Math.atan2(dz,dx),extent=b.p.map(([x,z])=>x*Math.cos(yaw)-z*Math.sin(yaw))
   const scale=(Math.max(...extent)-Math.min(...extent))/(box.max.x-box.min.x)
   if(!Number.isFinite(scale)||scale<=0)throw Error('Skanning saknar bredd')
   model.scale.setScalar(scale);model.rotation.y=yaw;center.y=box.min.y
   model.position.set(b.c[0],H(...b.c),b.c[1]).sub(center.multiplyScalar(scale).applyQuaternion(model.quaternion))
   world.add(model);active.add(b.id)
  }catch(e){console.warn('Skanning kunde inte läsas. Behåller huset.',id,e)}
 }
 return active
}
