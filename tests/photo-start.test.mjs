import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import R from '@dimforge/rapier3d-compat'
import {Sim,start,dist,homeCar,heightMap} from '../src/sim.ts'
import {photoBlocks} from '../src/photo-physics.ts'

test('E15. Första E med OSM-block, inga påhittade träd eller extrabilar i 3D',async()=>{
 await R.init()
 const data=JSON.parse(readFileSync('public/world/map.json'))
 const H=heightMap(new Int16Array(Uint8Array.from(readFileSync('public/world/ground.bin')).buffer))
 const s=new Sim(data,H)
 try{
  assert.ok(data.osmTrees.length>0&&data.osmTrees.length<data.t.length)
  assert.ok(dist(start,homeCar)<=10)
  s.photoColliders=photoBlocks(data)
  s.cell='';s.refresh()
  assert.ok(s.toggle())
  assert.equal(s.id,0)
  for(let i=0;i<55;i++)s.tick(1,0,false,false,0)
  assert.ok(s.z<-9.4)
  s.place(...s.cars[1])
  assert.equal(s.near,-1)
  s.photoColliders=null
  assert.equal(s.near,1)
 }finally{s.world.free()}
})
