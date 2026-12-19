import {useEffect} from 'react'
import petalSrc from './images/petal.webp'

const clamp=n=>Math.min(1,Math.max(0,n))
function prepare(canvas){
  const ctx=canvas.getContext('2d')
  return ()=>{
    const w=canvas.clientWidth,h=canvas.clientHeight
    const d=Math.min(devicePixelRatio,1.6,Math.sqrt(1700000/(w*h)))
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
      canvas.width=Math.round(w*d)
      canvas.height=Math.round(h*d)
    }
    ctx.setTransform(d,0,0,d,0,0)
    ctx.clearRect(0,0,w,h)
    return {ctx,w,h}
  }
}
const tallFlames=[[.178,.86],[.265,.907],[.228,.934],[.706,.924],[.759,.89],[.976,.945],[.92,.978],[.16,.12],[.852,.12]]
const wideFlames=[[.096,.893],[.174,.846],[.198,.888],[.767,.87],[.79,.855],[.865,.88],[.905,.84],[.052,.126],[.94,.116]]
const tallLights=[.156,.235,.332,.514,.619,.63,.762,.82]
const wideLights=[.29,.38,.52,.54,.662,.68,.728]

function lights({ctx,w,h},t,vertical){
  ctx.save()
  ctx.globalCompositeOperation='lighter'
  const flames=vertical?tallFlames:wideFlames
  for(const [i,[x,y]] of flames.entries()){
    const glow=.76+.13*Math.sin(i+10*t)+.08*Math.sin(i*2.6+t*19)
    const r=Math.min(w,h)*(.05+(i>6?.035:0))*glow
    const g=ctx.createRadialGradient(x*w,y*h,0,x*w,y*h,r)
    g.addColorStop(0,'rgba(255,186,75,.42)')
    g.addColorStop(.32,'rgba(255,161,53,.16)')
    g.addColorStop(1,'rgba(255,130,26,0)')
    ctx.fillStyle=g
    ctx.fillRect(w*x-r,h*y-r,2*r,2*r)
  }
  // Local glints trace the position of the real shore lights in each photograph.
  const start=vertical?.637:.63,depth=vertical?.124:.094
  for(const x of vertical?tallLights:wideLights){
    for(let j=0;j<30;j++){
      const phase=x*100+j*5.25
      const glint=clamp(Math.sin(phase+t*2.45))
      const k=j/30
      const drift=Math.sin(t*1.8+phase)*(.002+.008*k)
      ctx.fillStyle='rgba(255,193,97,'+(.36*glint*(1-k))+')'
      ctx.fillRect((x+drift)*w,h*(start+k*depth+.001*Math.sin(t+phase)),glint*(.004+.005*k)*w,.45+glint)
    }
  }
  ctx.restore()
}

function wind({ctx,w,h},img,t,offset,sky,limit){
  ctx.save()
  ctx.beginPath()
  ctx.rect(0,limit,w,h)
  ctx.clip()
  if(img.naturalWidth)for(let i=1;i<=(w>800?16:9);i++){
    const phase=i*13.34,z=.38+.62*((i*37)%17)/17
    const u=t*(.052+.066*z)+i*.618+offset*.00012*z
    const x=w*((i*.38197)%1)+Math.sin(u*9+phase)*48*z
    const y=(u%1)*(h+90)-40
    const a=Math.sin(phase+u*24)
    const width=(12+17*z)*(.88+.12*a)
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(phase+u*6+Math.sin(u*12))
    ctx.scale(1,a*.8+.18)
    ctx.globalAlpha=(.25+.54*z)*(x>.25*w&&x<.75*w?.36:1)
    ctx.drawImage(img,-width/2,-width*.375,width,width*.75)
    ctx.restore()
  }
  if(sky<h){
    ctx.fillStyle='#ffe5a2'
    for(let i=1;i<=34;i++){
      const x=w*((i*.71852)%1)+8*Math.sin(t+i)
      const y=sky+h*(1-((i*.3239+t*(.025+i%5*.004))%1))
      ctx.globalAlpha=.54*clamp(.55+.5*Math.sin(t*1.65+i*54))
      ctx.beginPath()
      ctx.arc(x,y,.6+(i%3)*.47,0,Math.PI*2)
      ctx.fill()
    }
  }
  ctx.restore()
}

export function useAtmosphere(ref,onFinale){
  useEffect(()=>{
    const el=ref.current,scroll=el.closest('.scroll-area')
    const final=el.querySelector('.closing')
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const tall=matchMedia('(max-aspect-ratio: 9/10)')
    const layers=[...el.querySelectorAll('.chapter')]
    const breeze=prepare(el.querySelector('.air')),light=prepare(el.querySelector('.reflections'))
    const petal=new Image()
    petal.src=petalSrc
    let request,previous=0,dirty=true,active=false,sky=Infinity,limit=Infinity,ended=false
    function tick(ms){
      request=0
      if(dirty){
        dirty=false
        const height=scroll.clientHeight
        limit=el.getBoundingClientRect().top
        active=limit<height
        for(const layer of layers){
          const b=layer.getBoundingClientRect()
          const progress=clamp((height-b.top)/(height+b.height))
          if(layer===final)sky=b.top
          if(b.top<height*.84 && b.bottom>0){
            layer.classList.add('arrived')
            if(layer===final&&!ended && b.top<height*.52){onFinale(true);ended=true}
          }
          const visible=b.top<height && b.bottom>0
          layer.classList.toggle('in-view',visible)
          if(visible){
            layer.style.setProperty('--drift',motion.matches?'0px':((progress-.5)*65).toFixed(2)+'px')
            layer.style.setProperty('--evening',motion.matches?1:clamp((progress-.12)*1.65))
          }
        }
      }
      if(!active||motion.matches||document.hidden){
        breeze()
        light()
        return
      }
      if(ms-previous>32){
        previous=ms
        wind(breeze(),petal,ms*.001,scroll.scrollTop,sky,Math.max(0,limit))
        if(sky<scroll.clientHeight)lights(light(),ms*.001,tall.matches)
      }
      request=requestAnimationFrame(tick)
    }
    function update(){
      dirty=true
      if(!request)request=requestAnimationFrame(tick)
    }
    const ro=new ResizeObserver(update)
    ro.observe(scroll)
    ro.observe(el)
    scroll.addEventListener('scroll',update,{passive:true})
    document.addEventListener('visibilitychange',update)
    motion.addEventListener('change',update)
    update()
    return ()=>{
      ro.disconnect()
      cancelAnimationFrame(request)
      scroll.removeEventListener('scroll',update)
      document.removeEventListener('visibilitychange',update)
      motion.removeEventListener('change',update)
    }
  },[ref,onFinale])
}
