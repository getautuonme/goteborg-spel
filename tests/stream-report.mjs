// A bounded summary for the live check only. Never retain a URL, response body,
// request headers, session identifier, exception text or provider content.
import {endpoint,errors} from '../src/ion-session.mjs'

export function streamReport(){
 const http={ion:{},root:{},tiles:{}}
 function observe(url,status){
  if(!Number.isInteger(status)||status<0||status>599)return
  const u=new URL(url)
  let bucket
  if(url===endpoint)bucket=http.ion
  else if(u.hostname==='tile.googleapis.com'||/(^|\.)cesium\.(com|ion)$/.test(u.hostname)){
   bucket=/\/(root|tileset)\.json$/i.test(u.pathname)?http.root:http.tiles
  }else return
  // Zero represents a request that did not complete, including an abort.
  bucket[status]=(bucket[status]||0)+1
 }
 function snapshot(layer,reason){
  const count=n=>Number.isSafeInteger(n)&&n>=0?n:0
  return {http,reason:Object.keys(errors).find(k=>reason==='Reservgrafik · '+errors[k])||'',
   manifests:count(layer?.manifests),models:count(layer?.models),visible:count(layer?.visible),
   updates:count(layer?.updates),elapsedMs:count(layer?.elapsedMs)}
 }
 return {observe,snapshot}
}
