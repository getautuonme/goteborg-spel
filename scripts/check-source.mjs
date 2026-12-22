import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {pathToFileURL} from 'node:url'

export function inventory(dir,source=false){
 const files=[]
 function visit(base){
  for(const item of fs.readdirSync(base,{withFileTypes:true})){
   if(source&&['.git','node_modules','dist','results','.cache','__pycache__'].includes(item.name))continue
   const file=path.join(base,item.name)
   if(item.isSymbolicLink())throw Error('Symbolisk länk i underlaget')
   if(item.isDirectory()){visit(file);continue}
   if(item.isFile())files.push(file)
  }
 }
 visit(dir)
 return files
}
export function checkFiles(files,secret='',site=false){
 let total=0
 for(const file of files){
  const size=fs.statSync(file).size
  if(size>100_000_000)throw Error('En fil är över 100 MB')
  total+=size
  if(/(^|\/)(sw|service[-.]?worker)\.[cm]?[jt]s$|\.(b3dm|i3dm|cmpt|pnts|3dtiles|subtree|3tz)$|(^|\/)tileset\.json$/i.test(file))
   throw Error('Kartfil eller service worker ingår i underlaget')
  if(!site&&/(^|\/)(\.env(\..*)?|ion-runtime\.json)$/.test(file))throw Error('Lokal konfiguration i källträdet')
  const data=fs.readFileSync(file)
  if(secret&&data.includes(secret))throw Error('Nyckel hittades före publiceringssteget')
  if(!site&&!data.includes(0)&&/eyJ[A-Za-z0-9_-]{12,}\.eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{12,}/.test(data.toString()))throw Error('Misstänkt nyckel i källträdet')
 }
 if(site&&total>=1_000_000_000)throw Error('Bygget är minst 1 GB')
 return total
}
export function checkSource(secret=''){
 const files=fs.existsSync('.git')?execFileSync('git',['ls-files','-z','--cached','--others','--exclude-standard'],{encoding:'utf8'}).split('\0').filter(Boolean):inventory('.',true)
 return checkFiles(files,secret)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const secret=process.env.CESIUM_ION_TOKEN?.trim()||''
 console.log('Källträdet godkänt, byte',checkSource(secret))
 if(process.argv.includes('--stage')){
  // This is the last build step. Neither the bundler nor an offline export ever sees the credential.
  if(process.env.GITHUB_ACTIONS!=='true'||process.env.GITHUB_REPOSITORY!=='getautuonme/goteborg-spel'||process.env.GITHUB_REF!=='refs/heads/main')throw Error('Fel publiceringsmål')
  const files=inventory('dist')
  if(files.some(f=>f.endsWith('.map')||f.includes('/scans/')))throw Error('Privata detaljer eller källkartor i bygget')
  const size=checkFiles(files,secret,true)
  const config=JSON.stringify({token:secret})
  if(size+Buffer.byteLength(config)>=1_000_000_000)throw Error('För stor webbplats')
  fs.writeFileSync('dist/ion-runtime.json',config,{flag:'wx'})
  console.log('Kontrollerad sidstorlek i byte',size+Buffer.byteLength(config))
 }
}
