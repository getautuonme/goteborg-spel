/** Independent runs over each OSM driving way. Never move a collider to fix a failed run. */
import R from '@dimforge/rapier3d-compat'
import fs from 'node:fs'
import {Sim,dist,angle,clamp,heightMap,boundary} from '../src/sim.ts'
await R.init()
const d=JSON.parse(fs.readFileSync('public/world/map.json')),H=heightMap(new Int16Array(fs.readFileSync('public/world/ground.bin').buffer))
const sim=new Sim(d,H),runs=[]
const interpolate=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
const lanes=JSON.parse(fs.readFileSync('results/lanes.json'))
function points(r){
 const path=lanes[r.id]||r.p
 const result=[]
 for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],n=Math.ceil(dist(a,b)/(Math.min(boundary(...a),boundary(...b))<5?.06:1.25))
  for(let j=0;j<n;j++)result.push(interpolate(a,b,j/n))
 }
 result.push(path.at(-1))
 return result
}
function run(way,r){
 // When the way ends at a wall, the car must stop with the bumper at
 // that wall. Starting its centre on the wall would spawn it inside.
 const wallEnd=([x,z])=>d.b.some(b=>b.p.some(([u,v])=>Math.hypot(x-u,z-v)<.24))
 const intended=way
 const trim=(points)=>{
  if(!wallEnd(points[0]))return points
  const i=points.findIndex(p=>dist(p,points[0])>2.11)
  if(i<1)return points
  const start=interpolate(points[0],points[i],2.11/dist(points[0],points[i]))
  return [start,...points.slice(i)]
 }
 way=trim(trim(way).reverse()).reverse()
 if(way.length<2)throw Error('För kort prov '+r.id)
 const distance=way.slice(1).reduce((s,p,i)=>s+dist(way[i],p),0)
 let a=way[0],b=way[1]
 const yaw=Math.atan2(b[0]-a[0],b[1]-a[1])
 sim.place(...a,yaw,0)
 let next=1,still=0,last=0,metres=0,backs=0,back=0
 const pos=()=>[sim.x,sim.z]
 for(let step=0;step<360+distance*44;step++){
  const here=pos()
  while(next<way.length-1&&dist(here,way[next])<2.65)next++
  if(next===way.length-1&&dist(here,way[next])<=Math.min(2.37,distance*(distance<3?.08:.37))&&metres>distance*.38)break
  const to=way[next],target=Math.atan2(to[0]-sim.x,to[1]-sim.z),delta=angle(target-sim.yaw)
  if(!back&&backs<3&&(still>27||Math.abs(delta)>1.32&&sim.speed>0)){
   back=54;backs++
  }
  const speed=back?-2.05:Math.abs(delta)>.35?2.2:4.1
  if(back)back--
  sim.tick(clamp((speed-sim.speed)*1.7,-1,1),clamp((sim.speed<0?1:-1)*delta*2.65,-1,1),false,false,sim.yaw)
  if(!Number.isFinite(H(...pos()))||sim.lift||dist(here,pos())>.3)throw Error('Markkontakt '+r.id)
  metres+=dist(here,pos())
  if(next>last||sim.moving>.22)still=0
  else if(++still>=95)break
  last=next
 }
 const gap=dist(pos(),way.at(-1))
 const endpoint=dist(pos(),intended.at(-1))
 const pass=endpoint<=2.45&&next===way.length-1&&gap<=Math.min(2.37,distance*(distance<3?.08:.37))&&metres>distance*.38
 return {id:r.id,name:r.n,kind:r.k,access:r.drive,pass,backs,endpoint,metres:Math.round(metres*10)/10,length:Math.round(distance*10)/10,missing:way.length-next-1,gap:Math.round(gap*10)/10,end:pos()}
}
for(const r of d.r){
 if(process.env.FOCUS&&!process.env.FOCUS.split(',').includes(String(r.id)))continue
 if(!['residential','living_street','unclassified','tertiary','service','track'].includes(r.k))continue
 let way=[]
 for(const pt of [...points(r),null]){
  if(pt&&boundary(...pt)>=1.83){way.push(pt);continue}
  if(way.length>=2){
   if(r.one==='-1')way.reverse()
   let outcome=run(way,r)
   if(!outcome.pass&&!['yes','1','-1'].includes(r.one)){
    const reverse=run(way.slice().reverse(),r)
    if(reverse.pass)outcome={...reverse,reverse:true}
   }
   runs.push(outcome)
  }
  way=[]
 }
}
const covered=new Set(runs.map(r=>r.id))
const required=d.r.filter(r=>['residential','living_street','unclassified','tertiary','service','track'].includes(r.k))
const skipped=required.filter(r=>!covered.has(r.id))
if(!process.env.FOCUS&&skipped.length){console.error('Helt saknade väg-ID:n',skipped.map(r=>r.id));process.exitCode=1}
const failed=runs.filter(r=>!r.pass)
console.log('Distinct IDs',covered.size,'of',required.length)
console.log('Way runs',runs.length,'passed',runs.length-failed.length,'failed',failed.length,'length m',Math.round(runs.reduce((a,b)=>a+b.length,0)))
console.log(failed.slice(0,4))
fs.mkdirSync('results',{recursive:true})
fs.writeFileSync(process.env.FOCUS?'.cache/road-focus.json':'results/road-runs.json',JSON.stringify(runs,null,1))
sim.world.free()
if(failed.length)process.exitCode=1
