// Keep the historical release test intact. Its two speed assertions apply on hardware only.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
const read=path=>JSON.parse(fs.readFileSync(path))
export function canMeasure(renderer){
 return !!renderer&&!/swiftshader|software|llvmpipe|lavapipe|softpipe|warp|basic render|virtualbox|parallels|virtual gpu|vmware/i.test(renderer)
   &&/apple (gpu|[am]\d)|intel|nvidia|radeon|adreno|mali|geforce|amd /i.test(renderer)
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const {renderer}=read('results/renderer.json')
 if(canMeasure(renderer))await import('./release.mjs')
 else{
  assert.deepEqual(read('results/metrics.json').errors,[])
  const runs=read('results/road-runs.json')
  assert.ok(runs.length&&runs.every(r=>r.pass),'Alla vägar måste vara provkörda')
  console.log('Ingen verifierad GPU. Funktioner kontrollerade. Tid och FPS undantagna.')
 }
}
