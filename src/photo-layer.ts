import * as T from 'three'
import {TilesRenderer} from '3d-tiles-renderer/three'
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {creditLine,errors,makeSession} from './ion-session.mjs'
import {streamState,errorTargets} from './ion-state.mjs'
type Session=ReturnType<typeof makeSession>
type Asset=Awaited<ReturnType<Session['open']>>
type Geo={matrix:T.Matrix4,source:string,ground:(x:number,z:number)=>number}
type VisibleTile={engineData?:{metadata?:{asset?:{copyright?:string}}}}
type Source=keyof typeof errors
function unlit(m:T.MeshStandardMaterial){
 const result=new T.MeshBasicMaterial({map:m.map,color:m.color,side:m.side,
  opacity:m.opacity,transparent:m.transparent,alphaTest:m.alphaTest,
  vertexColors:m.vertexColors,toneMapped:false,fog:false})
 m.dispose()
 return result
}
export function createLayer(world:T.Group,camera:T.PerspectiveCamera,renderer:T.WebGLRenderer,
 geo:Geo,asset:Asset,session:Session,notice:(reason:Source)=>void,showCredits:(line:string)=>void){
 const tiles=new TilesRenderer(asset.url),state=streamState()
 const draco=new DRACOLoader().setDecoderPath('./draco/').setWorkerLimit(2)
 const loader=new GLTFLoader(tiles.manager).setDRACOLoader(draco)
 tiles.manager.addHandler(/\.gl(b|tf)$/i,loader)
 tiles.setCamera(camera)
 tiles.loadSiblings=false
 tiles.loadAncestors=false
 tiles.lruCache.minSize=0
 tiles.lruCache.minBytesSize=0
 tiles.lruCache.unloadPercent=1
 tiles.fetchOptions={cache:'no-store',credentials:'omit'}
 tiles.group.visible=false
 tiles.group.matrixAutoUpdate=false
 tiles.group.matrix.copy(geo.matrix)
 tiles.group.matrixWorldNeedsUpdate=true
 world.add(tiles.group)
 let closed=false,manifests=0,models=0,updates=0,elapsedMs=0
 const started=performance.now()
 // Renderer events, never URLs, payloads or tile identifiers.
 tiles.addEventListener('load-tileset',({tileset})=>{
  if(!closed&&tileset){manifests++;state.progress(performance.now())}
 })
 tiles.addEventListener('load-model',()=>{
  if(!closed){models++;state.progress(performance.now())}
 })
 const visible=new Map<object,string>(),drawable=new WeakSet<object>()
 const stop=(e:any)=>state.fail(e?.reason||(e?.name==='TimeoutError'?'timeout':'offline'))
 tiles.registerPlugin({
  name:'BackatorpIon',
  // Call the renderer's normal root parser once. Handle network errors here, before
  // the renderer's default logger can include a request URI.
  loadRootTileset(){
   return (tiles as TilesRenderer & {loadRootTileset:()=>Promise<unknown>}).loadRootTileset()
    .catch((e:unknown)=>{stop(e);return null})
  },
  async fetchData(path:string,opts:RequestInit){
   try{return await asset.read(path,opts)}
   catch(e){
    if(!opts.signal?.aborted&&!closed)stop(e)
    throw new DOMException('3D','AbortError')
   }
  },
  processTileModel(group:T.Object3D,tile:object){
   group.traverse(obj=>{
    if(!(obj instanceof T.Mesh))return
    drawable.add(tile)
    obj.castShadow=false;obj.receiveShadow=false
    obj.material=Array.isArray(obj.material)?obj.material.map(unlit):unlit(obj.material)
   })
  }
 })
 tiles.addEventListener('load-error',()=>state.fail('decode'))
 let line='',changed=false,lastShown=0
 tiles.addEventListener('tile-visibility-change',({tile,visible:show})=>{
  if(show&&drawable.has(tile))visible.set(tile,(tile as VisibleTile).engineData?.metadata?.asset?.copyright||'')
  else visible.delete(tile)
  changed=true
 })
 function close(){
  if(closed)return
  closed=true;session.close()
  tiles.group.visible=false;tiles.group.removeFromParent()
  tiles.dispose();draco.dispose();visible.clear()
 }
 function update(quality:number){
  if(closed)return false
  try{
   camera.updateMatrixWorld()
   world.updateWorldMatrix(true,false)
   tiles.group.updateMatrixWorld(true)
   tiles.errorTarget=errorTargets[quality]
   tiles.setResolutionFromRenderer(camera,renderer)
   tiles.update()
   if(changed){
    line=creditLine(visible.values())
    if(line)showCredits(line)
    changed=false
   }
   const now=performance.now()
   elapsedMs=Math.round(now-started);updates++
   const mode=state.frame(now,visible.size>0,line.length>0)
   // Keep the last attributed frame across a brief LOD change, without switching physics.
   if(mode==='loading'&&tiles.group.visible&&now-lastShown<450)return null
   if(mode==='google')lastShown=now
   tiles.group.visible=mode==='google'
   if(mode!=='google'&&mode!=='loading'){close();notice(mode as Source)}
   return tiles.group.visible
  }catch{close();notice('offline');return false}
 }
 return {ground:geo.ground,source:geo.source,update,close,
  stats:()=>({visible:visible.size,complete:!closed&&tiles.group.visible&&tiles.loadProgress===1,
   shown:tiles.group.visible,manifests,models,updates,elapsedMs})}
}
