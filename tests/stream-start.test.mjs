// No network. Exercise the pinned renderer's real download, parser and visibility queues.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Group,PerspectiveCamera,Vector3} from 'three'
import {localFrame} from '../src/geo.ts'
import {createLayer} from '../src/photo-layer.ts'
import {makeSession,endpoint,pages} from '../src/ion-session.mjs'

globalThis.window={location:{href:'https://test.invalid/'}}
globalThis.self=globalThis
const tick=()=>new Promise(resolve=>setImmediate(resolve))
const grid=JSON.parse(readFileSync('data/SWEN17_RH2000-Backatorp.json'))
const {matrix}=localFrame(grid)
const center=new Vector3(14,62,-16).applyMatrix4(matrix.clone().invert()).toArray()
const rootURL='https://tile.googleapis.com/v1/3dtiles/root.json'
function tileset(uri){
 return {asset:{version:'1.0'},geometricError:0,root:{
  boundingVolume:{sphere:[...center,4]},geometricError:0,refine:'REPLACE',
  content:{uri}}}
}
function model(){
 // An entirely synthetic, embedded GLB. No textures or external buffers.
 const json=JSON.stringify({asset:{version:'2.0',copyright:'Syntetisk källa'},
  scenes:[{nodes:[0]}],nodes:[{mesh:0,translation:center}],scene:0,
  meshes:[{primitives:[{attributes:{POSITION:0}}]}],
  accessors:[{componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[1,1,0],bufferView:0}],
  buffers:[{byteLength:36}],bufferViews:[{buffer:0,byteLength:36}]})
 const size=Math.ceil(Buffer.byteLength(json)/4)*4
 const out=Buffer.alloc(28+size+36,32)
 out.write('glTF');out.writeUInt32LE(2,4);out.writeUInt32LE(out.length,8)
 out.writeUInt32LE(size,12);out.write('JSON',16);out.write(json,20)
 out.writeUInt32LE(36,20+size);out.write('BIN\0',24+size)
 new Float32Array(out.buffer,out.byteOffset+28+size,9).set([0,0,0,1,0,0,0,1,0])
 return new Response(out)
}
async function run(t,{depth=6,step=2000,fail=0}={}){
 let now=0,queue=new Map(),n=0,ion=0,roots=0,subtrees=0,models=0,credit='',reason=''
 t.mock.method(performance,'now',()=>now)
 t.mock.method(globalThis,'fetch',()=>assert.fail('Offlineprov får inte använda fetch'))
 globalThis.requestAnimationFrame=f=>{queue.set(++n,f);return n}
 globalThis.cancelAnimationFrame=id=>queue.delete(id)
 function nextFrame(){
  const batch=queue;queue=new Map()
  for(const f of batch.values())f(now)
 }
 const session=makeSession(pages,async input=>{
  if(input===endpoint){
   ion++
   return Response.json({externalType:'3DTILES',options:{url:rootURL+'?key=mock'}})
  }
  const u=new URL(input)
  if(u.pathname.endsWith('/root.json')){
   roots++
   return Response.json(tileset('part0.json?session=fixture'))
  }
  if(u.searchParams.get('session')!=='fixture')throw Error('Session saknas')
  if(u.pathname.endsWith('.json')){
   subtrees++
   return Response.json(tileset(subtrees<depth?'part'+subtrees+'.json':'end.glb'))
  }
  models++
  return fail?new Response(null,{status:fail}):model()
 })
 const asset=await session.open('fixture')
 const camera=new PerspectiveCamera(61,16/9,.065,1000)
 camera.position.set(14,62,-8)
 const layer=createLayer(new Group(),camera,{getSize:v=>v.set(1600,900)},
   {matrix:matrix.clone(),source:'Test',ground:()=>62},asset,session,
   value=>reason=value,value=>credit=value)
 try{
  for(;now<=110000;now+=step){
   nextFrame()
   layer.update(1)
   await tick()
   if(reason||layer.stats().shown)break
  }
  return {ion,roots,subtrees,models,credit,reason,now,stats:layer.stats()}
 }finally{
  layer.close()
  // The renderer shares scheduling queues across scenes. Complete cancellation
  // callbacks before replacing the simulated frame clock for the next case.
  await tick()
  for(let i=0;i<10&&queue.size;i++){nextFrame();await tick()}
  assert.equal(queue.size,0)
 }
}
test('E16. Långsam aktiv laddning når en synlig modell i en enda session',async t=>{
 const out=await run(t)
 assert.equal(out.reason,'')
 t.diagnostic('Simulerad tid till synlig modell i ms: '+out.now)
 assert.equal(out.stats.manifests,7)
 assert.equal(out.stats.models,1)
 assert.ok(out.now>35000&&out.now<=90000)
 assert.ok(out.stats.shown&&out.stats.visible===1)
 assert.equal(out.credit,'Syntetisk källa')
 assert.deepEqual([out.ion,out.roots,out.subtrees,out.models],[1,1,6,1])
})

