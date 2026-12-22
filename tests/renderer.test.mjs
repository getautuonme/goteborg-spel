import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createLayer} from '../src/photo-layer.ts'

// Real renderer, entirely synthetic in-memory transport. No WebGL benchmark.
globalThis.window={location:{href:'https://test.invalid/'}}
globalThis.self=globalThis
globalThis.requestAnimationFrame=f=>setImmediate(f)
globalThis.cancelAnimationFrame=id=>clearImmediate(id)
function setup(failAt,empty=false){
 let requests=0,credits='',reason='',closed=false
 const root={asset:{version:'1.0'},geometricError:0,root:{
  boundingVolume:{sphere:[0,0,-5,4]},geometricError:0,refine:'REPLACE',content:{uri:'test.gltf'}}}
 const asset={url:'https://test.invalid/root.json',read:async url=>{
  requests++
  if(failAt===requests)throw Object.assign(Error(),{reason:'quota'})
  if(new URL(url).pathname==='/root.json')return root
  return Response.json({asset:{version:'2.0',copyright:'Syntetisk A; Syntetisk B'},scenes:[{nodes:empty?[]:[0]}],nodes:[{mesh:0}],scene:0,
   meshes:[{primitives:[{attributes:{POSITION:0}}]}],
   accessors:[{componentType:5126,count:3,type:'VEC3',min:[0,0,0],max:[0,0,0]}]})
 }}
 const world=new T.Group(),cam=new T.PerspectiveCamera(61,1,.065,1000)
 const layer=createLayer(world,cam,{getSize:v=>v.set(400,400)},
  {matrix:new T.Matrix4(),ground:()=>0,source:'Test'},asset,{close(){closed=true}},
  value=>reason=value,value=>credits=value)
 return {world,layer,read:()=>({requests,credits,reason,closed})}
}
test('E10. Verklig 3d-tiles-renderer, syntetisk scen, synliga källor och avslut',async()=>{
 const {world,layer,read}=setup()
 try{
  for(let i=0;i<100&&!layer.update(i%3);i++)await new Promise(resolve=>setImmediate(resolve))
  assert.equal(read().reason,'')
  assert.equal(read().requests,2)
  assert.ok(layer.stats().shown)
  assert.equal(read().credits,'Syntetisk A; Syntetisk B')
  for(const q of [0,2,1])assert.ok(layer.update(q))
  assert.equal(read().requests,2)
 }finally{layer.close()}
 assert.equal(world.children.length,0);assert.ok(read().closed)
})
test('E11. Rotfel och avbruten detaljhämtning stänger strömmen utan nya anrop',async t=>{
 const errors=t.mock.method(console,'error')
 for(const n of [1,2]){
  const {layer,read}=setup(n)
  for(let i=0;i<50&&!read().closed;i++){layer.update(1);await new Promise(resolve=>setImmediate(resolve))}
  assert.equal(read().reason,'quota')
  assert.equal(read().requests,n)
  assert.equal(layer.update(2),false)
  assert.equal(read().closed,true)
 }
 assert.equal(errors.mock.callCount(),0)
})
test('E14. En tom scen med källtext räcker inte för att dölja reservgrafiken',async()=>{
 const {layer,read}=setup(0,true)
 try{
  for(let i=0;i<20;i++){
   assert.equal(layer.update(1),false)
   await new Promise(resolve=>setImmediate(resolve))
  }
  assert.equal(read().requests,2)
  assert.equal(read().credits,'')
 }finally{layer.close()}
})
