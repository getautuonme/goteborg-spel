// An empty viewport can mean that the renderer is still traversing subtrees.
// Only completed work extends startup. Requests, frames and retries do not.
const idleLimit=35000,startupLimit=90000,gapLimit=7000
export function streamState(){
 let emptySince=null,lastProgress=null,terminal='',displayed=false
 return {
  fail(why){terminal||=why||'offline'},
  progress(now){
   if(!terminal&&!displayed)lastProgress=now
  },
  frame(now,visible,attributed){
   if(terminal)return terminal
   if(visible&&attributed){emptySince=null;displayed=true;return 'google'}
   emptySince??=now
   const elapsed=now-emptySince
   if(displayed){
    if(elapsed>gapLimit)terminal=visible?'source':'area'
   }else if(visible){
    if(elapsed>idleLimit)terminal='source'
   }else if(elapsed>=startupLimit||now-(lastProgress??emptySince)>idleLimit){
    terminal='timeout'
   }
   return terminal||'loading'
  }
 }
}
export const errorTargets=[24,12,6]
export function compass(yaw){
 const bearing=((180-yaw*180/Math.PI)%360+360)%360
 return ['N','NO','O','SO','S','SV','V','NV'][Math.round(bearing/45)%8]+' '+String(Math.round(bearing)%360).padStart(3,'0')+'°'
}
