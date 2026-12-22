import type * as T from 'three'
import {createLayer} from './photo-layer'
import {loadGeo} from './geo'
import {errors,makeSession} from './ion-session.mjs'
type Height=(x:number,z:number)=>number
type ImageNames={google:string,ion:string}
type Source=keyof typeof errors
const el=(id:string)=>document.getElementById(id)!
async function read(url:string){
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error()
 return r.json()
}
async function logos(url:(key:string)=>string){
 const manifest:ImageNames=await read(url('credits.json'))
 if(!manifest)throw Error()
 await Promise.all((['google','ion'] as const).map(async id=>{
  if(!/^credits-(google|ion)\.(png|svg)$/.test(manifest[id]))throw Error()
  const img=el('logo-'+id) as HTMLImageElement
  img.src=url(manifest[id])
  await img.decode()
  if(!img.naturalWidth)throw Error()
 }))
}
// Attribution supplied by ion is HTML. Never insert third-party markup into the game.
function attribution(markup:string){
 const fragment=document.createElement('template')
 fragment.innerHTML=markup
 const label=fragment.content.textContent?.trim()||''
 const link=fragment.content.querySelector('a[href]')?.getAttribute('href')
 const parent=el('provider')
 if(!label)return
 const elem=document.createElement('a')
 elem.textContent=label
 if(link&&/^https:\/\//i.test(link)){elem.href=link;elem.target='_blank';elem.rel='noopener noreferrer'}
 parent.append(elem)
}
export async function openPhoto(world:T.Group,camera:T.PerspectiveCamera,renderer:T.WebGLRenderer,
 url:(key:string)=>string,aws:Height,notice:(reason:Source)=>void){
 const config=await read('./ion-runtime.json').catch(()=>null)
 if(!config?.token){notice('missing');return}
 const geo=await loadGeo(url,aws).catch(()=>null)
 if(!geo){notice('geo');return}
 try{await logos(url)}catch{notice('source');return}
 const session=makeSession(location.href)
 let asset:Awaited<ReturnType<typeof session.open>>
 try{asset=await session.open(config.token)}
 catch(e:any){notice(e?.reason||'offline');session.close();return}
 asset.credits.forEach(attribution)
 return createLayer(world,camera,renderer,geo,asset,session,notice,line=>{el('sources').textContent=line})
}
