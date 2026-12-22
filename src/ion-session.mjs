// One web session per game. No storage or background requests.
export const pages='https://getautuonme.github.io/goteborg-spel/'
export const endpoint='https://api.cesium.com/v1/assets/2275207/endpoint'
export const errors={
 local:'3D är bara tillgängligt på spelsidan.',
 missing:'Cesium-nyckel saknas.',
 quota:'Månadens 3D-kvot är slut.',
 denied:'Cesium nekade åtkomst.',
 offline:'3D-tjänsten svarar inte.',
 expired:'3D-sessionen har gått ut.',
 area:'3D-vyn är inte tillgänglig här.',
 timeout:'3D-laddningen tog för lång tid.',
 manifest:'Ogiltig startfil för 3D.',
 decode:'3D-innehållet kunde inte läsas.',
 geo:'Höjdunderlag saknas.',
 source:'Källuppgifter för 3D saknas.'
}
export function onPages(href){
 const u=new URL(href)
 return u.origin+u.pathname===pages||u.origin+u.pathname===pages+'index.html'
}
export function reason(status){
 if(status===429)return 'quota'
 if(status===401||status===403)return 'denied'
 if(status===400||status===410)return 'expired'
 if(status===404||status===204)return 'area'
 return 'offline'
}
export function creditLine(values){
 const counts=new Map()
 for(const line of values)for(const item of String(line||'').split(';')){
  const label=item.trim()
  if(label)counts.set(label,(counts.get(label)||0)+1)
 }
 return Array.from(counts.keys()).sort((a,b)=>counts.get(b)-counts.get(a)).join('; ')
}
export function sessionId(json){
 // Read only the request parameter in the root manifest. The renderer handles geometry.
 const queue=[json.root]
 for(const item of queue){
  if(!item)continue
  const uri=item.content?.uri
  if(uri){
   const s=new URL(uri,'https://tile.googleapis.com/').searchParams.get('session')
   if(s)return s
  }
  if(item.children)queue.push(...item.children)
 }
 return ''
}
const net={cache:'no-store',credentials:'omit',redirect:'error'}
function statusError(reason){return Object.assign(new Error('3D'),{reason})}
export function makeSession(href,request=fetch){
 let started,rootRequested=false,session=''
 const aborter=new AbortController()
 const signal=()=>AbortSignal.any([aborter.signal,AbortSignal.timeout(18000)])
 async function connect(token){
  if(!onPages(href))throw statusError('local')
  if(!token)throw statusError('missing')
  const response=await request(endpoint,{...net,signal:signal(),referrer:pages,
    referrerPolicy:'no-referrer-when-downgrade',headers:{Authorization:'Bearer '+token}})
  if(!response.ok||response.status===204)throw statusError(reason(response.status))
  const asset=await response.json()
  const external=Boolean(asset.externalType)
  const root=new URL(external?asset.options.url:asset.url)
  const key=root.searchParams.get('key')
  if(root.protocol!=='https:'||root.username||root.password||root.port||
    (external ? root.hostname!=='tile.googleapis.com'||!key
              : !/(^|\.)cesium\.(com|ion)$/.test(root.hostname)||!asset.accessToken))throw statusError('denied')
  const version=root.searchParams.get('v')
  // Keep temporary credentials out of renderer events and error messages.
  root.searchParams.delete('key')
  root.searchParams.delete('access_token')
  async function read(path,options={}){
   const u=new URL(path)
   if(u.origin!==root.origin)throw statusError('denied')
   const first=u.pathname===root.pathname
   if(first&&rootRequested)throw statusError('expired')
   if(first)rootRequested=true
   if(external){
    u.searchParams.set('key',key)
    if(session)u.searchParams.set('session',session)
   }else if(version)u.searchParams.set('v',version)
   const res=await request(u,{...net,referrerPolicy:'strict-origin',
    signal:options.signal?AbortSignal.any([options.signal,signal()]):signal(),
    headers:external?{}:{Authorization:'Bearer '+asset.accessToken}})
   if(!res.ok||res.status===204)throw statusError(reason(res.status))
   if(first){
    const json=await res.json().catch(e=>{
     if(e instanceof SyntaxError)throw statusError('manifest')
     throw e
    })
    if(!json?.root||typeof json.root!=='object'||Array.isArray(json.root))throw statusError('manifest')
    if(external)session=sessionId(json)
    return json
   }
   return res
  }
  return {url:root.href,read,credits:(asset.attributions||[]).map(a=>a.html).filter(Boolean)}
 }
 return {open:token=>(started??=connect(token)),close:()=>aborter.abort()}
}
