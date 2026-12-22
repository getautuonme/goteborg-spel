import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync as read,readdirSync} from 'node:fs'
const json=p=>JSON.parse(read(p))
test('Husregistret bär alla originalpolygoner, källa och säkerhet',()=>{
 const rows=json('hus.json'),terrain=json('public/world/map.json'),book=json('public/world/hus.json')
 assert.equal(rows.length,terrain.b.length)
 const byId=new Map(rows.map(h=>[h.osm,h]))
 for(const b of terrain.b){
  const record=byId.get(b.id)
  assert.deepEqual(record.grund.värde,b.p)
  for(const key of ['adress','hustyp','våningar','tak','fasad','färg','fönster','dörr','garage','tomt','foton','skanning']){
   assert.ok(['känd','antagen'].includes(record[key].status));assert.ok(record[key].källa)
  }
  assert.equal(book.hus[b.id].fasad,record.fasad.värde)
 }
 const start=byId.get(1412627475)
 assert.equal(start.färg.värde,'ljust gulbrun')
 assert.equal(start.våningar.värde,1)
 assert.match(start.dörr.värde,/vitt räcke/)
})
test('Blender GLB och KTX2 i rätt format och upplösning',()=>{
 const path='public/bleks/'
 for(const name of ['details','motion','home','flora']){
  const data=read(path+name+'.glb')
  assert.equal(data.toString('ascii',0,4),'glTF')
  const info=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString())
  assert.match(info.asset.generator,/Blender/)
  if(name==='home')assert.ok(info.meshes.some(m=>'TEXCOORD_1' in m.primitives[0].attributes))
 }
 const maps=readdirSync(path).filter(f=>f.endsWith('.ktx2'))
 assert.ok(maps.length>=25)
 for(const f of maps){
  const bytes=read(path+f)
  assert.equal(bytes.readUInt32LE(20),2048,f);assert.equal(bytes.readUInt32LE(24),2048,f)
 }
 for(const name of ['Hedge','Spruce','Birch','Rowan','Pine','Shrub'])assert.ok(read(path+name+'.png').length>10000)
 assert.ok(read(path+'sky.hdr').length>100000)
})
test('Fem detaljvyer och tjugo fasta vyer på 1,63 meter',()=>{
 const points=Object.values(json('qa/views.json'))
 assert.equal(Object.keys(json('qa/home.json')).length,5)
 assert.equal(new Set(points.map(p=>p.slice(0,2).join())).size,20)
 for(const v of points){assert.equal(v[2],1.63);assert.ok(v.every(Number.isFinite))}
})
test('Alla sexton terrängrutor har vägkanter och skogen har blad- och barrprofiler',()=>{
 for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){
  const data=read('public/world/edge_'+i+'_'+j+'.png')
  assert.equal(data.toString('ascii',1,4),'PNG')
  assert.ok([2,2000].includes(data.readUInt32BE(16)))
 }
 for(const kind of ['Bough','Needles']){
  const data=read('public/bleks/'+kind+'.png')
  assert.equal(data.readUInt32BE(16),512)
  assert.equal(data[25],6)
 }
})
test('Takpannor ligger på varje verkligt takfall och högst 36 mm över ytan',async()=>{
 const {cover}=await import('../src/tiles.ts')
 const buildings=json('public/world/map.json').b
 let samples=0
 for(const b of buildings){
  const [x,z]=b.c
  const slope=([a,c])=>2.4+.19*(a-x)-.37*(c-z)
  const a=b.p[0],q=b.p[1],r=[x,z]
  const face=[a,q,r].map(([x,z])=>[x,slope([x,z]),z])
  const original=structuredClone(face)
  const cross=([ax,az],[bx,bz],[cx,cz])=>(bx-ax)*(cz-az)-(bz-az)*(cx-ax)
  const area=cross(a,q,r)
  if(Math.abs(area)<1e-6)continue
  cover(face,.8,.6,(...triangle)=>{
   for(const [u,h,v] of triangle){
    const p=[u,v],rise=h-slope(p)
    assert.ok(rise>=-1e-7&&rise<=.0360001)
    for(const [s,t] of [[a,q],[q,r],[r,a]])assert.ok(cross(s,t,p)/area>=-1e-6)
    samples++
   }
  })
  assert.deepEqual(face,original)
 }
 assert.ok(samples>10000)
})
test('Portar med känd anslutning sitter på infartens slutpunkt',()=>{
 const d=json('public/world/map.json'),book=json('public/world/hus.json')
 const roads=new Map(d.r.map(r=>[r.id,r]))
 let count=0
 for(const b of d.b)for(const [x,z,dx,dz,width,id] of book.hus[b.id].portar){
  assert.ok(width>2&&Math.hypot(dx,dz)>2)
  if(!id)continue
  const r=roads.get(id)
  assert.ok(r.drive&&[r.p[0],r.p.at(-1)].some(([a,c])=>a===x&&c===z))
  assert.ok(b.p.some(([a,c])=>a===x&&c===z))
  count++
 }
 assert.ok(count>=78)
 assert.deepEqual(book.hus[202351679].portar[0].slice(0,2),[-310.87,-364.48])
})
