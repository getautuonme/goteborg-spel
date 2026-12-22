import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import R from '@dimforge/rapier3d-compat'
import {Sim,dist,start,homeCar,heightMap,boundary} from '../src/sim.ts'
await R.init()
const data=JSON.parse(fs.readFileSync('public/world/map.json')),ground=heightMap(new Int16Array(fs.readFileSync('public/world/ground.bin').buffer))
const sim=new Sim(data,ground)
test('Start, mark, garage, infart och första E',()=>{
 assert.ok(dist(start,[0,0])<=25&&dist(start,homeCar)<10)
 assert.equal(sim.lift,0);assert.ok(ground(...start)>0)
 assert.ok(data.r.find(r=>r.id===1412619865).p.every(p=>Math.abs(p[0]-homeCar[0])<.1))
 assert.equal(sim.id,-1);assert.ok(sim.toggle());assert.equal(sim.id,0)
 for(let i=0;i<55;i++)sim.tick(1,0,false,false,0)
 assert.ok(sim.z<-9.4);sim.reset();assert.ok(sim.toggle())
})
test('Önskade platser, gatunamn och kartfiler',()=>{
 for(const n of ['Bleks','Grås','Kapers','Lustigs','Rems','Dubbels','Långs','Plockerotegatan','Skälltorpsvägen'])assert.ok(data.r.some(r=>r.n.includes(n)),n)
 for(const name of ['Backatorpsskolan','Båtsman Grås gata 2 förskola'])assert.ok(data.p.some(p=>p[3]===name))
 for(let i=-2;i<2;i++)for(let j=-2;j<2;j++)assert.ok(fs.statSync('public/world/'+i+'_'+j+'.webp').size>100)
 assert.ok(data.l.length>500&&data.t.length>1000&&data.f.length>500)
})
test('Mjuk kant',()=>{
 assert.ok(boundary(0,0)>500)
 sim.place(580,0,Math.PI/2,0)
 for(let i=0;i<200;i++)sim.tick(1,0,false,false,0)
 assert.ok(sim.edge&&sim.x<586.4&&sim.speed<1)
})
test('Markkontakt under väggar och träd, även kring genomgångar',()=>{
 let maxGap=-Infinity,worst
 for(const b of data.b){
  for(const p of b.base||[b.p])for(let i=0;i<p.length;i++){
   const a=p[i],q=p[(i+1)%p.length],length=dist(a,q)
   if(length<.05)continue
   const bottom=Math.min(ground(...b.c),ground(...a),ground(...q))-1.4
   for(let l=0;l<=length;l+=.25){
    const t=l/length,y=ground(a[0]+t*(q[0]-a[0]),a[1]+t*(q[1]-a[1]))
    const foot=b.base?ground(...a)*(1-t)+ground(...q)*t-1:bottom
    if(foot-y>maxGap){maxGap=foot-y;worst=b.id}
   }
  }
 }
 for(const [x,z,k,size] of data.t){
  const y=ground(x,z),scale=size/102
  const gap=k==4?.35-.68*scale:2.7*scale-.2-5.7*scale/2
  assert.ok(Number.isFinite(y)&&gap<=.1)
 }
 console.log('Största positiva glapp under husvägg',Math.max(0,maxGap))
 assert.ok(maxGap<=.1,'Glapp vid '+worst)
})
test('Ett garage, husets nordvägg och häcken stoppar spelaren',()=>{
 for(const [x,z] of [[16.46,-5.7],[0,-6.5],[5,-9.6]]){
  sim.place(x,z,0)
  for(let f=0;f<120;f++)sim.tick(1,0,false,false,0)
  assert.ok(sim.z-z<2.1,[x,z,sim.z].join())
 }
})
