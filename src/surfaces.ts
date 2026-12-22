import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {KTX2Loader} from 'three/addons/loaders/KTX2Loader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'

export const resource=(key:string)=> (window as any).files?.[key]||'./'+key
const dir='bleks/'
export async function surfaces(renderer:T.WebGLRenderer,scene:T.Scene,progress:HTMLProgressElement){
 const manager=new T.LoadingManager()
 manager.setURLModifier((s)=>s.startsWith('./bleks/')?resource(s.slice(2)):s)
 const ktx=new KTX2Loader(manager).setTranscoderPath('./bleks/').detectSupport(renderer).setWorkerLimit(3)
 const gltf=new GLTFLoader(manager)
 const plans:Record<string,string>={yellow_brick:'Brick BrickFar BrickPale',fine_grained_wood:'Ivory Eaves Frame',asphalt_04:'Street Granite',rectangular_paving:'Paver',leafy_grass:'Lawn',bark_brown_02:'Oak Silver',clay_roof_tiles_02:'Clay RoofFar',denim_fabric_03:'Cloth Pants Flax Seat'}
 const cache=new Map<string,T.Texture[]>()
 progress.max=40;progress.value=0
 async function tick<T>(p:Promise<T>){let result=await p;progress.value++;return result}
 const load=(name:string)=>tick(ktx.loadAsync('./'+dir+name+'.ktx2'))
 const sky=tick(new HDRLoader(manager).loadAsync('./bleks/sky.hdr'))
 const objects=Promise.all(['home','motion','flora','details'].map(n=>tick(gltf.loadAsync('./bleks/'+n+'.glb'))))
 const atlas=new Map<string,T.Texture>()
 const profiles=Promise.all(['Bough','Needles','Hedge','Shrub','Pine','Birch','Rowan','Spruce'].map(async n=>{
  const m=await tick(new T.TextureLoader(manager).loadAsync('./bleks/'+n+'.png'))
  m.colorSpace=T.SRGBColorSpace;atlas.set(n,m)
 }))
 const localLight=Promise.all(['entrance','drive'].map(async n=>{
  const map=await tick(new T.TextureLoader(manager).loadAsync('./bleks/'+n+'.webp'))
  map.mapping=T.EquirectangularReflectionMapping;map.colorSpace=T.SRGBColorSpace
  return map
 }))
 const lighting=load('irradiance')
 await Promise.all(Object.entries(plans).map(async ([name,mats])=>{
  const maps=await Promise.all(['diff','nor','rough'].map(s=>load(name+'-'+s)))
  for(const t of maps){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2}
  maps[0].colorSpace=T.SRGBColorSpace
  mats.split(' ').forEach(m=>cache.set(m,maps))
 }))
 const light=await lighting;light.channel=1
 const hdr=await sky;hdr.mapping=T.EquirectangularReflectionMapping
 scene.background=hdr;scene.environment=hdr;scene.environmentIntensity=.32;scene.backgroundIntensity=1.25
 scene.environmentRotation.y=scene.backgroundRotation.y=2.42
 renderer.toneMapping=T.AgXToneMapping;renderer.toneMappingExposure=1.15
 await profiles
 const wind={value:0}
 const library=new Map<string,T.MeshStandardMaterial>()
 function material(name:string,base:T.MeshStandardMaterial,baked=false){
  const key=name+Number(baked)
  if(library.has(key))return library.get(key)!
  const m=base.clone()
  m.side=T.DoubleSide
  const maps=cache.get(name)
  if(maps){
   m.map=maps[0];m.normalMap=maps[1];m.roughnessMap=maps[2]
   m.normalScale.set(.75,.75);m.roughness=.99
   if(name==='Brick')m.color.setRGB(1.36,1.23,1.0)
   if(name==='Street')m.color.setRGB(.35,.38,.44)
   if(name==='Paver')m.color.setRGB(.84,.93,1.01)
   if(name==='Clay')m.color.setRGB(.061,.20,.31)
   if(name==='Lawn')m.color.setRGB(.55,1.28,.44)
   if(['Ivory','Frame','Eaves'].includes(name)){
    m.color.setRGB(.89,.88,.85)
    m.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
       vec3 wood=texture2D(map,vMapUv).rgb;
       diffuseColor.rgb*=.7+min(.4,dot(wood,vec3(.7,1.,.3)));
     `)
    }
   }
   if(name==='Cloth'||name==='Pants'||name==='Flax')m.color.multiplyScalar(2.6)
   if(name==='Oak')m.color.setRGB(.9,.87,.84)
  }
  if(baked){m.lightMap=light;m.lightMapIntensity=.74}
  if(name==='Glass'||name==='CarGlass'){
   m.transparent=true;m.depthWrite=false;m.opacity=name==='Glass'?.58:.53;m.roughness=.092;m.envMapIntensity=1.9
   m.metalness=.78;m.color.set(name==='Glass'?'#485963':'#39464f')
  }
  const twigs=name==='Bough'||name==='Needles'
  if(twigs){
   m.map=atlas.get(name)!;m.alphaTest=.36;m.alphaToCoverage=true
   m.color.setRGB(1.4,1.37,1.22);m.emissive.setRGB(.011,.018,.004)
  }
  if(name==='Paint'){m.metalness=.58;m.envMapIntensity=1.55;m.roughness=.197}
  if(name==='Beam')m.emissive.set('#e2dcca')
  if(name.startsWith('Leaves')||name==='Sprig'||twigs){
   m.roughness=.84;m.color.multiplyScalar(1.07)
   m.onBeforeCompile=shader=>{
    shader.uniforms.breeze=wind
    shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
     transformed.x+=.0085*sin(breeze*1.45+position.y*4.+position.x*2.2)*min(1.,length(position)*2.);
     transformed.z+=.006*sin(breeze*1.8+position.z*2.+position.y*5.);`)
   }
  }
  library.set(key,m);return m
 }
 const [windowLight,carLight]=await localLight
 const [house,moving,plants,details]=(await objects).map(f=>f.scene)
 for(const g of [house,moving,plants,details])g.traverse(o=>{
   if(!(o instanceof T.Mesh))return
   const {finish,baked}=o.userData
   o.material=material(finish,o.material,baked)
   if(g===house&&finish==='Glass'){
    o.material=o.material.clone();o.material.envMap=windowLight
    o.material.color.set('#abc1c7');o.material.roughness=.058
    o.material.metalness=.92;o.material.opacity=.63;o.material.envMapIntensity=1.21
   }
   if(finish==='Flax'){
    o.material.map=cache.get('Ivory')![0];o.material.color.setRGB(2.6,3.48,4.48)
    o.material.emissive.setRGB(.019,.015,.009)
   }
   o.castShadow=!o.material.transparent&&o.userData.part!=='Ground';o.receiveShadow=true
 })
 progress.value=40;ktx.dispose()
 return {house,moving,plants,details,wind,atlas,cache,library,carLight}
}
export type Library=Awaited<ReturnType<typeof surfaces>>
