import {errors,onPages} from './ion-session.mjs'
import {compass} from './ion-state.mjs'
import {photoBlocks} from './photo-physics'
import type {openPhoto} from './photo'
import {probe} from './reflection'
import './style.css'
import {scans,type Catalog} from './register'
import * as T from 'three'
import RAPIER from '@dimforge/rapier3d-compat'
import {Sim,angle,clamp,heightMap,nearest,start,homeCar,type Data,type Pt} from './sim'
import {District,url} from './scene'
import {surfaces} from './surfaces'
import {car,person} from './models'
const el=(s:string)=>document.getElementById(s)!
const menu=el('menu') as HTMLDialogElement,quality=el('quality') as HTMLSelectElement,audio=el('audio') as HTMLInputElement
const map=el('map') as HTMLCanvasElement,ctx=map.getContext('2d')!
new ResizeObserver(()=>document.documentElement.style.setProperty('--bar',el('credits').offsetHeight+'px')).observe(el('credits'))
const visit=new URLSearchParams(location.search),qa=visit.has('qa')
function fail(e:any){el('load').style.display='grid';el('status').textContent='Kunde inte öppna Backatorp. '+String(e.message||e);console.error(e)}
window.addEventListener('unhandledrejection',ev=>fail(ev.reason))
async function load(path:string){const r=await fetch(url(path));if(!r.ok)throw Error('Kartfil saknas: '+path);return r}
async function begin(){
 const [raw,heights,book]=await Promise.all([load('map.json').then(r=>r.json()) as Promise<Data>,load('ground.bin').then(r=>r.arrayBuffer()),load('hus.json').then(r=>r.json()) as Promise<Catalog>,RAPIER.init()])
 const aws=heightMap(new Int16Array(heights)),s=new Sim(raw,aws)
 let H=aws,google=false,stream:Awaited<ReturnType<typeof openPhoto>>
 let blocks:ReturnType<typeof photoBlocks>|undefined
 const live=qa&&visit.has('live')
 const wants3d=onPages(location.href)&&(!qa||live)
 const notice=(reason:keyof typeof errors)=>{el('reason').textContent='Reservgrafik · '+errors[reason]}
 if(!wants3d)notice(onPages(location.href)?'missing':'local')
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(61,1,.065,1000),renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 el('stage').append(renderer.domElement)
 el('status').textContent='Läser in ljus, material och byggnader…'
 const art=await surfaces(renderer,scene,document.querySelector('progress')!)
 const world=new T.Group();scene.add(world)
 const local=new T.Group();world.add(local)
 local.add(art.house);art.house.position.y=H(0,0)
 const active=await scans(book,raw,aws,scene,local,renderer)
 art.house.traverse(o=>{
  if(o.userData.part==='Surroundings'||active.has(1412627475)&&['Masonry','Roof','Eaves'].includes(o.userData.part))o.visible=false
 })
 const district=new District(raw,aws,local,art,book,active)
 const sun=new T.DirectionalLight('#fff1d9',4.21)
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048)
 Object.assign(sun.shadow.camera,{left:-33,right:33,top:33,bottom:-33,near:.5,far:170})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.normalBias=.024;sun.shadow.bias=-.00018;sun.shadow.radius=2
 const skyFill=new T.HemisphereLight('#c7deff','#d4ba88',.44)
 const sky=scene.background
 scene.add(sun,sun.target,skyFill)
 renderer.shadowMap.type=T.PCFSoftShadowMap
 const hero=person(art),cars=s.cars.map((_,i)=>car(art,i))
 world.add(hero.g,...cars.map(c=>c.g))
 let view=-.63,pitch=.3,mode=0,large=false,drag=false,paused=false,transition=0,entering=-1,frames=0,fps=0,last=0,clock=0,count=0,acc=0,still=0,saveClock=0,lastMap=-99,first=true,photo:number[]|null=null
 let topDown=false
 function useLayer(show:boolean){
  if(show===google)return
  google=show;local.visible=!show
  H=show?stream!.ground:aws
  s.ground=H
  s.photoColliders=show?(blocks??=photoBlocks(raw)):null
  s.cell='';s.refresh()
  document.body.classList.toggle('google',show)
  el('mapLabel').textContent=show?'Kompass':'Karta'
  if(show){
   el('reason').textContent=''
   el('groundSource').textContent=stream!.source
   scene.background=new T.Color('#c3d7e2')
  }else{
   if(!el('reason').textContent)el('reason').textContent='Reservgrafik · Väntar på 3D-täckning.'
   scene.background=sky
   district.update(s.x,s.z,true)
  }
  sun.intensity=show?2.25:4.21;skyFill.intensity=show?1.33:.44
  scene.fog=show?null:new T.Fog('#c0cbd0',65,[141,288,465][quality.selectedIndex])
  drawMap();hud()
 }
 const keys=new Set<string>(),cam=new T.Vector3(),look=new T.Vector3(),origin=new T.Vector3()
 const storeKey='backatorp-v1'
 if(qa&&visit.has('low'))quality.selectedIndex=0
 if(!qa)try{
  const v=JSON.parse(localStorage.getItem(storeKey)||'null')
  if(v){quality.selectedIndex=v.q;audio.checked=v.a;s.cars=v.cars;s.place(v.x,v.z,v.yaw,v.id);if(v.id<0&&Number.isInteger(v.photoCar)&&s.cars[v.photoCar])s.photoCar=v.photoCar;view=v.view}
 }catch{}
 function save(){if(!qa)try{localStorage.setItem(storeKey,JSON.stringify({x:s.x,z:s.z,yaw:s.yaw,id:s.id,photoCar:s.photoCar,cars:s.cars,view,q:quality.selectedIndex,a:audio.checked}))}catch{}}
 let slow=0,fast=0,scale=1
 function budget(dt:number){
  if(paused||large||photo||!document.hasFocus())return
  slow=dt>.054?slow+1:0
  fast=dt<.025?fast+1:0
  if(slow>=3&&scale>.55){
   scale=Math.max(.55,scale*(dt>.15?.6:.86));slow=0;resize()
  }else if(fast>=180&&scale<1){
   scale=Math.min(1,scale+.06);fast=0;resize()
  }
 }
 function resize(){
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,[.65,1.2,1.7][quality.selectedIndex])*scale);renderer.setSize(innerWidth,innerHeight)
 }
 function settings(){
  scale=1;district.quality=quality.selectedIndex;renderer.shadowMap.enabled=district.quality>0;resize()
  scene.fog=google?null:new T.Fog('#c0cbd0',65,[141,288,465][district.quality])
  if(!google)district.update(s.x,s.z,true)
 }
 window.onresize=resize;quality.onchange=settings;settings()
 const key=(k:string)=>Number(keys.has(k))
 function pause(p:boolean){
  if(p){keys.clear();menu.showModal()}else menu.close()
  paused=p;save()
 }
 el('pause').onclick=()=>pause(true);el('resume').onclick=()=>pause(false)
 menu.oncancel=e=>{e.preventDefault();pause(false)}
 el('home').onclick=()=>{
  s.photoCar=0;s.cars=[[...homeCar],...raw.cars.map(a=>[...a] as [number,number,number])];s.place(...start,1.28);view=-.63;pitch=.3;mode=0;transition=0;entering=-1;first=true;large=false;document.body.classList.remove('large');pause(false)
 }
 window.onpagehide=save;window.onblur=()=>{keys.clear();save()}
 let sound:AudioContext|undefined,motor:OscillatorNode,vol:GainNode,tires:GainNode
 function wake(){
  if(!audio.checked)return
  if(sound){void sound.resume();return}
  sound=new AudioContext();motor=sound.createOscillator();vol=sound.createGain();tires=sound.createGain()
  const filter=sound.createBiquadFilter();filter.frequency.value=185
  motor.type='sawtooth';motor.connect(filter).connect(vol).connect(sound.destination);vol.gain.value=tires.gain.value=0;motor.start()
  const noise=sound.createBuffer(1,24000,24000);const ch=noise.getChannelData(0);for(let i=0;i<ch.length;i++)ch[i]=Math.random()-.5
  const src=sound.createBufferSource();src.loop=true;src.buffer=noise;src.connect(tires).connect(sound.destination);src.start()
 }
 function noise(){
  if(!sound)return
  const on=audio.checked&&!paused&&s.id>=0&&!large,now=sound.currentTime
  motor.frequency.setTargetAtTime(38+Math.abs(s.speed)*3.4+key('KeyW')*13,now,.08)
  vol.gain.setTargetAtTime(on?.045:0,now,.1);tires.gain.setTargetAtTime(on?Math.abs(s.drift)*.15+s.moving*.0007:0,now,.09)
 }
 window.onkeydown=e=>{
  if(e.repeat||qa&&photo)return
  if(e.code=='Escape'){e.preventDefault();pause(!paused);return}
  if(paused)return
  wake();keys.add(e.code)
  if(e.code=='KeyM'){large=!large;document.body.classList.toggle('large',large);drawMap()}
  if(large)return
  if(e.code=='KeyE'&&!transition){
   if(s.id<0&&s.near>=0){entering=s.near;transition=.74}
   else if(s.id>=0){const old=s.id;if(s.toggle()){view=s.yaw;mode=0;cars[old].door.rotation.y=0}}
  }
  if(e.code=='KeyC'&&s.id>=0)mode=(mode+1)%3
  if(e.code=='KeyR'&&!transition)s.reset()
 }
 window.onkeyup=e=>keys.delete(e.code)
 const canvas=renderer.domElement
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=true}
 canvas.onpointerup=canvas.onpointercancel=()=>drag=false
 canvas.onpointermove=e=>{if(drag&&!paused){view-=e.movementX*.006;pitch=clamp(pitch+e.movementY*.004,-.05,1.15);still=0}}
 function drawMap(){
  if(google){
   const {road,distance}=nearest(raw,s.x,s.z)
   el('street').textContent=distance<65?road.n.replace(' Gata',' gata'):'Backatorp'
   el('speed').textContent=String(Math.round(s.moving*3.6))
   el('compass').textContent=compass(view)
   return
  }
  const cx=large?-98:s.x,cz=large?-247:s.z,unit=large?.247:1.75
  map.width=map.height=large?1100:440;ctx.scale(large?2.5:1,large?2.5:1)
  ctx.fillStyle='#39544c';ctx.fillRect(0,0,440,440)
  const X=(x:number)=>220+(x-cx)*unit,Z=(z:number)=>220+(z-cz)*unit
  function path(p:Pt[]){ctx.beginPath();for(const [x,z] of p)ctx.lineTo(X(x),Z(z))}
  ctx.fillStyle='#657871';path(raw.bounds);ctx.fill()
  ctx.fillStyle='#829189'
  for(const b of raw.b){if(!large&&Math.hypot(b.c[0]-cx,b.c[1]-cz)>230)continue;path(b.p);ctx.fill()}
  ctx.lineCap=ctx.lineJoin='round'
  for(const r of raw.r){
   if(!large&&!r.p.some(([x,z])=>Math.abs(x-cx)<175&&Math.abs(z-cz)<175))continue
   ctx.strokeStyle=r.n?'#fff5d8':r.w>3?'#b8c5bd':'#98aaa0';ctx.lineWidth=Math.max(.65,r.w*unit);path(r.p);ctx.stroke()
  }
  const {road,distance}=nearest(raw,s.x,s.z)
  const name=distance<65?road.n.replace(' Gata',' gata'):'Backatorp'
  el('street').textContent=name
  ctx.lineWidth=4;ctx.textAlign='center';ctx.font='bold 16px Arial';ctx.strokeStyle='#263c3a';ctx.fillStyle='white'
  const used=new Set<string>(),labels:Pt[]=[]
  for(const r of raw.r)if(r.n&&!used.has(r.n)){
   const p=r.p.find(([x,z])=>Math.abs(X(x)-220)<145&&Math.abs(Z(z)-220)<160&&Math.hypot(X(x)-220,Z(z)-220)>45&&!labels.some(([u,v])=>Math.abs(X(x)-u)<160&&Math.abs(Z(z)-v)<34))
   if(p){const x=X(p[0]),z=Z(p[1]);labels.push([x,z]);used.add(r.n);ctx.strokeText(r.n,x,z,155);ctx.fillText(r.n,x,z,155)}
  }
  ctx.translate(X(s.x),Z(s.z));ctx.rotate(-s.yaw)
  ctx.beginPath();ctx.moveTo(0,21);ctx.lineTo(-14,-14);ctx.lineTo(0,-9);ctx.lineTo(14,-14);ctx.closePath();ctx.fillStyle='#ffc45a';ctx.strokeStyle='#1c2938';ctx.stroke();ctx.fill()
  el('speed').textContent=String(Math.round(s.moving*3.6))
 }
 let message=''
 function hud(){
  const text=s.edge?'Vägen till stan öppnas senare':transition?'Sätter dig i bilen…':s.id<0&&s.near>=0?'Tryck <kbd>E</kbd> Sätt dig i bilen':s.id>=0&&Math.abs(s.speed)<1.3?'Tryck <kbd>E</kbd> Kliv ur':''
  if(message!==text){message=text;el('tip').innerHTML=text}
  const keys=s.id<0?'<kbd>WASD</kbd> Gå　 <kbd>Shift</kbd> Spring　 <kbd>M</kbd> Karta':'<kbd>WASD</kbd> Kör　 <kbd>C</kbd> Kamera　 <kbd>R</kbd> Räta upp　 <kbd>M</kbd> Karta'
  const instructions=google?keys.replace('Karta','Kompass'):keys
  if(el('controls').innerHTML!==instructions)el('controls').innerHTML=instructions
 }
 function draw(dt:number,updateStream=true){
  const driving=s.id>=0,y=H(s.x,s.z)
  const tx=photo?photo[0]:s.x,tz=photo?photo[1]:s.z
  if(!google)district.update(tx,tz)
  if(!google)for(const [key,block] of district.blocks){
   const [x,z]=key.split('_').map(Number)
   block.g.visible=Math.hypot(x-tx,z-tz)<[180,352,540][quality.selectedIndex]
  }
  origin.set(Math.round(tx/500)*500,0,Math.round(tz/500)*500);world.position.copy(origin).negate()
  hero.g.visible=!driving&&!photo;hero.g.position.set(s.x,y+s.lift+(!google&&Math.abs(s.x-16.43)<3&&s.z< -3.8&&s.z> -9.25?.068:0),s.z);hero.g.rotation.y=s.yaw
  const swing=s.moving>.1?Math.sin(s.stride*3.1)*.65:0
  hero.body.position.y=.045*Math.abs(swing)+.009*Math.sin(clock*2.7)
  hero.limbs.forEach((l,i)=>l.rotation.x=(i==0||i==3?1:-1)*swing)
  if(transition&&entering>=0){
   const f=1-transition/.74,[x,z,a]=s.cars[entering]
   hero.g.position.lerp(new T.Vector3(x,H(x,z)-.35,z),f*f);hero.g.rotation.y=a
   hero.body.rotation.x=.45*Math.sin(f*Math.PI);hero.limbs[1].rotation.x=hero.limbs[3].rotation.x=-f*1.35
  }else hero.body.rotation.x=0
  cars.forEach(({g,shell,wheels,door,brakes,lighting,pads,occlusion},i)=>{
   const [x,z,a]=s.cars[i],moving=i===s.id,base=H(x,z)
   g.visible=(!google||i===s.photoCar)&&!(moving&&mode==2)&&Math.hypot(tx-x,tz-z)<115
   if(!g.visible)return
   lighting(google?Infinity:x,z)
   g.position.set(x,base+(google?.012:Math.abs(x-16.43)<3&&z< -3.8&&z> -9.25?.068:.028),z);g.rotation.y=a
   const above=(l:number,r=0)=>H(x+Math.sin(a)*l+Math.cos(a)*r,z+Math.cos(a)*l-Math.sin(a)*r)
   shell.rotation.x=-Math.atan2(above(1.35)-above(-1.35),2.7)+(moving?(key('KeyW')-key('KeyS'))*.012:0)
   shell.rotation.z=Math.atan2(above(0,.9)-above(0,-.9),1.8)+(moving?s.steer*.044*Math.min(1,s.moving/6):0)
   shell.position.y=moving?Math.sin(s.stride*1.75)*.013:0
   occlusion.rotation.set(-Math.PI/2+shell.rotation.x,0,-shell.rotation.z)
   wheels.forEach((w,index)=>{
    const {x:side,z:along}=w.position,wx=x+Math.sin(a)*along+Math.cos(a)*side,wz=z+Math.cos(a)*along-Math.sin(a)*side
    const drive=wx>13.57&&wx<19.96&&wz< -3.895&&wz> -10.015+.03134*(wx+10.73)
    const street=wz< -10.015+.03134*(wx+10.73)&&wz> -15.7&&wx> -13.3&&wx<26
    const offset=google?0:drive?.068:street?.027:0
    const y=H(wx,wz)+offset-g.position.y
    w.position.y=.372+y
    w.rotation.y=moving&&along>0?-s.steer*.51:0
    pads[index].position.set(side,y+.012,along)
    if(moving)w.children[0].rotation.x+=s.speed*dt/.35
   })
   door.rotation.y=entering==i?-Math.sin(transition/.74*Math.PI)*1.13:0
   brakes.forEach(m=>m.emissive.set(moving&&(key('KeyS')||key('Space'))?'#ff1a11':'#550000'))
  })
  if(topDown){
   cam.set(s.x,y+65,s.z+.01);look.set(s.x,y,s.z)
  }else if(photo){
   const [x,z,dy,ax,az,ay]=photo
   cam.set(x,H(x,z)+dy,z);look.set(ax,H(ax,az)+ay,az)
  }else{
   still+=dt
   if(driving&&(!drag&&still>.65||mode==2))view+=angle(s.yaw-view)*(mode==2?1:1-Math.exp(-dt*5.8))
   const range=driving?[7.2,4.7,0][mode]:7.25,eye=driving?1.05:1.32
   const focus=new T.Vector3(s.x,y+eye+s.lift*.62,s.z)
   const tilt=driving&&mode===0?clamp(pitch+.20,-.05,1.3):pitch
   const want=new T.Vector3(s.x-Math.sin(view)*range*Math.cos(tilt),focus.y+Math.sin(tilt)*range+.5,s.z-Math.cos(view)*range*Math.cos(tilt))
   want.y=Math.max(H(want.x,want.z)+.49,want.y)
   if(driving&&mode==2){want.y=y+1.31;focus.add(new T.Vector3(Math.sin(view)*12,.3,Math.cos(view)*12))}
   else if(driving)focus.add(new T.Vector3(Math.sin(view)*2,0,Math.cos(view)*2))
   cam.lerp(want,first||mode==2?1:1-Math.exp(-dt*12));look.lerp(focus,first||mode==2?1:1-Math.exp(-dt*15))
  }
  if(!photo&&!topDown&&mode!==2){
   // Clip the chase camera against real footprint edges, including the garage.
   let t=1;const a=cam.x-s.x,b=cam.z-s.z
   for(const house of raw.b){
    if(Math.abs(house.c[0]-s.x)>85||Math.abs(house.c[1]-s.z)>85)continue
    const p=house.p
    for(let i=0;i<p.length;i++){
     const [x,z]=p[i],q=p[(i+1)%p.length],u=q[0]-x,v=q[1]-z,det=a*v-b*u
     if(Math.abs(det)<.00001)continue
     const w=((x-s.x)*v-(z-s.z)*u)/det,k=((x-s.x)*b-(z-s.z)*a)/det
     if(w>0&&w<t&&k>=0&&k<=1)t=Math.max(.015,w-.66/Math.max(.1,Math.hypot(a,b)))
    }
   }
   if(t<1){cam.x=s.x+a*t;cam.z=s.z+b*t;cam.y=y+clamp(cam.y-y,2.1,driving?(mode===0?5.1:3.4):2.9);look.set(s.x,y+1.04,s.z)}
  }
  first=false
  camera.position.copy(cam).sub(origin);camera.lookAt(look.clone().sub(origin));art.wind.value=clock;art.house.visible=Math.hypot(tx,tz)<230
  sun.target.position.set(Math.round(tx)-origin.x,H(tx,tz),Math.round(tz)-origin.z);sun.position.copy(sun.target.position).add(new T.Vector3(-62,43,16))
  if(updateStream&&stream&&!document.hidden){
   const next=stream.update(quality.selectedIndex)
   if(next===null)return
   if(next!==google){
    useLayer(next)
    // Redraw actors, shadows and camera in the correct vertical datum on this very frame.
    first=true;draw(0,false);return
   }
  }
  renderer.render(scene,camera)
 }
 function frame(now:number){
  const realDt=(now-last)/1000;let dt=last?Math.min(.1,(now-last)/1000):.016;last=now;frames++
  budget(realDt)
  if(now-clock*1000>1000&&clock===0)clock=now/1000
  clock+=dt
  if(!paused&&!large&&!photo){
   if(transition>0){
    transition=Math.max(0,transition-Math.max(dt,Math.min(.4,realDt)))
    if(!transition){s.toggle();entering=-1;still=1}
   }else{
    acc+=dt
    while(acc>=1/60){
     s.tick(key('KeyW')-key('KeyS'),key('KeyD')-key('KeyA'),!!key('Space'),!!key('ShiftLeft')||!!key('ShiftRight'),view,!!key('Space'));acc-=1/60
    }
   }
   if(clock-saveClock>2){saveClock=clock;save()}
   if(clock-lastMap>.14){drawMap();lastMap=clock}
   hud();draw(dt);count++
  }
  noise()
  requestAnimationFrame(frame)
 }
 await Promise.all(district.pending)
 draw(0);drawMap();hud();el('load').style.display='none'
 const ready=performance.now()
 let stamp=ready;count=0
 el('fps').textContent='Mäter…'
 setInterval(()=>{
  const now=performance.now()
  if(paused||large){el('fps').textContent='Paus';stamp=now;count=0;return}
  if(!count||now<=stamp)return
  fps=1000*count/(now-stamp);stamp=now;count=0
  el('fps').textContent=fps.toFixed(fps<1?2:1).replace('.',',')+' FPS'
 },1000)
 if(wants3d){
  el('reason').textContent='Hämtar 3D för Backatorp…'
  void import('./photo').then(async m=>{
   stream=await m.openPhoto(world,camera,renderer,url,aws,notice)
  }).catch(()=>notice('offline'))
  addEventListener('pagehide',e=>{if(!e.persisted)stream?.close()})
 }
 // The live check only changes the camera and car using the game's own road data.
 // It cannot access the offline image export, cubemap probe or any tile contents.
 if(qa)(window as any).stepE={
  read:()=>({google,own:local.visible,source:stream?.source,layer:stream?.stats(),
   cameraHeight:cam.y-H(s.x,s.z),id:s.id,frames,mode,street:el('street').textContent}),
  place:(street:boolean,above:boolean)=>{
   const p=street?nearest(raw,18,62):null
   if(p&&!p.road.n.includes('Bleks'))throw Error('Fel kontrollgata')
   if(p)s.place(...p.point,p.yaw,0)
   else s.place(...homeCar,0)
   view=s.yaw;pitch=.3;mode=0;topDown=above;first=true;draw(0);drawMap()
  }
 }
 if(qa&&!live)(window as any).qa={s,ready,reflection:(x:number,z:number,h:number)=>{hero.g.visible=false;cars.forEach(c=>c.g.visible=false);return probe(renderer,scene,new T.Vector3(x,H(x,z)+h,z))},startImage:()=>{draw(0);return canvas.toDataURL('image/jpeg',.95)},render:()=>renderer.info.render,stats:()=>({fps,frames,mode,id:s.id,x:s.x,z:s.z}),shot:async (a:number[])=>{
  photo=a;s.place(...start,1.28);s.cars[0]=[...homeCar];mode=0;scene.fog=new T.Fog('#d9e8ef',a[2]>60?230:95,a[2]>60?490:325);document.documentElement.classList.add('photo');district.update(a[0],a[1]);await Promise.all(district.pending);draw(0);return canvas.toDataURL("image/jpeg",.94)
 }}
 if(live||!(qa&&visit.has('still')))requestAnimationFrame(frame)
}
begin().catch(fail)
