import {cover} from './tiles'
import * as T from 'three'
import type {RecordInfo} from './register'
import earcut from 'earcut'
import {dist,type Building,type Pt} from './sim'
export type V=[number,number,number]
const colors=new Map<string,T.Color>()
export const white='#fff7e6',dark='#293442',metal='#53616a'
export const painted=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
export function dress(cache:Map<string,T.Texture[]>){
 painted.onBeforeCompile=shader=>{
  shader.uniforms.masonry={value:cache.get('Brick')![0]}
  shader.uniforms.boards={value:cache.get('Ivory')![0]}
  shader.uniforms.clay={value:cache.get('Clay')![0]}
  shader.uniforms.stone={value:cache.get('Street')![0]}
  shader.vertexShader='attribute float kind; varying float matId; varying vec3 wp; varying vec3 faceAxis;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nmatId=kind;wp=position;faceAxis=normal;')
  shader.fragmentShader='uniform sampler2D masonry,boards,clay,stone; varying float matId;varying vec3 wp,faceAxis;\n'+shader.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec2 facade=vec2(dot(wp.xz,vec2(faceAxis.z,-faceAxis.x)),-wp.y);
   if(matId>2.5){
    vec3 tile=texture2D(clay,wp.xz/2.5).rgb;
    diffuseColor.rgb*=min(vec3(2.),.22+tile*vec3(2.4,6.,9.));
   }else if(matId>1.5){
    float grain=texture2D(boards,facade/1.65).r;
    diffuseColor.rgb*=(.68+1.7*grain)*(.69+.31*smoothstep(.0,.045,fract(facade.x*7.)));
   }else if(matId>.5){
    vec3 brick=texture2D(masonry,facade/1.95).rgb;
    diffuseColor.rgb*=min(vec3(1.65),brick*vec3(2.1,2.92,4.6));
   }else{
    vec2 coords=abs(faceAxis.y)>.6?wp.xz:facade;
    diffuseColor.rgb*=.72+texture2D(stone,coords/3.7).rgb*1.18;
   }`)
 }
}
export class Batch{
 p:number[]=[];c:number[]=[];k:number[]=[]
 tri(a:V,b:V,c:V,color:string,kind=0){
  let col=colors.get(color);if(!col){col=new T.Color(color);colors.set(color,col)}
  this.p.push(...a,...b,...c)
  for(let i=0;i<3;i++){this.c.push(col.r,col.g,col.b);this.k.push(kind)}
 }
 quad(a:V,b:V,c:V,d:V,color:string,kind=0){this.tri(a,b,c,color,kind);this.tri(a,c,d,color,kind)}
 box(x:number,y:number,z:number,w:number,h:number,l:number,c:string,a=0,kind=0){
  const u=Math.cos(a)*w/2,v=-Math.sin(a)*w/2,m=Math.sin(a)*l/2,n=Math.cos(a)*l/2
  const p:V[]=[[x-u-m,y-h/2,z-v-n],[x-u+m,y-h/2,z-v+n],[x+u+m,y-h/2,z+v+n],[x+u-m,y-h/2,z+v-n]]
  const t=p.map(([x,y,z]):V=>[x,y+h,z])
  for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(p[i],p[j],t[j],t[i],c,kind)}
  this.quad(t[0],t[1],t[2],t[3],c);this.quad(p[3],p[2],p[1],p[0],c)
 }
 mesh(mat:T.Material=painted){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(this.p,3));g.setAttribute('color',new T.Float32BufferAttribute(this.c,3));g.setAttribute('kind',new T.Float32BufferAttribute(this.k,1));g.computeVertexNormals()
  const m=new T.Mesh(g,mat);m.castShadow=true;m.receiveShadow=true;return m
 }
}
const styles=['#d09a6b','#ad5746','#efdfbf','#c7ad81','#d7dace','#c07850','#ab5541','#ebc881','#aab5ac']
const roofs=['#414654','#633c36','#a84e33','#3d444b','#965242','#934632','#464453','#703c30','#ae6044']
export function building(batch:Batch,b:Building,H:(x:number,z:number)=>number,detail:number,record:RecordInfo,pieces?:Record<string,[number,number,number,number,number,number,number][]>){
 const home=b.id==1412627475,garage=b.id==202351511||b.low,pts=b.p,style=home?0:b.style
 const ground=H(...b.c),h=Number(record.höjd)||b.h,wall=ground+h
 const color=/^#[0-9a-f]{6}$/i.test(record.färg)?record.färg:b.k=='school'?'#bd6643':home?'#dbac72':garage&&b.id==202351511?'#d8ae74':styles[style],roof=home?'#3b3d46':roofs[style]
 const flat=['apartments','sports_centre','service'].includes(b.k)||record.tak=='flat'
 let index=0,len=0,area=0
 for(let i=0;i<pts.length;i++){
  const p=pts[i],q=pts[(i+1)%pts.length],l=dist(p,q)
  if(l>len){index=i;len=l}
  area+=p[0]*q[1]-p[1]*q[0]
 }
 const p=pts[index],q=pts[(index+1)%pts.length],nx=(p[1]-q[1])/len,nz=(q[0]-p[0])/len
 const axis=([x,z]:Pt)=>x*nx+z*nz
 const min=Math.min(...pts.map(axis)),max=Math.max(...pts.map(axis)),half=(max-min)/2,mid=min+half
 const peak=flat?0:Math.min(home?1.62:garage?.95:2.5,half*(home?.3:.44))
 const top=(p:Pt)=>wall+peak*(1-Math.abs(axis(p)-mid)/(half||1))
 const split=(a:Pt,b:Pt):Pt=>{let t=(mid-axis(a))/(axis(b)-axis(a));return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]}
 const vertex=(p:Pt,y:number):V=>[p[0],y,p[1]]
 const over=([x,z]:Pt):V=>[x+(x-b.c[0])*.65/Math.max(3,len),top([x,z])+.09,z+(z-b.c[1])*.65/Math.max(3,len)]
 const tris=earcut(pts.flat())
 for(let i=0;i<tris.length;i+=3){
  const tri=tris.slice(i,i+3).map(k=>pts[k])
  for(const s of [-1,1]){
   const poly:Pt[]=[]
   tri.forEach((v,j)=>{const u=tri[(j+1)%3]
    if((axis(v)-mid)*s>=0)poly.push(v)
    if((axis(v)-mid)*(axis(u)-mid)<0)poly.push(split(v,u))
   })
   if(!flat&&pieces)cover(poly.map(over),nz,-nx,(a,b,c)=>batch.tri(a,b,c,roof,3))
   for(let j=2;j<poly.length;j++)batch.tri(over(poly[0]),over(poly[j-1]),over(poly[j]),roof,flat?0:3)
  }
 }
 if(b.base)for(const ring of b.base)ring.forEach((a,i)=>{
  const e=ring[(i+1)%ring.length];batch.quad(vertex(a,H(...a)-1),vertex(e,H(...e)-1),vertex(e,ground+3),vertex(a,ground+3),color)
 })
 pts.forEach((a,i)=>{
  const e=pts[(i+1)%pts.length],l=dist(a,e);if(l<.05)return
  const dx=(e[0]-a[0])/l,dz=(e[1]-a[1])/l,ox=dz*Math.sign(area),oz=-dx*Math.sign(area),rot=-Math.atan2(dz,dx)
  const module=(name:string,u:number,y:number,w=1,height=1)=>pieces![name].push([a[0]+dx*u+ox*.018,ground+y,a[1]+dz*u+oz*.018,w,height,1,Math.atan2(ox,oz)])
  const put=(u:number,y:number,out:number,w:number,h:number,d:number,col:string,k=0)=>batch.box(a[0]+dx*u+ox*out,ground+y,a[1]+dz*u+oz*out,w,h,d,col,rot,k)
  const bottom=b.base?ground+2.9:Math.min(ground,H(...a),H(...e))-1.4
  batch.quad(vertex(a,bottom),vertex(e,bottom),vertex(e,wall),vertex(a,wall),color,['brick','tegel'].includes(record.fasad)?1:['träpanel','wood'].includes(record.fasad)?2:0)
  const edge=[a,e];if((axis(a)-mid)*(axis(e)-mid)<0)edge.splice(1,0,split(a,e))
  for(let j=1;j<edge.length;j++){
   const u=edge[j-1],v=edge[j]
   batch.quad(vertex(u,wall),vertex(v,wall),vertex(v,top(v)),vertex(u,top(u)),white,detail?2:0)
   batch.quad(vertex(u,top(u)),vertex(v,top(v)),over(v),over(u),dark)
   const A=over(u),B=over(v)
   batch.quad(A,B,[B[0],B[1]-.14,B[2]],[A[0],A[1]-.14,A[2]],white)
  }
  if(!detail||l<1.4)return
  if(!b.base)put(l/2,.095,.013,l,.26,.055,'#87837e')
  if(Math.abs(axis(a)-axis(e))<.5){
   put(l/2,h-.05,.26,l+.35,.105,.14,metal)
   if(pieces)module('Drain',.22,0,1,h);else if(detail===2)put(.22,h/2,.09,.085,h,.09,metal)
  }
  if(garage)return
  const front=b.k==='school'?l>15:i===index
  const floors=Math.min(12,Math.max(1,Number(record.våningar)||Math.round((h-.2)/3))),count=Math.max(1,Math.floor(l/2.95)),cell=l/count
  for(let j=b.base?1:0;j<floors;j++)for(let n=0;n<count;n++){
   const u=(n+.5)*cell,y=j*(h/floors)+1.62,w=Math.min(cell*.67,1.65)
   if(front&&n===Math.floor(count/2)&&!j){
    if(pieces){module('Entry',u,0);continue}
    put(u,1.28,.07,1.32,2.43,.14,white);put(u,1.23,.16,1.07,2.21,.08,home?'#fffef7':'#4d585d')
    put(u,1.83,.21,.76,.58,.04,'#567483');put(u+.4,1.07,.23,.14,.08,.08,'#b59669')
    if(b.k==='school'){
     put(u,2.52,1,4.2,.19,2.36,'#3c6475')
     for(const side of [-1.76,1.76])put(u+side,1.24,2.05,.14,2.55,.14,'#2c5355')
    }
    if(home){
     for(let step=0;step<3;step++)put(u,.08*(step+1),1.25-step*.38,1.88,.16*(step+1),.47,'#aaa7a0')
     put(u,.23,.32,1.88,.46,.58,'#b8b7b1')
     for(const side of [-.94,.94]){
      for(let j=0;j<7;j++)put(u+side,.77,.24+j*.205,.075,1.13,.075,white)
      put(u+side,1.34,.86,.12,.11,1.46,white)
     }
     put(u,2.62,.66,2.46,.16,1.45,white);put(u,2.74,.66,2.56,.11,1.5,roof)
     for(const s of [-1,1])put(u+s*1.04,1.48,.96,.095,2.25,.095,white)
    }
   }else{
    if(pieces){module('Window',u,y,w/1.63);continue}
    put(u,y,.045,w,1.43,.09,white)
    put(u,y,.102,w-.14,1.27,.035,['#27363b','#445359','#3f4446','#485257'][(i+n+j)%4])
    put(u,y,.128,.049,1.27,.025,white)
    if(detail===2){
     put(u,y,.137,.064,1.31,.042,white);put(u,y+.32,.14,w-.14,.052,.044,white)
     put(u,y-.72,.135,w+.13,.075,.27,'#edecdf')
     put(u-w*.34,y-.12,.13,w*.11,.95,.018,'#a6babf')
    }
   }
  }
  if(home)put(l/2,h-.28,.046,l,.56,.11,white,2)
 })
 if(detail&&garage){
  for(const [x,z,dx,dz,w] of record.portar){
   const yaw=-Math.atan2(dz,dx),len=Math.hypot(dx,dz),ox=dz*Math.sign(area)/len,oz=-dx*Math.sign(area)/len
   const base=H(x,z),high=Math.min(2.22,wall-base-.08)
   if(high<1.45)continue
   const panel=(out:number,y:number,width:number,height:number,depth:number,col:string,kind=0)=>
    batch.box(x+ox*out,y,z+oz*out,width,height,depth,col,yaw,kind)
   panel(.014,base+high*.5-.06,w,high+.12,.028,white)
   panel(.029,base+high*.5-.103,w-.18,high+.025,.016,'#d7d5c7',2)
   if(detail===2){
    for(let y=.35;y<high-.12;y+=.382)panel(.041,base+y,w-.19,.01,.009,metal)
    panel(.049,base+high*.35,.244,.039,.02,dark)
   }
  }
 }
 if(detail&&!flat&&!garage&&len>6){
  const [x,z]=b.c;batch.box(x,wall+peak+.22,z,.63,1.38,.68,'#845849',0,1);batch.box(x,wall+peak+.94,z,.78,.13,.8,dark)
 }
}
