import {chromium} from 'playwright'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const target=process.argv[2]||'http://127.0.0.1:4173/'
const opts=process.env.LOCAL_CHROME?{executablePath:process.env.LOCAL_CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage'] }:{args:['--enable-unsafe-swiftshader']}
const browser=await chromium.launch(opts)
const shots={
 '01-Starthuset':[-3.1,-17.4,4.1,-.4,-4.5,1.45],
 '02-Infarten':[22,-15,2.3,14,-6,1.3],
 '03-Slingan':[-18,9,2.6,-14,44,1.7],
 '04-Batsman-Gras':[-27,-47,2,-10,-106,1.7],
 '05-Plockerotegatan':[-80,20,2.5,-100,-42,2.4],
 '06-Backatorpsskolan':[105,-369,4.2,93,-363,1.85],
 '07-Radhus':[4,-173,5,21,-199,2],
 '08-Skogsstig':[-573.61,-247.5,1.9,-588.33,-269.7,1.32],
 '09-Skalltorpsvagen':[-428,284,2.65,-479,311,2],
 '10-Backatorp':[18,74,133,0,-10,1]
}
fs.mkdirSync('results',{recursive:true})
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1152,height:680}})
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('request',req=>{if(/overpass|api.openstreetmap|amazonaws/.test(req.url().slice(0,200)))errors.push('Runtime map request')})
 await page.goto(target+'?qa'+(process.env.LOW?'&low':''),{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.qa,null,{timeout:60000})
 console.log('ready',await page.evaluate(()=>window.qa.ready))
 if(!process.env.PHOTOS){
  const before=await page.evaluate(()=>[window.qa.stats().frames,performance.now()])
  await page.keyboard.press('e')
  await page.waitForFunction(()=>window.qa.s.id===0,null,{timeout:60000})
  await page.keyboard.down('w')
  await page.waitForFunction(()=>window.qa.s.z<-9.4,null,{timeout:60000})
  await page.keyboard.up('w')
  await page.keyboard.press('c')
  assert.equal(await page.evaluate(()=>window.qa.stats().mode),1)
  await page.keyboard.press('Escape')
  assert.ok(await page.locator('#menu').isVisible())
  await page.keyboard.press('Escape')
  assert.ok(!await page.locator('#menu').isVisible())
  await page.keyboard.press('m')
  assert.ok(await page.locator('body.large').count())
  await page.keyboard.press('m')
  await page.keyboard.press('Escape')
  const after=await page.evaluate(()=>[window.qa.stats().frames,performance.now()])
  const result={ms:await page.evaluate(()=>window.qa.ready),fps:1000*(after[0]-before[0])/(after[1]-before[1]),errors}
  console.log(result);fs.writeFileSync(process.env.LOW?'results/low.json':'results/metrics.json',JSON.stringify(result))
 }
 for(const [name,a] of Object.entries(shots)){
  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(name.slice(0,2)))continue
  const jpeg=await page.evaluate(a=>window.qa.shot(a),a)
  fs.writeFileSync('results/'+name+'.jpg',Buffer.from(jpeg.split(',')[1],'base64'));console.log(name)
 }
 assert.deepEqual(errors,[])
}finally{console.log('Errors',errors);await browser.close()}
