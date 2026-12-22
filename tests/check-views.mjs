/** One page, one game, at most one live session. No tile extraction or network recording. */
import {chromium} from 'playwright'
import {streamReport} from './stream-report.mjs'
import {endpoint,pages} from '../src/ion-session.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const live=process.argv.includes('--live')
if(live&&process.env.URL!==pages)throw Error('Kontrollera Pages-adressen')
const target=live?pages+'?qa&live':'http://127.0.0.1:4173/?qa&low'
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const folder=live?'results/live':'results/reserv'
fs.mkdirSync(folder,{recursive:true})
try{
 const page=await browser.newPage({viewport:{width:1600,height:900}})
 let ion=0,roots=0,success=false,pageErrors=0,referrer=false
 page.on('pageerror',()=>pageErrors++)
 page.on('console',m=>{if(m.type()==='error')pageErrors++})
 const report=streamReport()
 if(live)page.on('requestfailed',req=>{
  if(req.method()==='GET')report.observe(req.url(),0)
 })
 page.on('response',res=>{
  if(live&&res.request().method()==='GET')report.observe(res.url(),res.status())
  if(res.url()===endpoint&&res.request().method()==='GET'){
   success=res.ok()
   referrer=res.request().headers().referer===pages
  }
 })
 await page.route('**/*',route=>{
  const req=route.request(),u=new URL(req.url())
  if(req.method()==='GET'){
   if(req.url()===endpoint&&++ion>Number(live))return route.abort()
   if(u.hostname==='tile.googleapis.com'&&u.pathname.endsWith('/root.json')&&++roots>Number(live))return route.abort()
  }
  return route.continue()
 })
 await page.goto(target,{waitUntil:'domcontentloaded',timeout:90000})
 await page.waitForFunction(()=>window.stepE,null,{timeout:150000})
 const state=()=>page.evaluate(()=>window.stepE.read())
 const gpu=await page.evaluate(()=>{
  const gl=document.querySelector('#stage canvas').getContext('webgl2')
  const ext=gl?.getExtension('WEBGL_debug_renderer_info')
  return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):''
 })
 if(!live)fs.writeFileSync('results/renderer.json',JSON.stringify({renderer:gpu||''}))
 if(live){
  try{
   await page.waitForFunction(()=>window.stepE.read().google||document.querySelector('#reason').textContent.startsWith('Reservgrafik'),null,{timeout:140000})
  }finally{
   const sample=await page.evaluate(()=>({
    layer:window.stepE.read().layer,reason:document.querySelector('#reason').textContent
   })).catch(()=>null)
   const summary={...report.snapshot(sample?.layer,sample?.reason),ion,roots,referrer,pageErrors}
   console.log('3D-kontroll',JSON.stringify(summary))
   fs.writeFileSync(folder+'/status.json',JSON.stringify(summary))
  }
  if(!(await state()).google){
   assert.equal(ion,1,'Ingen kontakt med ion')
   assert.fail('Google-läget kunde inte bekräftas. Kontrollera leveransens status.')
  }
  assert.equal(ion,1);assert.ok(success&&referrer,'Svar eller projektadress saknas')
 }else{
  assert.equal(ion,0);assert.equal(roots,0)
  assert.ok(await page.locator('#reason').isVisible())
 }
 async function checkLayer(){
  const s=await state()
  assert.equal(s.google,live);assert.equal(s.own,!live)
  assert.equal(await page.locator('#map').isVisible(),!live)
  assert.equal(await page.locator('#compass').isVisible(),live)
  assert.equal(await page.locator('#credits').isVisible(),live)
  assert.ok(await page.locator('#speed').isVisible())
  if(live){
   assert.ok(s.layer.shown&&s.layer.visible>0)
   assert.ok((await page.locator('#sources').textContent()).trim())
   assert.ok(await page.evaluate(()=>['logo-google','logo-ion','sources'].every(id=>{
    const el=document.getElementById(id),r=el.getBoundingClientRect()
    return r.top>=0&&r.width>0&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&
     (!(el instanceof HTMLImageElement)||el.complete&&el.naturalWidth>0)&&
     el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
   })))
  }
 }
 await checkLayer()
 assert.equal((await state()).id,-1)
 await page.keyboard.press('e')
 await page.waitForFunction(()=>window.stepE.read().id===0,null,{timeout:90000})
 for(const street of [false,true])for(const above of [false,true]){
  await page.evaluate(([street,above])=>window.stepE.place(street,above),[street,above])
  const first=(await state()).frames
  await page.waitForFunction(({first,live})=>{
   const s=window.stepE.read()
   return s.frames>first+2&&(!live||s.layer?.shown&&s.layer.complete)
  },{first,live},{timeout:120000})
  await checkLayer()
  const s=await state()
  if(street)assert.match(s.street,/Bleks/)
  if(!above)assert.ok(Math.abs(s.cameraHeight-5)<.65)
  const name=(street?'Bleks':'Start')+'-'+(above?'ovan':'bil')
  // Capture the visible application with provider logos and attributions intact.
  await page.screenshot({path:folder+'/'+name+'.jpg',type:'jpeg',quality:92})
 }
 await page.evaluate(()=>window.stepE.place(true,false))
 await page.keyboard.press('c')
 assert.equal((await state()).mode,1)
 await page.keyboard.press('m')
 assert.equal(await page.locator('#map').isVisible(),!live)
 await page.keyboard.press('m')
 await page.keyboard.press('Escape')
 if(live){
  const modal=await page.locator('dialog').boundingBox(),bar=await page.locator('#credits').boundingBox()
  assert.ok(modal&&bar&&modal.y+modal.height<=bar.y+1)
 }
 assert.equal(ion,Number(live))
 assert.ok(roots<=Number(live));assert.equal(pageErrors,0)
 console.log('E, kamera, karta och fyra vyer godkända. Antal ion-anrop',ion)
}finally{await browser.close()}
