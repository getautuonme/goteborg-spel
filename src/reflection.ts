import * as T from 'three'
/** Photograph the game's own surroundings for static glazing during the local art build. */
export function probe(renderer:T.WebGLRenderer,scene:T.Scene,p:T.Vector3){
 const cube=new T.WebGLCubeRenderTarget(384,{type:T.HalfFloatType})
 const observer=new T.CubeCamera(.075,350,cube)
 observer.position.copy(p)
 const shadows=renderer.shadowMap.autoUpdate
 renderer.shadowMap.autoUpdate=false
 try{
  observer.update(renderer,scene)
  const surface=new T.WebGLRenderTarget(1024,512,{depthBuffer:false})
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{probe:{value:cube.texture}},
   vertexShader:`varying vec2 st;
    void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   fragmentShader:`uniform samplerCube probe;
    varying vec2 st;
    void main(){
     float phi=(.5-st.y)*3.14159265, theta=(st.x-.5)*6.2831853;
     vec3 ray=vec3(cos(phi)*cos(theta),sin(phi),cos(phi)*sin(theta));
     vec3 c=max(vec3(0.),textureCube(probe,ray).rgb);
     gl_FragColor=vec4(pow(c/(.84+c),vec3(1./2.2)),1.);
    }`
  }))
  const stage=new T.Scene();stage.add(quad)
  renderer.setRenderTarget(surface)
  renderer.render(stage,new T.OrthographicCamera(-1,1,1,-1,0,2))
  const pixels=new Uint8Array(1024*512*4)
  renderer.readRenderTargetPixels(surface,0,0,1024,512,pixels)
  const cv=document.createElement('canvas');cv.width=1024;cv.height=512
  const ctx=cv.getContext('2d')!
  ctx.putImageData(new ImageData(new Uint8ClampedArray(pixels.buffer),1024,512),0,0)
  quad.geometry.dispose();quad.material.dispose();surface.dispose()
  return cv.toDataURL('image/webp',.95)
 }finally{
  renderer.setRenderTarget(null);renderer.shadowMap.autoUpdate=shadows;cube.dispose()
 }
}
