import React,{useEffect,useRef} from 'react'
import wide from './images/dolce.webp'
import tall from './images/torta.webp'
import petal from './images/petal.webp'
import {wording} from './event'

// Wick position and flame length, measured in pixels on each master.
const landscape=[[804,163,49],[846,99,53],[872,181,54]]
const portrait=[[536,269,45],[576,205,44],[614,285,45]]

function candles(ctx,w,h,upright,t){
  const lamps=upright?portrait:landscape
  ctx.save()
  ctx.scale(w/(upright?1122:1672),h/(upright?1402:941))
  ctx.globalCompositeOperation='screen'
  lamps.forEach(([x,y,size],i)=>{
    const phase=2.83*i
    const flicker=Math.sin(t*9+phase)*.13+Math.sin(phase+t*17)*.045
    const sway=Math.sin(t*4.7+phase)*4+Math.sin(t*10+phase)*1.6
    ctx.save()
    ctx.translate(x,y)
    const r=size*(1.3+flicker)
    const glow=ctx.createRadialGradient(0,-size*.36,1,0,-size*.36,r)
    glow.addColorStop(0,'rgba(255,204,96,.71)')
    glow.addColorStop(.36,'rgba(255,162,45,.24)')
    glow.addColorStop(1,'rgba(255,117,10,0)')
    ctx.globalAlpha=.76+flicker
    ctx.fillStyle=glow
    ctx.fillRect(-r,-r-size*.36,2*r,2*r)
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.bezierCurveTo(-11,-10,sway-5,-size*.72,sway,-size*(1+flicker))
    ctx.bezierCurveTo(sway+2,-size*.62,14,-9,0,0)
    ctx.fillStyle='#ffb936'
    ctx.fill()
    ctx.restore()
  })
  ctx.restore()
}

export function Cake(){
  const ref=useRef()
  useEffect(()=>{
    const figure=ref.current
    const scroll=figure.closest('.scroll-area')
    const canvas=figure.querySelector('canvas')
    const ctx=canvas.getContext('2d')
    const rose=new Image()
    rose.src=petal
    const motion=matchMedia('(prefers-reduced-motion: reduce)')
    const mobile=matchMedia('(max-aspect-ratio: 9/10)')
    let request,visible=false,prev=0,shift=0
    const seeds=Array.from({length:13},(_,i)=>({x:(i*.618)%1,z:.5+((i*.3341)%1),phi:i*2.33}))
    function move(){
      const box=figure.getBoundingClientRect()
      shift=(scroll.clientHeight*.5-box.y-box.height*.5)/(scroll.clientHeight+box.height)
      figure.style.setProperty('--cake-shift',motion.matches?'0px':(shift*box.height*.029)+'px')
    }
    function draw(now){
      request=0
      if(!visible||motion.matches||document.hidden)return
      if(now-prev>=31){
        prev=now
        const t=now*.001,w=canvas.clientWidth,h=canvas.clientHeight
        const d=Math.min(1.75,devicePixelRatio,Math.sqrt(2000000/(w*h)))
        if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
          canvas.width=Math.round(w*d)
          canvas.height=Math.round(h*d)
        }
        ctx.setTransform(d,0,0,d,0,0)
        ctx.clearRect(0,0,w,h)
        candles(ctx,w,h,mobile.matches,t)
        if(rose.naturalWidth)for(const {x,z,phi} of seeds){
          const px=w*x+Math.sin(t*.93+phi)*w*.05
          const py=((phi+t*.093*z+.4*shift*z)%1)*(h+80)-40
          const size=Math.min(29,w*.046)*z
          ctx.save()
          ctx.translate(px,py)
          ctx.rotate(phi+Math.sin(t+phi)*1.7+t*.68)
          ctx.scale(1,Math.sin(t*2.4+phi)*.67+.29)
          ctx.globalAlpha=px>.28*w&&px<.72*w?.32:.88
          ctx.drawImage(rose,-size/2,-size*.375,size,size*.75)
          ctx.restore()
        }
      }
      request=requestAnimationFrame(draw)
    }
    function sync(){
      cancelAnimationFrame(request)
      figure.classList.toggle('moving',visible&&!motion.matches)
      if(visible)move()
      if(visible&&!motion.matches)request=requestAnimationFrame(draw)
      else ctx.clearRect(0,0,canvas.width,canvas.height)
    }
    const observe=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting
      if(visible)scroll.addEventListener('scroll',move,{passive:true})
      else scroll.removeEventListener('scroll',move)
      sync()
    })
    observe.observe(figure)
    motion.addEventListener('change',sync)
    document.addEventListener('visibilitychange',sync)
    return ()=>{
      observe.disconnect()
      cancelAnimationFrame(request)
      scroll.removeEventListener('scroll',move)
      motion.removeEventListener('change',sync)
      document.removeEventListener('visibilitychange',sync)
    }
  },[])
  return <figure className="cake" ref={ref}>
    <div className="cake-view">
      <picture>
        <source media="(max-aspect-ratio: 9/10)" srcSet={tall}/>
        <img src={wide} loading="lazy" decoding="async" alt="A two-tier gold and ivory birthday cake with pink roses and three lit candles overlooking Lake Como"/>
      </picture>
      <canvas aria-hidden="true"/>
    </div>
    <figcaption>Happy Birthday, {wording.name}</figcaption>
  </figure>
}
