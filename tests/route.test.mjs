import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import R from '@dimforge/rapier3d-compat'
import {Sim,dist,angle,clamp,heightMap,homeCar} from '../src/sim.ts'
await R.init()
const d=JSON.parse(fs.readFileSync('public/world/map.json')),ground=heightMap(new Int16Array(fs.readFileSync('public/world/ground.bin').buffer))
const graph=new Map(), pts=new Map()
for(const r of d.r.filter(r=>['residential','tertiary','unclassified','living_street','service'].includes(r.k))){
 for(const p of r.p){pts.set(p.join(),p);if(!graph.has(p.join()))graph.set(p.join(),[])}
 r.p.slice(1).forEach((p,i)=>{const a=r.p[i].join(),b=p.join()
 graph.get(a).push(b);graph.get(b).push(a)})
}
function path(a,b){
 const q=new Set([a]),cost=new Map([[a,0]]),prev=new Map()
 while(q.size){
  const u=[...q].sort((a,b)=>cost.get(a)-cost.get(b))[0];q.delete(u)
  if(u==b)break
  for(const v of graph.get(u)){
   const n=cost.get(u)+dist(pts.get(u),pts.get(v))
   if(n<(cost.get(v)??Infinity)){cost.set(v,n);prev.set(v,u);q.add(v)}
  }
 }
 assert.ok(cost.has(b),'No connected road '+b)
 const path=[pts.get(b)]
 while(b!=a){b=prev.get(b);path.unshift(pts.get(b))}
 return path
}
function near(id,p){return d.r.find(r=>r.id==id).p.sort((a,b)=>dist(a,p)-dist(b,p))[0].join()}
const drive=near(1412619865,[16,-12]),school=near(58729629,[73,-395]),skall=near(47932842,[218,259])
const rawRoute=[[homeCar[0],homeCar[1]],...path(drive,school),...path(school,skall).slice(1),...path(skall,drive).slice(1),[homeCar[0],homeCar[1]]]
const route=rawRoute.flatMap((p,i)=>{if(!i)return [p];const a=rawRoute[i-1],n=Math.ceil(dist(a,p)/4);return Array.from({length:n},(_,j)=>j===n-1?p:a.map((x,k)=>x+(p[k]-x)*(j+1)/n))})
const sim=new Sim(d,ground)
test('Rapier testbil via Grås, Plockerotegatan, skolans tillfart, Skälltorpsvägen och hem',()=>{
 assert.ok(sim.toggle())
 let idx=1,dir=1,meters=0
 const at=()=>[sim.x,sim.z]
 const seen=new Set()
 for(let step=0;step<52000;step++){
  let p=at()
  while(idx<route.length&&dist(p,route[idx])<2.4){
   seen.add(route[idx].join());idx++
  }
  if(idx>=route.length)break
  const target=route[idx]
  const yaw=Math.atan2(target[0]-sim.x,target[1]-sim.z)
  if(Math.abs(angle(yaw-sim.yaw-(dir<0?Math.PI:0)))>2.25)dir*=-1
  const err=angle(yaw-sim.yaw-(dir<0?Math.PI:0))
  const gas=clamp((dir*(Math.abs(err)>.42||dist(target,p)<6?3:6)-sim.speed)*2,-1,1)
  sim.tick(gas,clamp(-err*dir*2.1,-1,1),false,false,sim.yaw)
  assert.ok(Number.isFinite(ground(sim.x,sim.z))&&sim.lift===0&&dist(at(),p)<.25)
  meters+=dist(at(),p)
 }
 console.log('Bot',idx,route.length,at(),route[idx],Math.round(meters)+' m')
 assert.equal(idx,route.length)
 for(const id of [134646067,32820358,58729629,47932842])assert.ok(d.r.find(r=>r.id==id).p.some(p=>seen.has(p.join())))
 assert.ok(dist(at(),homeCar)<2.4)
})
