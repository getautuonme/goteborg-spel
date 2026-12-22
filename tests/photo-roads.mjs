// Reuse the locked road bot byte-for-byte. Only supply the Google collision layer
// to the test instance. This process exits after the run and reads no web data.
import fs from 'node:fs'
import {Sim} from '../src/sim.ts'
import {photoBlocks} from '../src/photo-physics.ts'
import assert from 'node:assert/strict'
const refresh=Sim.prototype.refresh
let checked=false
Sim.prototype.refresh=function(){
 if(!this.photoColliders){
  assert.ok(Array.isArray(this.data.osmTrees)&&this.data.osmTrees.length<this.data.t.length)
  this.photoColliders=photoBlocks(this.data)
  checked=true
 }
 return refresh.call(this)
}
const original=fs.readFileSync('results/road-runs.json')
try{
 await import('./roads.mjs')
 assert.ok(checked)
 const report=fs.readFileSync('results/road-runs.json')
 fs.writeFileSync('results/photo-roads.json',report)
 const runs=JSON.parse(report)
 assert.equal(runs.length,JSON.parse(original).length)
 assert.ok(runs.every(r=>r.pass))
}finally{
 fs.writeFileSync('results/road-runs.json',original)
 Sim.prototype.refresh=refresh
}
