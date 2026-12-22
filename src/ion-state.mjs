// Only renderer visibility and attribution events affect the mode. Never inspect tile geometry.
export function streamState(){
 let emptySince=null,terminal='',displayed=false
 return {
  fail(why){terminal||=why||'offline'},
  frame(now,visible,attributed){
   if(!terminal&&visible&&attributed){emptySince=null;displayed=true;return 'google'}
   emptySince??=now
   if(now-emptySince>(displayed?7000:35000))terminal||=visible?'source':'area'
   return terminal||'loading'
  }
 }
}
export const errorTargets=[24,12,6]
export function compass(yaw){
 const bearing=((180-yaw*180/Math.PI)%360+360)%360
 return ['N','NO','O','SO','S','SV','V','NV'][Math.round(bearing/45)%8]+' '+String(Math.round(bearing)%360).padStart(3,'0')+'°'
}
