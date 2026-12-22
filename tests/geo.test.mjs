import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Vector3} from 'three'
import {east,north,undulation,localFrame,cityHeight} from '../src/geo.ts'

const g=JSON.parse(readFileSync('data/SWEN17_RH2000-Backatorp.json'))
test('E12. SWEN17_RH2000 och ECEF vid origo och fyra OSM-hörn',()=>{
 const {matrix,N,correction}=localFrame(g)
 assert.ok(Math.abs(N-35.70515)<.0001)
 assert.ok(Math.abs(matrix.determinant()-1)<1e-9)
 for(const [lon,lat,x,z] of [[11.9691502,57.7575361,0,0],
  [11.956,57.7525,-783.22,560.45],[11.979,57.7525,586.20,561.11],
  [11.979,57.767,586.71,-1053.80],[11.956,57.767,-782.17,-1054.46]]){
  const h=64+undulation(g,lon,lat),p=lat*Math.PI/180,l=lon*Math.PI/180
  const ecc=0.00669437999014,r=6378137/Math.sqrt(1-ecc*Math.sin(p)**2)
  const local=new Vector3((r+h)*Math.cos(p)*Math.cos(l),(r+h)*Math.cos(p)*Math.sin(l),
   ((1-ecc)*r+h)*Math.sin(p)).applyMatrix4(matrix)
  assert.ok(Math.hypot(local.x-x,local.z-z)<.04)
  assert.ok(Math.abs(local.y-64-correction(x,z))<.001)
 }
})
test('E13. RH 2000 med 0,5 m pixlar, AWS vid hål eller utanför',()=>{
 const data=new Int16Array([5000,6000,7000,8000])
 const h=cityHeight({width:2,height:2,west:east-.5,north:north+.5},data,()=>39)
 assert.equal(h(0,0),65)
 assert.equal(h(-.25,-.25),50)
 assert.equal(h(15,0),39)
 data[1]=-32768
 assert.equal(h(0,0),39)
})
