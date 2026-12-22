import {Matrix4,Vector3} from 'three'

type Grid={model:string,lon:number,lat:number,dx:number,dy:number,points:number[][]}
type City={west:number,north:number,width:number,height:number}
type Ground=(x:number,z:number)=>number
const rad=Math.PI/180
const phi=57.7575361*rad,lambda=11.9691502*rad
// EPSG:3007 including its 150 km false easting, from project(11.9691502, 57.7575361).
export const east=148163.448731876,north=6404278.54973996
const a=6378137,f=1/298.257222101,e2=f*(2-f)
const sp=Math.sin(phi),cp=Math.cos(phi),sl=Math.sin(lambda),cl=Math.cos(lambda)
const nu=a/Math.sqrt(1-e2*sp*sp),rho=nu*(1-e2)/(1-e2*sp*sp)
const gamma=Math.atan(Math.tan(lambda-12*rad)*sp),c=Math.cos(gamma),s=Math.sin(gamma)

export function undulation(g:Grid,lon:number,lat:number){
 const x=(lon-g.lon)/g.dx,y=(g.lat-lat)/g.dy
 const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j
 const blend=(k:number)=>g.points[k][i]*(1-u)+g.points[k][i+1]*u
 const n=blend(j)*(1-v)+blend(j+1)*v
 if(g.model!=='SWEN17_RH2000'||!Number.isFinite(n)||n<20||n>50)throw Error('Ogiltig geoid')
 return n
}
export function localFrame(g:Grid){
 const N=undulation(g,lambda/rad,phi/rad)
 const up=new Vector3(cp*cl,cp*sl,sp)
 const E=new Vector3(-sl,cl,0),northVec=new Vector3(-sp*cl,-sp*sl,cp)
 const X=E.clone().multiplyScalar(c).addScaledVector(northVec,-s)
 const Z=northVec.clone().multiplyScalar(-c).addScaledVector(E,-s)
 const O=new Vector3((nu+N)*cp*cl,(nu+N)*cp*sl,(nu*(1-e2)+N)*sp)
 // ECEF -> grid east, tangent up above RH 2000 at origin, grid south.
 const matrix=new Matrix4().set(
  X.x,X.y,X.z,-X.dot(O), up.x,up.y,up.z,-up.dot(O), Z.x,Z.y,Z.z,-Z.dot(O), 0,0,0,1)
 const correction=(x:number,z:number)=>{
  const e=c*x-s*z,n=-s*x-c*z
  const geoid=undulation(g,(lambda+e/(nu*cp))/rad,(phi+n/rho)/rad)
  return geoid-N-e*e/(2*nu)-n*n/(2*rho)
 }
 return {matrix,N,correction}
}
export function cityHeight(meta:City,data:Int16Array,aws:Ground):Ground{
 const {width,height,west,north:top}=meta
 if(data.length!==width*height)throw Error('Fel rasterstorlek')
 return (x,z)=>{
  const a=(east+x-west)*2-.5,b=(top-north+z)*2-.5
  const i=Math.floor(a),j=Math.floor(b),k=j*width+i,u=a-i,v=b-j
  if(i<0||j<0||i+1>=width||j+1>=height)return aws(x,z)
  const p=data[k],q=data[k+1],r=data[k+width],t=data[k+width+1]
  if(Math.min(p,q,r,t)===-32768)return aws(x,z)
  return ((p*(1-u)+q*u)*(1-v)+(r*(1-u)+t*u)*v)/100
 }
}
export async function loadGeo(url:(s:string)=>string,aws:Ground){
 const get=async(name:string)=>{
  const r=await fetch(url(name),{signal:AbortSignal.timeout(20000)})
  if(!r.ok)throw Error('Höjddata saknas')
  return r
 }
 const meta:{geoid:Grid,city:City|null}=await (await get('geo.json')).json()
 const {matrix,correction}=localFrame(meta.geoid)
 let h=aws
 if(meta.city)try{
  const values=new Int16Array(await (await get('city.bin')).arrayBuffer())
  h=cityHeight(meta.city,values,aws)
 }catch{h=aws}
 const source=h===aws?'Mark från AWS Terrain Tiles (reserv).':'Göteborgs Stad, Höjdmodell 2022. AWS vid luckor.'
 return {matrix,source,ground:(x:number,z:number)=>h(x,z)+correction(x,z)}
}
