import RAPIER from '@dimforge/rapier3d-compat'
export type Pt=[number,number]
export type Building={id:number,k:string,n:string,p:Pt[],base?:Pt[][],h:number,low:boolean,style:number,c:Pt,roof:string,street:string}
export type Road={id:number,n:string,k:string,w:number,v:string,p:Pt[],drive:boolean,passage:boolean}
export type Data={osmTrees?:Pt[],b:Building[],r:Road[],f:[string,Pt[]][],l:Pt[],t:[number,number,number,number][],s:[number,number,number,string,string][],p:[string,number,number,string,number][],cars:[number,number,number][],bounds:Pt[]}
export const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n))
export const angle=(a:number)=>Math.atan2(Math.sin(a),Math.cos(a))
export const dist=(a:Pt,b:Pt)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const start:Pt=[14.25,-8.1],homeCar:[number,number,number]=[16.43,-7.42,Math.PI-.01]
export function heightMap(data:Int16Array){
 if(data.length!==601**2)throw Error('Höjddata saknas')
 return (x:number,z:number)=>{
 const a=clamp(x/5+300,0,599.999),b=clamp(z/5+300,0,599.999),i=Math.floor(a),j=Math.floor(b),k=i+j*601,u=a-i,v=b-j
 // The ground mesh uses the same diagonal interpolation.
 return (u+v<=1?data[k]*(1-u-v)+data[k+1]*u+data[k+601]*v:data[k+602]*(u+v-1)+data[k+1]*(1-v)+data[k+601]*(1-u))/100
 }
}
export function nearest(d:Data,x:number,z:number,main=false){
 let best=Infinity,road=d.r[0],point:Pt=[0,0],yaw=0
 for(const r of d.r){
  if(!r.n||main&&!['residential','tertiary','unclassified','living_street'].includes(r.k))continue
  for(let i=1;i<r.p.length;i++){
   const [u,v]=r.p[i-1],a=r.p[i][0]-u,b=r.p[i][1]-v,t=clamp(((x-u)*a+(z-v)*b)/(a*a+b*b||1),0,1),p=u+t*a,q=v+t*b,l=(x-p)**2+(z-q)**2
   if(l<best){best=l;road=r;point=[p,q];yaw=Math.atan2(a,b)}
  }
 }
 return {road,point,yaw,distance:Math.sqrt(best)}
}
export function boundary(x:number,z:number){
 return Math.min(x+782.85+.00065*z,586.4-.00032*z-x,z+1054.08-.00048*x,560.83+.00048*x-z)
}
type Obstacle=[number,number,number,number,number,boolean,boolean?]
export class Sim{
 world=new RAPIER.World({x:0,y:0,z:0})
 data:Data; ground:(x:number,z:number)=>number
 x=start[0];z=start[1];yaw=1.28;cars:[number,number,number][]
 id=-1;speed=0;steer=0;lift=0;vy=0;drift=0;stride=0;moving=0;edge=false
 body:RAPIER.RigidBody;shape:RAPIER.Collider
 photoCar=0
 photoColliders:((s:Sim)=>void)|null=null
 field=new Map<string,Obstacle[]>();fixed:RAPIER.Collider[]=[];cell=''
 constructor(data:Data,ground:(x:number,z:number)=>number){
  this.data=data;this.ground=ground;this.cars=[[...homeCar],...data.cars.map(a=>[...a] as [number,number,number])]
  let synthetic=false
  const add=(x:number,z:number,w:number,h=0,yaw=0,round=true)=>{
   const key=Math.floor(x/32)+','+Math.floor(z/32)
   if(!this.field.has(key))this.field.set(key,[])
   this.field.get(key)!.push([x,z,w,h,yaw,round,synthetic])
  }
  const lines=(p:Pt[],w:number,close=false)=>{
   for(let i=1;i<p.length+(close?1:0);i++){
    const [x,z]=p[i-1],[u,v]=p[i%p.length],length=Math.hypot(u-x,v-z),n=Math.ceil(length/12)
    for(let j=0;j<n;j++)add(x+(u-x)*(j+.5)/n,z+(v-z)*(j+.5)/n,w,length/n/2,Math.atan2(u-x,v-z),false)
   }
  }
  data.b.forEach(b=>(b.base||[b.p]).forEach(p=>lines(p,.045,true)))
  data.f.forEach(([k,p])=>lines(p,k=='hedge'?.32:.06))
  synthetic=true
  data.t.forEach(([x,z,k])=>{if(k!=4)add(x,z,.17)})
  synthetic=false
  data.l.forEach(([x,z])=>add(x,z,.09))
  synthetic=true
  data.s.forEach(([x,z])=>add(x,z,.06))
  this.body=this.world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().lockRotations().enabledTranslations(true,false,true).setCcdEnabled(true).setTranslation(this.x,0,this.z))
  this.shape=this.world.createCollider(RAPIER.ColliderDesc.ball(.32),this.body)
  this.refresh()
 }
 refresh(){
  const cx=Math.floor(this.x/32),cz=Math.floor(this.z/32),key=cx+','+cz
  if(this.cell==key)return
  this.cell=key;this.fixed.forEach(c=>this.world.removeCollider(c,false));this.fixed=[]
  const insert=([x,z,w,h,yaw,round,synthetic]:Obstacle)=>{
   if(synthetic&&this.photoColliders)return
   const c=round?RAPIER.ColliderDesc.cylinder(2,w):RAPIER.ColliderDesc.cuboid(w,2,h)
   this.fixed.push(this.world.createCollider(c.setTranslation(x,0,z).setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)}).setFriction(.18)))
  }
  for(let i=cx-1;i<=cx+1;i++)for(let j=cz-1;j<=cz+1;j++)this.field.get(i+','+j)?.forEach(insert)
  this.photoColliders?.(this)
  this.cars.forEach(([x,z,a],i)=>{if(i!=this.id&&(!this.photoColliders||i===this.photoCar))insert([x,z,.91,2.04,a,false])})
 }
 get near(){return this.cars.findIndex(([x,z],i)=>(!this.photoColliders||i===this.photoCar)&&Math.hypot(this.x-x,this.z-z)<3.45)}
 place(x:number,z:number,yaw:number,id=-1){
  this.x=x;this.z=z;this.yaw=yaw;this.id=id;this.speed=this.steer=this.lift=this.vy=this.drift=0
  if(id>=0){this.photoCar=id;this.cars[id]=[x,z,yaw]}
  this.body.setTranslation({x,y:0,z},true);this.body.setLinvel({x:0,y:0,z:0},true)
  this.shape.setShape(id<0?new RAPIER.Ball(.32):new RAPIER.RoundCuboid(.79,.48,1.9,.11))
  this.body.setRotation({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)},true)
  this.cell='';this.refresh();this.world.step()
 }
 toggle(){
  if(this.id<0){const id=this.near;if(id<0)return false;this.place(...this.cars[id],id);return true}
  if(Math.abs(this.speed)>1.3)return false
  for(const s of [1.57,-1.57,2.05,-2.05,Math.PI]){
   const dx=Math.cos(this.yaw)*s,dz=-Math.sin(this.yaw)*s
   const x=this.x+(s===Math.PI?-Math.sin(this.yaw)*2.65:dx),z=this.z+(s===Math.PI?-Math.cos(this.yaw)*2.65:dz)
   if(boundary(x,z)>0&&!this.world.intersectionWithShape({x,y:0,z},{x:0,y:0,z:0,w:1},new RAPIER.Ball(.44),undefined,undefined,this.shape)){
    this.place(x,z,this.yaw);return true
   }
  }
  return false
 }
 reset(){
  const {point,yaw}=nearest(this.data,this.x,this.z,true)
  this.place(...point,Math.abs(angle(yaw-this.yaw))>1.57?yaw+Math.PI:yaw,this.id)
 }
 tick(throttle:number,turn:number,brake:boolean,run:boolean,view:number,jump=false){
  const dt=1/60,car=this.id>=0
  this.refresh()
  if(car){
   const v=this.speed
   this.steer+=(turn-this.steer)*.16
   this.speed=clamp(v+dt*(throttle*(throttle*v<0?14:7.8)-v*(brake?2.45:.115+Math.abs(v)*.005)),-9,32)
   if(!throttle)this.speed=Math.sign(this.speed)*Math.max(0,Math.abs(this.speed)-dt*1.35)
   this.yaw-=this.steer*clamp(v*.27,-1.8,1.8)*dt*(brake?1.38:1)/(1+Math.abs(v)*.032)
   this.drift+=(this.steer*(brake?.56:.027)*Math.min(1,Math.abs(v)/7)-this.drift)*(brake?.13:.075)
  }else{
   this.speed=Math.min(1,Math.hypot(throttle,turn))*(run?6:2.55)
   if(this.speed)this.yaw=view-Math.atan2(turn,throttle)
   if(jump&&!this.lift)this.vy=5.1
   this.vy-=13*dt;this.lift=Math.max(0,this.lift+this.vy*dt);if(!this.lift)this.vy=0
  }
  const a=this.yaw+this.drift,dx=Math.sin(a)*this.speed,dz=Math.cos(a)*this.speed
  const gap=boundary(this.x,this.z),out=boundary(this.x+dx*.1,this.z+dz*.1)<gap
  this.edge=gap<20
  if(out)this.speed=Math.sign(this.speed)*Math.min(Math.abs(this.speed),Math.max(0,gap-1.6)*1.12)
  this.body.setRotation({x:0,y:Math.sin(this.yaw/2),z:0,w:Math.cos(this.yaw/2)},true)
  this.body.setLinvel({x:Math.sin(a)*this.speed,y:0,z:Math.cos(a)*this.speed},true)
  this.world.step()
  const pos=this.body.translation()
  this.moving=Math.hypot(pos.x-this.x,pos.z-this.z)*60;this.stride+=this.moving*dt
  this.x=pos.x;this.z=pos.z
  if(car){
   if(this.moving<Math.abs(this.speed)*.72)this.speed*=.65
   this.cars[this.id]=[this.x,this.z,this.yaw]
  }
 }
}
