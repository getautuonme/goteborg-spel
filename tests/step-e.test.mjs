import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {makeSession,creditLine,onPages,pages,endpoint,reason} from '../src/ion-session.mjs'
import {compass,errorTargets,streamState} from '../src/ion-state.mjs'
import {checkFiles,checkSource} from '../scripts/check-source.mjs'
const result=(body,status=200)=>Response.json(body,{status})
const provider='https://tile.googleapis.com'
const mock={externalType:'3DTILES',options:{url:provider+'/v1/3dtiles/root.json?key=mock'},attributions:[]}

test('E1. Källkod utan incheckad nyckel eller kartbitar',()=>{
 assert.ok(checkSource(process.env.CESIUM_ION_TOKEN)>0)
 assert.throws(()=>checkFiles(['src/ion-session.mjs'],'makeSession'),/Nyckel/)
})
test('E2. Inga service workers, ingen lagring eller förhandsladdning av kartbitar',()=>{
 for(const f of ['index.html',...fs.readdirSync('src').filter(x=>/\.[mtj]+s$/.test(x)).map(x=>'src/'+x)]){
  const src=fs.readFileSync(f,'utf8')
  assert.doesNotMatch(src,/serviceWorker|caches\s*\.|indexedDB|rel=["']prefetch|\.preload\s*\(/)
  if(/photo|ion-/.test(f))assert.doesNotMatch(src,/localStorage|sessionStorage|\.toDataURL|raycast|getBounding|getHeight|readPixels|\.geometry\b/)
 }
 const code=fs.readFileSync('src/photo-layer.ts','utf8')
 for(const flag of ['loadSiblings=false','loadAncestors=false','lruCache.minSize=0','lruCache.minBytesSize=0','toneMapped:false','fog:false'])assert.ok(code.includes(flag))
})
test('E3. Ingen förfrågan utan nyckel, på lokal dator eller fel domän',async()=>{
 let calls=0
 for(const href of ['http://localhost:4173/', 'file:///tmp/a.html','https://getautuonme.github.io/','https://getautuonme.github.io.evil.example/goteborg-spel/']){
  assert.equal(onPages(href),false)
  await assert.rejects(makeSession(href,()=>calls++).open('fixture'),{reason:'local'})
 }
 await assert.rejects(makeSession(pages,()=>calls++).open(''),{reason:'missing'})
 assert.equal(calls,0)
})
test('E4. Ett anrop för asset 2275207, ett rotanrop, återanvänd session och ingen cache',async()=>{
 const requests=[]
 const game=makeSession(pages+'?qa&live',async(u,opts)=>{
  requests.push([new URL(u),opts])
  if(u===endpoint)return result(mock)
  if(u.pathname.endsWith('root.json'))return result({root:{children:[{content:{uri:'child.json?session=fixture'}}]}})
  return result({})
 })
 const [a,b]=await Promise.all([game.open('fixture'),game.open('fixture')])
 assert.equal(a,b)
 assert.equal(requests.length,1)
 assert.equal(endpoint,'https://api.cesium.com/v1/assets/2275207/endpoint')
 assert.equal(requests[0][1].referrer,pages)
 assert.equal(requests[0][1].headers.Authorization,'Bearer fixture')
 assert.ok(!a.url.includes('key='))
 await a.read(a.url)
 await a.read(provider+'/child.json')
 await b.read(provider+'/other.json')
 assert.equal(requests.length,4)
 for(const [url,opts] of requests){
  assert.equal(opts.cache,'no-store')
  assert.equal(opts.redirect,'error')
  if(url.origin===provider){
   assert.equal(opts.headers.Authorization,undefined)
   assert.equal(url.searchParams.get('key'),'mock')
   if(!url.pathname.endsWith('root.json'))assert.equal(url.searchParams.get('session'),'fixture')
  }
 }
 await assert.rejects(a.read(a.url),{reason:'expired'})
 await assert.rejects(a.read('https://example.org/other.json'),{reason:'denied'})
 assert.equal(requests.length,4);game.close()
})
test('E5. Separat ion-biljett till rätt värd, ingen vidarebefordran',async()=>{
 const calls=[]
 const s=makeSession(pages,async (url,opts)=>{
  calls.push([url,opts])
  if(url===endpoint)return result({url:'https://assets.cesium.com/2275207/tileset.json?v=4',accessToken:'temporary'})
  return result({root:{}})
 })
 const asset=await s.open('fixture')
 await asset.read(asset.url)
 assert.equal(calls[1][1].headers.Authorization,'Bearer temporary')
 await assert.rejects(asset.read('https://example.org/item'),{reason:'denied'})
 assert.equal(calls.length,2)
 s.close()
})
test('E6. Kvot, nekad åtkomst, inget innehåll eller avbrott ger reserv utan omstart',async()=>{
 for(const [code,key] of [[401,'denied'],[403,'denied'],[404,'area'],[429,'quota'],[503,'offline']]){
  let n=0
  const s=makeSession(pages,async()=>{n++;return result({},code)})
  assert.equal(reason(code),key)
  await assert.rejects(s.open('fixture'),{reason:key})
  await assert.rejects(s.open('fixture'),{reason:key})
  assert.equal(n,1)
 }
 const s=streamState()
 assert.equal(s.frame(0,false,false),'loading')
 assert.equal(s.frame(100,true,true),'google')
 assert.equal(s.frame(200,false,false),'loading')
 assert.equal(s.frame(7300,false,false),'area')
 assert.equal(s.frame(7400,true,true),'area')
 const empty=streamState()
 empty.frame(0,true,false)
 assert.equal(empty.frame(35001,true,false),'source')
 const down=streamState()
 down.fail('quota');assert.equal(down.frame(0,true,true),'quota')
})
test('E7. Synliga källtexter, vanligast först och utan dubbletter',()=>{
 assert.equal(creditLine(['A;B; C','C;B','C; ']),'C; B; A')
 assert.equal(creditLine(['',' ']),'')
})
test('E8. Riktning, högre detaljnivå och separata grafiklager',()=>{
 assert.deepEqual([Math.PI,Math.PI/2,0,-Math.PI/2].map(compass),['N 000°','O 090°','S 180°','V 270°'])
 assert.ok(errorTargets[0]>errorTargets[1]&&errorTargets[1]>errorTargets[2])
 const main=fs.readFileSync('src/main.ts','utf8')
 for(const x of ['local.visible=!show','new District(raw,aws,local','local.add(art.house)','world.add(hero.g','if(qa&&!live)','s.photoColliders=show?'])assert.ok(main.includes(x))
})
test('E9. Endast verifierad hårdvara mäter publiceringsgränsen',async()=>{
 const {canMeasure}=await import('./release-e.mjs')
 for(const x of ['','WebKit WebGL','ANGLE (Google, Vulkan SwiftShader Device)','llvmpipe','Microsoft Basic Render Driver'])assert.equal(canMeasure(x),false)
 for(const x of ['ANGLE (Apple, ANGLE Metal Renderer: Apple M3)','NVIDIA GeForce RTX 4080'])assert.equal(canMeasure(x),true)
})
