import * as THREE from 'three'
import { gsap } from 'gsap'
import {composition,fetchArt,makeLettering} from './art.js'
import {buildFacade} from './architecture.js'
import {buildSalon} from './lake.js'
import {buildDoors} from './doors.js'
import {duration,shot} from './motion.js'

function release(scene) {
  const objects=new Set()
  scene.traverse(obj=>{
    if(!obj.isMesh) return
    objects.add(obj.geometry)
    objects.add(obj.material)
    if(obj.material.map) objects.add(obj.material.map)
  })
  objects.forEach(obj=>obj.dispose())
}

function setUp(renderer,c,art) {
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(
    2*Math.atan(c.view/(2*c.lens))*180/Math.PI,c.aspect,1,10*c.lens)
  const eye=c.H*.47
  const horizon = (c.view/2 - c.bottom+c.base-eye)/c.view
  const sun=new THREE.DirectionalLight(0xfff5de,2.64)
  sun.position.set(-3.0,4.8,5.7)
  const bounce=new THREE.DirectionalLight(0xe3f7ff,.69)
  bounce.position.set(3,1,-1)
  scene.add(new THREE.HemisphereLight(0xe5f6ff,0xcfdbed,1.83),sun,bounce)
  scene.background=new THREE.Color(0xe5ded5)
  buildFacade(scene,c,art.front)
  const salon=buildSalon(scene,c,art,eye)
  const doors=buildDoors(scene,c,art)
  return {
    draw(t,scroll) {
      const state=shot(t,c.aspect)
      camera.position.set(0,eye,c.lens*state.distance)
      camera.setViewOffset(c.span,c.view,0,c.view*(scroll*.032-horizon*state.offset),c.span,c.view)
      doors(state,t)
      salon(state,t)
      renderer.render(scene,camera)
    },
    dispose(){ release(scene) }
  }
}

// For hardware with WebGL disabled, dissolve between original stills.
function stills(canvas,c,art) {
  const ctx=canvas.getContext('2d',{alpha:false})
  const script=makeLettering(c,true)
  return {
    draw(t) {
      const {width:w,height:h}=canvas
      const s=h/c.view
      const a=THREE.MathUtils.smoothstep(t,1.05,3.2)
      const k=1+.12*THREE.MathUtils.smoothstep(t,.1,3.5)
      const fit=Math.max(w/(art.front.width*c.stretch),s)
      ctx.save()
      ctx.translate(w/2,h*.6)
      ctx.scale(k,k)
      ctx.translate(-w/2,-h*.6)
      ctx.drawImage(art.front,w/2-c.cx*c.stretch*fit,-c.top*s,art.front.width*c.stretch*fit,c.height*s)
      ctx.drawImage(script,w/2-c.R*fit,(c.crown-c.top)*s,c.R*2*fit,c.H*s)
      ctx.restore()
      if (a>0) {
        const img=art.inside
        const z=Math.max(w/img.width,h/img.height)*(1+.13*t/duration)
        ctx.globalAlpha=a
        ctx.drawImage(img,(w-img.width*z)/2,(h-img.height*z)/2,img.width*z,img.height*z)
        const b=THREE.MathUtils.smoothstep(t,4.75,7.1)
        if (b>0) {
          const photo=art.lake
          const scale=Math.max(w/photo.width,h/photo.height)*(1+.06*THREE.MathUtils.smoothstep(t,5.55,duration))
          ctx.globalAlpha=b
          ctx.drawImage(photo,(w-photo.width*scale)/2,(h-photo.height*scale)/2,photo.width*scale,photo.height*scale)
        }
        ctx.globalAlpha=1
      }
    },dispose(){}
  }
}

export function createStage(canvas,onState,onTime) {
  const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,powerPreference:'high-performance'})
  const renderer=gl ? new THREE.WebGLRenderer({canvas,context:gl,antialias:true}) : null
  canvas.dataset.renderer = renderer ? 'three' : 'still'
  const travel = {time:0,scroll:0}
  let current=null,token=0,tween,frame,disposed=false,phase='loading'
  let size=''
  function status(next) {
    phase=next
    onState(next)
  }
  function render(){
    current?.draw(travel.time,travel.scroll)
    onTime(travel.time,travel.scroll)
  }
  async function resize(force=false) {
    const {clientWidth:w,clientHeight:h}=canvas
    if (!w || !h || disposed) return
    const dpr=Math.min(window.devicePixelRatio||1, 2.5, Math.sqrt(3000000/(w*h)))
    const target=w+'x'+h+'@'+dpr
    if(!force && size===target) return
    const request=++token
    size=target
    const c=composition(w/h)
    try {
      const art=await fetchArt(c,!!renderer)
      if(request!==token || disposed) return
      if(renderer) {
        renderer.setPixelRatio(dpr)
        renderer.setSize(w,h,false)
      } else {
        canvas.width=w*dpr
        canvas.height=h*dpr
      }
      const next = renderer ? setUp(renderer,c,art) : stills(canvas,c,art)
      current?.dispose()
      current=next
      render()
      if(phase==='loading') status('ready')
    } catch(error) {
      console.error(error)
      status('error')
    }
  }
  const observer=new ResizeObserver(()=>{
    cancelAnimationFrame(frame)
    frame=requestAnimationFrame(()=>resize())
  })
  observer.observe(canvas)
  const restore=()=>resize(true)
  canvas.addEventListener('webglcontextrestored',restore)
  resize()
  function play() {
    if(phase!=='ready') return
    status('opening')
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    tween=gsap.to(travel,{
      time:duration, duration:reduced ? .01 : duration, ease:'none',
      onUpdate:render, onComplete:()=>status('open'),
    })
  }
  function reset() {
    tween?.kill()
    travel.time=travel.scroll=0
    render()
    status('ready')
  }
  function visibility(){
    if (document.hidden) tween?.pause()
    else if(phase==='opening') tween?.resume()
  }
  document.addEventListener('visibilitychange',visibility)
  return {
    play,reset,
    setScroll(value){
      travel.scroll=Math.min(1,Math.max(0,value))
      if (phase==='open') render()
    },
    dispose(){
      disposed=true
      tween?.kill()
      cancelAnimationFrame(frame)
      observer.disconnect()
      document.removeEventListener('visibilitychange',visibility)
      canvas.removeEventListener('webglcontextrestored',restore)
      current?.dispose()
      renderer?.dispose()
    }
  }
}
