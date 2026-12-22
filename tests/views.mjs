import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.LOCAL_CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--disable-dev-shm-usage']})
try{
 const w=+(process.env.W||1920),p=await browser.newPage({viewport:{width:w,height:Math.round(w*9/16)}})
 p.on('console',m=>console.log(m.type(),m.text().slice(-140)));p.on('pageerror',e=>console.log('pageerr',e.message.slice(0,180)))
 await p.goto((process.argv[2]||'http://127.0.0.1:4173/')+'?qa&still',{waitUntil:'domcontentloaded',timeout:75000})
 await p.waitForFunction(()=>window.qa,null,{timeout:135000})
 console.log('READY',await p.evaluate(()=>[window.qa.ready,window.qa.render()]))
 const target='results/'+(process.env.VER||'vyer');fs.mkdirSync(target,{recursive:true})
 const shots=JSON.parse(fs.readFileSync(process.env.SET||'qa/views.json'))
 for(const [name,v] of Object.entries(shots)){
  if(process.env.ONLY&&!process.env.ONLY.split(',').includes(name.substring(0,2)))continue
  const t=Date.now(),data=await p.evaluate(a=>a?window.qa.shot(a):window.qa.startImage(),v)
  fs.writeFileSync(target+'/'+name+'.jpg',Buffer.from(data.split(',')[1],'base64'))
  console.log(name,Date.now()-t,await p.evaluate(()=>window.qa.render()))
 }
}finally{await browser.close()}
