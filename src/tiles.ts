type V=[number,number,number]
/** Clip each pair of tile flanks to a convex fragment of the actual roof.
 * Interpolation uses all three coordinates so the relief follows the pitch
 * even at non-rectangular eaves, wings, dormers and shared internal edges. */
export function cover(face:V[],dx:number,dz:number,emit:(a:V,b:V,c:V)=>void){
 if(face.length<3)return
 const u=([x,,z]:V)=>x*dx+z*dz
 const clip=(poly:V[],line:number,dir:number)=>{
  const out:V[]=[]
  for(let i=0;i<poly.length;i++){
   const p=poly[i],q=poly[(i+1)%poly.length]
   const a=dir*(u(p)-line),b=dir*(u(q)-line)
   if(a>=0)out.push([...p])
   if(a*b<0){const t=a/(a-b);out.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1]),p[2]+t*(q[2]-p[2])])}
  }
  return out
 }
 const ordinates=face.map(u),width=.062,step=.246
 const first=Math.floor(Math.min(...ordinates)/step),last=Math.ceil(Math.max(...ordinates)/step)
 for(let n=first;n<=last;n++){
  const center=n*step
  for(const dir of [-1,1]){
   const piece=clip(clip(face,center,dir),center+dir*width,-dir)
   for(const p of piece){
    const rise=.036*Math.max(0,1-Math.abs(u(p)-center)/width)
    p[1]+=rise
   }
   for(let i=2;i<piece.length;i++)emit(piece[0],piece[i-1],piece[i])
  }
 }
}
