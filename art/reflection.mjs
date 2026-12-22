import {chromium} from 'playwright'
import fs from 'node:fs'
const browser=await chromium.launch({executablePath:process.env.LOCAL_CHROME,args:['--no-sandbox','--enable-unsafe-swiftshader','--disable-dev-shm-usage']})
try{
 const page=await browser.newPage({viewport:{width:512,height:288}})
 page.on('pageerror',e=>console.log('Page error',e.message.slice(0,300)))
 page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,500))})
 await page.goto((process.argv[2]||'http://localhost:4173/')+'?qa&still',{waitUntil:'domcontentloaded'})
 await page.waitForFunction(()=>window.qa,null,{timeout:90000})
 for(const [name,x,z,h] of [['entrance',4.72,-4.96,1.61],['drive',16.4,-7.42,1.2]]){
  if(process.env.PROBE&&process.env.PROBE!==name)continue
  const url=await page.evaluate(a=>window.qa.reflection(...a),[x,z,h])
  if(!url.startsWith('data:image/webp'))throw Error('Fel bildformat')
  fs.writeFileSync('public/bleks/'+name+'.webp',Buffer.from(url.split(',')[1],'base64'));console.log(name)
 }
}finally{await browser.close()}
