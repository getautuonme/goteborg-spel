import type {Catalog} from './register'
import {garden,planting} from './models'
import {resource,type Library} from './surfaces'
import * as T from 'three'
import {Batch,dress,building,white,dark,metal} from './mesh'
import {type Data,type Pt,dist} from './sim'
export const url=(s:string)=>(resource('world/'+s))
const basic=new T.MeshLambertMaterial({vertexColors:false})
function instances(g:T.BufferGeometry,items:[number,number,number,number,number,number,string][],parent:T.Group,shadow=true){
 if(!items.length){g.dispose();return}
 const mesh=new T.InstancedMesh(g,basic,items.length),o=new T.Object3D()
 items.forEach(([x,y,z,w,h,d,c],i)=>{o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.y=x*3;o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(c))})
 mesh.castShadow=shadow;mesh.receiveShadow=true;parent.add(mesh)
}
function sign(text:string,x:number,y:number,z:number,yaw:number,group:T.Group,blue=false,width=2.55){
 const cv=document.createElement('canvas');cv.width=512;cv.height=88
 const ctx=cv.getContext('2d')!
 ctx.fillStyle=blue?'#1e5692':'#fbf8e9';ctx.fillRect(0,0,512,88)
 ctx.fillStyle=ctx.strokeStyle=blue?'white':'#152b36';ctx.lineWidth=5;ctx.strokeRect(5,5,502,78)
 ctx.font='bold 43px Arial';ctx.textAlign='center';ctx.fillText(text,256,59,470)
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace
 const mesh=new T.Mesh(new T.PlaneGeometry(width,width*88/512),new T.MeshBasicMaterial({map}))
 mesh.position.set(x,y,z);mesh.rotation.y=yaw;group.add(mesh);const other=mesh.clone();other.rotation.y+=Math.PI;mesh.translateZ(.09);other.translateZ(.09);group.add(other)
}
function drop(g:T.Group){
 g.removeFromParent()
 g.traverse(o=>{if(o instanceof T.Mesh){if(o.geometry.userData.shared){if(o instanceof T.InstancedMesh)o.dispose();return}o.geometry.dispose();if(o.material.map){o.material.map.dispose()}o.material.userData.edges?.dispose();if(o.material!==basic&&!o.material.vertexColors)o.material.dispose();if(o instanceof T.InstancedMesh)o.dispose()}})
}
export class District {
 art:Library
 data:Data;H:(x:number,z:number)=>number;parent:T.Group
 tiles=new Map<string,T.Group>();blocks=new Map<string,{g:T.Group,level:number}>()
 quality=1;last:Pt=[Infinity,Infinity];pending:Promise<any>[]=[]
 constructor(d:Data,H:(x:number,z:number)=>number,parent:T.Group,art:Library,public book:Catalog,public active:Set<number>){dress(art.cache);this.art=art;this.data=d;this.H=H;this.parent=parent}
 ground(i:number,j:number){
  const g=new T.Group(),cx=i*500,cz=j*500
  const mesh=new T.PlaneGeometry(500,500,100,100);mesh.rotateX(-Math.PI/2)
  const pos=mesh.attributes.position
  for(let n=0;n<pos.count;n++)pos.setY(n,this.H(cx+pos.getX(n),cz+pos.getZ(n)))
  mesh.computeVertexNormals()
  const mat=new T.MeshLambertMaterial({color:'#a1bf71'})
  const get=(key:string)=>this.art.cache.get(key)![0]
  mat.onBeforeCompile=s=>{
   s.uniforms.edges={value:mat.userData.edges};s.uniforms.lawn={value:get('Lawn')};s.uniforms.asphalt={value:get('Street')};s.uniforms.pavers={value:get('Paver')}
   s.uniforms.anchor={value:new T.Vector2(cx,cz)}
   s.fragmentShader='uniform sampler2D lawn,asphalt,pavers,edges;uniform vec2 anchor;\n'+s.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
    #ifdef USE_MAP
    vec2 uv=anchor+vec2(vMapUv.x-.5,.5-vMapUv.y)*500.;
    vec3 base=diffuseColor.rgb;
    float green=base.g-max(base.r,base.b);
    float lum=dot(base,vec3(.22,.65,.13));
    vec3 grass=texture2D(lawn,uv/2.51).rgb;
    vec3 mac=texture2D(lawn,mat2(.64,.77,-.77,.64)*uv/17.6).rgb;
    vec3 road=texture2D(asphalt,uv/4.04).rgb;
    vec3 block=texture2D(pavers,uv/2.).rgb;
    vec3 ground=grass*vec3(.52,1.09,.51)*(.46+lum)*(.77+mac.g*1.8);
    vec3 tarmac=road*vec3(.42,.47,.51)*(.46+lum*3.);
    float stripe=smoothstep(.55,.78,lum);
    vec3 path=mix(tarmac,block*(lum+.4),smoothstep(.275,.34,lum));
    vec3 surface=mix(path,ground,smoothstep(.015,.052,green));
    if(base.r-base.b>.14)surface=road*base*2.2;
    if(base.b-base.r>.21)surface=base;
    vec4 mask=texture2D(edges,vMapUv);
    vec3 info=mask.rgb;
    float rough=clamp(road.g*1.8-.4,-.28,.18);
    float footway=1.-smoothstep(.32,.44,info.g);
    float edgeNoise=(grass.g-.2)*.055*footway+rough*.022;
    float sdf=info.r-.502+edgeNoise;
    float aa=clamp(fwidth(info.r)*.60,.008,.24);
    float onroad=smoothstep(-aa,aa,sdf);
    float soil=footway;
    float drive=smoothstep(.33,.45,info.g)*(1.-smoothstep(.61,.8,info.g));
    vec3 wear=texture2D(asphalt,mat2(.86,.51,-.51,.86)*uv/12.21).rgb;
    vec3 aggregate=road*(.82+wear*.75);
    vec3 paving=mix(aggregate*vec3(.35,.39,.43),block*vec3(.79,.89,.92),drive);
    vec3 trail=mix(aggregate*vec3(.91,.65,.41),grass*vec3(.72,.83,.52),clamp(.22-sdf*1.7,0.,.36));
    paving=mix(paving,trail,soil);
    float paint=smoothstep(.07,.46,info.b)*(.82+rough*.45);
    paving=mix(paving,vec3(.72,.70,.63)*(.89+rough*.35),paint);
    float edgeBand=smoothstep(.004,.16,info.r);
    vec3 verge=grass*vec3(.53,1.21,.51)*(.70+mac.g);
    float roadShoulder=smoothstep(.025,.26,info.r)*smoothstep(.8,.9,info.g);
    verge=mix(verge,road*vec3(.92,.86,.78),roadShoulder);
    vec3 original=mix(surface,base,stripe);
    // Keep grass tufts and gravel separate near the shoulders. The alpha field
    // is baked from the real footprint outlines and tree/hedge positions.
    float influence=smoothstep(.065,.21,info.g);
    vec3 nearGrass=mix(ground,verge,edgeBand);
    vec3 surround=mix(original,nearGrass,max(edgeBand,influence*(1.-smoothstep(.3,.49,info.g))));
    vec3 c=mix(surround,paving,onroad);
    float shade=clamp(mask.a,.21,1.);
    diffuseColor.rgb=c*mix(vec3(.87,.92,.98),vec3(1.),shade)*shade;
    #endif
   `)
  }
  const obj=new T.Mesh(mesh,mat);obj.position.set(cx,0,cz);obj.receiveShadow=true;g.add(obj)
  const loader=new T.TextureLoader()
  const task=Promise.all([loader.loadAsync(url(i+'_'+j+'.webp')),loader.loadAsync(url('edge_'+i+'_'+j+'.png'))]).then(([tex,edges])=>{
   if(!g.parent){tex.dispose();edges.dispose();return}
   edges.anisotropy=4;mat.userData.edges=edges
   tex.anisotropy=4;tex.colorSpace=T.SRGBColorSpace;mat.map=tex;mat.color.set('white');mat.needsUpdate=true
  })
  this.pending.push(task);this.parent.add(g);return g
 }
 update(x:number,z:number,force=false){
  if(!force&&dist(this.last,[x,z])<22)return
  this.last=[x,z]
  const far=[142,215,345][this.quality]
  for(let i=-2;i<2;i++)for(let j=-2;j<2;j++){
   const k=i+'_'+j,d=Math.hypot(Math.max(0,Math.abs(i*500-x)-250),Math.max(0,Math.abs(j*500-z)-250))
   if(d<far&&!this.tiles.has(k))this.tiles.set(k,this.ground(i,j))
   if(d>far+60&&this.tiles.has(k)){drop(this.tiles.get(k)!);this.tiles.delete(k)}
  }
  for(const [k,b] of this.blocks){
   const [u,v]=k.split('_').map(Number)
   if(Math.hypot(u-x,v-z)>far+140||force){drop(b.g);this.blocks.delete(k)}
  }
  for(let u=Math.round(x/100)*100-600;u<=x+650;u+=100)for(let v=Math.round(z/100)*100-600;v<=z+650;v+=100){
   const d=Math.hypot(u-x,v-z)
   if(d>far+75)continue
   const level=d<(this.quality?81:71)?2:d<(this.quality?185:118)?1:0,k=u+'_'+v,old=this.blocks.get(k)
   if(old?.level==level&&level!==2)continue
   if(old)drop(old.g)
   const g=this.block(u,v,level);this.blocks.set(k,{g,level});this.parent.add(g)
  }
 }
 block(u:number,v:number,level:number){
  const data=this.data,H=this.H,inside=(x:number,z:number)=>x>=u-50&&x<u+50&&z>=v-50&&z<v+50
  const g=new T.Group(),b=new Batch()
  const poles:Parameters<typeof instances>[1]=[]
  const pieces:Record<string,Parameters<typeof planting>[3]>={Window:[],Entry:[],Drain:[]}
  for(const house of data.b)if(inside(...house.c)&&house.id!==1412627475&&house.id!==202351511&&!this.active.has(house.id)){
   const close=level===2&&dist(house.c,this.last)<42
   building(b,house,H,level,this.book.hus[house.id],close?pieces:undefined)
   if(level==2&&house.n&&house.n.length<6){
    const p=house.p,mid=p.findIndex((a,i)=>dist(a,p[(i+1)%p.length])>5)
    if(mid>=0){
     const a=p[mid],e=p[(mid+1)%p.length],yaw=-Math.atan2(e[1]-a[1],e[0]-a[0])
     if(house.id==1412627475)sign('2',.97,H(...house.c)+1.58,-4.75,Math.PI,g,false,1.04)
     else sign(house.n,a[0]*.85+e[0]*.15+.12*Math.sin(yaw),H(...house.c)+1.76,a[1]*.85+e[1]*.15+.12*Math.cos(yaw),yaw,g,false,.7)
    }
   }
  }
  for(const [name,places] of Object.entries(pieces))planting(this.art,g,name,places)
  garden(this.art,g,data,H,u,v,level,this.last)
  for(const [k,pts] of data.f)if(k==='fence')for(let i=1;i<pts.length;i++){
   const a=pts[i-1],e=pts[i],l=dist(a,e),n=Math.ceil(l/.137),yaw=Math.atan2(e[0]-a[0],e[1]-a[1])
   for(let j=0;j<n;j++){
    const t=(j+.5)/n,x=a[0]+(e[0]-a[0])*t,z=a[1]+(e[1]-a[1])*t
    if(inside(x,z))b.box(x,H(x,z)+.55,z,.046,1.14,.109,'#b49876',yaw,2)
   }
  }
  if(level===2)for(const road of data.r){
   if(!road.drive||road.id%3!==0||road.id===1412619865)continue
   const [x,z]=road.p[0],end=road.p[road.p.length-1],len=dist([x,z],end)
   if(!inside(x,z)||len<6)continue
   const x1=x+(end[0]-x)*.36+(end[1]-z)/len*1.96,z1=z+(end[1]-z)*.36-(end[0]-x)/len*1.96
   const y=H(x1,z1)
   if(road.id%2){
    b.box(x1,y+.59,z1,.11,1.24,.11,white)
    b.box(x1,y+1.12,z1,.46,.49,.33,'#375862')
   }else{
    b.box(x1,y+.45,z1,.56,.94,.56,'#36534c');b.box(x1,y+.97,z1,.65,.11,.68,'#283d38')
   }
  }
  const candidates=data.r.filter(r=>r.p.some(([x,z])=>Math.abs(x-u)<110&&Math.abs(z-v)<110))
  if(level===2)for(const r of candidates){
   if(r.w<4.2||r.drive)continue
   for(let j=1;j<r.p.length;j++){
    const a=r.p[j-1],e=r.p[j],l=dist(a,e),n=Math.ceil(l/2)
    if(l<.05)continue
    const dx=(e[0]-a[0])/l,dz=(e[1]-a[1])/l
    for(let q=0;q<n;q++){
     const x=a[0]+dx*l*(q+.5)/n,z=a[1]+dz*l*(q+.5)/n
     if(!inside(x,z))continue
     for(const side of [-1,1]){
      const u=x+dz*side*(r.w/2+.085),v=z-dx*side*(r.w/2+.085)
      const crosses=candidates.some(o=>o!==r&&o.p.some(([m,k],i)=>{
       if(!i)return false
       const [p,t]=o.p[i-1]
       if(u<Math.min(p,m)-5||u>Math.max(p,m)+5||v<Math.min(t,k)-5||v>Math.max(t,k)+5)return false
       const along=Math.max(0,Math.min(1,((u-p)*(m-p)+(v-t)*(k-t))/((m-p)**2+(k-t)**2||1)))
       return Math.hypot(u-p-along*(m-p),v-t-along*(k-t))<o.w*.5+1.05
      }))
      if(crosses)continue
      const end=(f:number,w:number,y:number):[number,number,number]=>{
       const px=u+dx*l/n*f+dz*w,pz=v+dz*l/n*f-dx*w
       return [px,H(px,pz)+y,pz]
      }
      b.quad(end(-.51,-.14,.067),end(.51,-.14,.067),end(.51,.14,.067),end(-.51,.14,.067),'#cac8bb')
      b.quad(end(-.51,-.14*side,.067),end(.51,-.14*side,.067),end(.51,-.14*side,-.04),end(-.51,-.14*side,-.04),'#8f9392')
     }
    }
   }
  }
  if(level)for(const [x,z] of data.l)if(inside(x,z)){
   const h=H(x,z)
   poles.push([x,h+2.9,z,.066,6.1,.066,'#717c7c'])
   b.box(x,h+5.94,z,.34,.15,.78,metal);b.box(x,h+5.85,z,.29,.047,.63,white)
  }
  if(level)for(const [x,z,a,name,speed] of data.s)if(inside(x,z)){
   const h=H(x,z)
   poles.push([x,h+1.3,z,.048,2.65,.048,metal])
   sign(name,x,h+2.52,z,a,g,true)
   if(speed&&level===2){
    for(const [r,c,off] of [[.33,'#d43d33',0],[.26,'#ffcf47',.018]] as const){
     const m=new T.Mesh(new T.CircleGeometry(r,20),new T.MeshBasicMaterial({color:c,side:T.DoubleSide}));m.position.set(x+Math.sin(a)*(.07+off),h+1.85,z+Math.cos(a)*(.07+off));m.rotation.y=a;g.add(m)
    }
    sign(speed,x+.1*Math.sin(a),h+1.85,z+.1*Math.cos(a),a,g,false,.46)
   }
  }
  if(level)for(const [k,x,z,name,a] of data.p)if(inside(x,z)){
   const h=H(x,z)
   if(k==='shelter'){
    b.box(x,h+2.41,z,3.7,.16,1.7,dark,a)
    for(const side of [-1,1])b.box(x+side*1.62*Math.cos(a),h+1.17,z-side*1.62*Math.sin(a),.12,2.4,1.36,'#748e94',a)
    b.box(x,h+.52,z,2.92,.17,.48,'#84564b',a)
   }else if(k=='bus'||k=='school'||k=='kindergarten'){
    poles.push([x,h+1.26,z,.07,2.65,.07,metal]);sign(name,x,h+2.4,z,a,g,k!='bus',k=='bus'?2.4:4.7)
   }else if(k=='playground'){
    for(const dx of [-1.4,1.4])b.box(x+dx,h+1.1,z,.17,2.25,.17,'#c85538')
    b.box(x,h+2.26,z,3.1,.19,.2,'#efb842')
    for(const dx of [-.35,.35])b.box(x+dx,h+1.41,z,.034,1.7,.034,metal)
    b.box(x,h+.52,z,.9,.14,.5,dark)
   }else b.box(x,h+.46,z,k=='bench'?1.9:.54,.9,.48,'#805941',a)
  }
  if(u==100&&v==-400&&level){
   const h=H(76,-358),a=2.598
   const sx=99.5,sz=-360.78,sy=H(sx,sz)+2.6
   for(const d of [-1.85,1.85]){
    const x=sx+Math.cos(a)*d,z=sz-Math.sin(a)*d,y=H(x,z)
    poles.push([x,(y+sy)/2,z,.064,sy-y+.18,.064,metal])
   }
   sign('Backatorpsskolan',sx,sy,sz,a,g,true,5.25)
   for(let j=0;j<5;j++){
    const x=74+j*1.35,z=-377.23+j*.816,y=H(x,z)
    b.box(x,y+.67,z,.16,1.37,.16,'#445765')
    b.box(x,y+1.24,z,.88,.14,.42,['#ec9b36','#5c9b9d','#c6673f','#488284','#daa348'][j],a)
   }
  }
  if(b.p.length){const m=b.mesh();m.castShadow=level===2;g.add(m)}
  instances(new T.CylinderGeometry(.72,1,1,7),poles,g,level===2)
  return g
 }
}