test('E17. Aktiv laddning har ett fast slut även om fler delkartor blir klara',async t=>{
 const out=await run(t,{depth:100})
 assert.equal(out.reason,'timeout')
 assert.equal(out.now,90000)
 assert.ok(out.subtrees>6&&!out.stats.shown&&!out.stats.complete)
 assert.deepEqual([out.ion,out.roots,out.models],[1,1,0])
})
for(const [fail,expected] of [[204,'area'],[404,'area'],[403,'denied'],[429,'quota'],[503,'offline']]){
 test('E18. Modellsvar '+fail+' avslutar utan nytt försök',async t=>{
  const out=await run(t,{depth:1,step:100,fail})
  assert.equal(out.reason,expected)
  assert.ok(!out.stats.shown&&!out.stats.complete)
  assert.deepEqual([out.ion,out.roots,out.subtrees,out.models],[1,1,1,1])
 })
}
test('E19. Ingen förlängning vid stillestånd, saknad källa eller terminalt fel',async()=>{
 const {streamState}=await import('../src/ion-state.mjs')
 const stalled=streamState(),missing=streamState(),denied=streamState()
 for(const s of [stalled,missing,denied])assert.equal(s.frame(0,false,false),'loading')
 stalled.progress(9000)
 for(let now=10000;now<=44000;now+=1000)assert.equal(stalled.frame(now,false,false),'loading')
 assert.equal(stalled.frame(44001,false,false),'timeout')
 stalled.progress(45000)
 assert.equal(stalled.frame(46000,true,true),'timeout')
 missing.progress(33000)
 assert.equal(missing.frame(35001,true,false),'source')
 denied.fail('denied')
 denied.progress(20)
 assert.equal(denied.frame(30,true,true),'denied')
})
test('E20. Felaktigt rotmanifest är inte ett täckningsbesked',async()=>{
 for(const body of ['{','{}','{"root":[]}','{"root":null}']){
  let calls=0
  const session=makeSession(pages,async u=>{
   calls++
   if(u===endpoint)return Response.json({externalType:'3DTILES',options:{url:rootURL+'?key=mock'}})
   return new Response(body)
  })
  const asset=await session.open('fixture')
  await assert.rejects(asset.read(asset.url),{reason:'manifest'})
  await assert.rejects(asset.read(asset.url),{reason:'expired'})
  assert.equal(calls,2)
  session.close()
 }
})
test('E21. Protokollet innehåller enbart tillåtna koder, antal och tid',async()=>{
 const {streamReport}=await import('./stream-report.mjs')
 const {errors}=await import('../src/ion-session.mjs')
 const r=streamReport()
 r.observe(endpoint,200)
 r.observe(rootURL+'?key=mock',200)
 r.observe('https://tile.googleapis.com/private.glb?session=fixture',404)
 r.observe('https://tile.googleapis.com/private2.glb?session=fixture',404)
 r.observe('https://tile.googleapis.com/partial',0)
 r.observe('https://other.invalid/',501)
 r.observe(endpoint,'arbitrary')
 const summary=r.snapshot({updates:7,elapsedMs:42100,manifests:2,models:1,visible:0,url:rootURL},'Reservgrafik · '+errors.timeout)
 assert.deepEqual(summary,{http:{ion:{200:1},root:{200:1},tiles:{404:2,0:1}},
  reason:'timeout',updates:7,elapsedMs:42100,manifests:2,models:1,visible:0})
 assert.doesNotMatch(JSON.stringify(r.snapshot({updates:'private'},'private')),/mock|private|https|fixture|session/)
})
