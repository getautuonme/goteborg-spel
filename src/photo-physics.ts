import earcut from 'earcut'
import R from '@dimforge/rapier3d-compat'
import type {Data,Pt,Sim} from './sim'

// The locked simulation moves in a horizontal plane at y=0. Extrude each
// concave OSM footprint above that plane without closing the mapped passages.
export function photoBlocks(data:Data){
 const blocks=data.b.flatMap(b=>(b.base||[b.p]).map(p=>{
  const coords=p.flat()
  const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
  return {coords,indices:earcut(coords),h:b.h,
   west:Math.min(...xs),east:Math.max(...xs),north:Math.min(...zs),south:Math.max(...zs)}
 }))
 const trees:Pt[]=data.osmTrees||[]
 return (s:Sim)=>{
  const add=(c:R.ColliderDesc)=>s.fixed.push(s.world.createCollider(c.setFriction(.18)))
  for(const {west,east,north,south,indices,coords,h} of blocks){
   if(east<s.x-48||west>s.x+48||south<s.z-48||north>s.z+48)continue
   for(let i=0;i<indices.length;i+=3){
    const vertices:number[]=[]
    for(const j of indices.slice(i,i+3)){
     const x=coords[2*j],z=coords[2*j+1]
     vertices.push(x,-.12,z,x,h,z)
    }
    const desc=R.ColliderDesc.convexHull(new Float32Array(vertices))
    if(desc)add(desc)
   }
  }
  for(const [x,z] of trees)if(Math.abs(x-s.x)<48&&Math.abs(z-s.z)<48)
   add(R.ColliderDesc.cylinder(2,.17).setTranslation(x,0,z))
 }
}
