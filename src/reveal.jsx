import React,{useEffect,useRef,useState} from 'react'
import {createPortal} from 'react-dom'
import glitter from './images/zaffiro.webp'
import petal from './images/petal.webp'
import {Ornament} from './celebration.jsx'
import {day,date,time,wording} from './event.js'

// All operations share the same 300 x 270 coordinates, even after rotation.
const outline='M150 266 C126 248 4 164 4 81 C4 -11 120 -24 150 63 C180 -24 296 -11 296 81 C296 164 174 248 150 266Z'
const W=300,H=270
function foil(canvas,isDone){
  const ctx=canvas.getContext('2d',{willReadFrequently:true})
  const scale=canvas.width/W
  ctx.setTransform(scale,0,0,scale,0,0)
  const shape=new Path2D(outline)
  ctx.save()
  const gradient=ctx.createRadialGradient(101,79,2,146,131,158)
  for(const [pos,tone] of [[0,'#dbfbff'],[.21,'#80d9fb'],[.44,'#31ace4'],[.68,'#0985c7'],[.89,'#0259ab'],[1,'#204e93']])
    gradient.addColorStop(pos,tone)
  ctx.fillStyle=gradient
  ctx.fillRect(0,0,W,H)
  ctx.globalCompositeOperation='destination-in'
  ctx.fill(shape)
  ctx.restore()
  // Use the live alpha channel when the macro texture loads. A stroke made
  // before decoding finishes must remain transparent.
  const texture=new Image()
  texture.onload=()=>{
    ctx.save()
    ctx.globalCompositeOperation='source-atop'
    ctx.drawImage(texture,0,0,W,H)
    ctx.restore()
  }
  texture.src=glitter
  ctx.globalCompositeOperation='destination-out'
  ctx.lineCap=ctx.lineJoin='round'
  ctx.lineWidth=56
  // A sparse coverage grid counts only the foil, never the transparent corners.
  const check=document.createElement('canvas')
  check.width=60
  check.height=54
  const sample=check.getContext('2d',{willReadFrequently:true})
  function remaining(){
    sample.globalCompositeOperation='copy'
    sample.drawImage(canvas,0,0,60,54)
    const pixels=sample.getImageData(0,0,60,54).data
    let amount=0
    for(let i=3;i<pixels.length;i+=4) amount+=pixels[i]
    return amount
  }
  const limit=remaining()*.52
  let last=null,pointer=null,finished=false,raf,glintFrame
  const dust=canvas.parentElement.nextElementSibling.getContext('2d')
  let fragments=[]
  function scatter(now){
    dust.setTransform(2,0,0,2,0,0)
    dust.clearRect(0,0,W,H)
    glintFrame=0
    fragments=fragments.filter(p=>now-p.born<420)
    for(const p of fragments){
      const t=Math.max(0,(now-p.born)/420)
      dust.globalAlpha=1-t
      dust.fillStyle=p.color
      dust.beginPath()
      dust.arc(p.x+p.vx*t,p.y+p.vy*t+49*t*t,p.radius*(1-.6*t),0,Math.PI*2)
      dust.fill()
    }
    if(fragments.length)glintFrame=requestAnimationFrame(scatter)
  }
  const animated=!matchMedia('(prefers-reduced-motion:reduce)').matches
  function measure(){
    raf=0
    if(!finished && remaining()<=limit){
      finished=true
      isDone()
    }
  }
  function paint(e){
    if(pointer!==e.pointerId || finished) return
    const b=canvas.getBoundingClientRect()
    const x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height
    ctx.beginPath()
    ctx.moveTo(last?.x??x-.01,last?.y??y)
    ctx.lineTo(x,y)
    ctx.stroke()
    if(animated){
      for(let n=0;n<6;n++) fragments.push({born:performance.now(),x:x+Math.random()*34-17,y:y+Math.random()*28-14,
        vx:Math.random()*55-27,vy:-45*Math.random(),radius:.7+Math.random()*1.5,
        color:['#fff0b5','#07c6ea','#e2aa42','#588beb'][n%4]})
      if(!glintFrame)glintFrame=requestAnimationFrame(scatter)
    }
    last={x,y}
    if(!raf) raf=requestAnimationFrame(measure)
  }
  const control=canvas.parentElement
  function start(e){
    if(pointer!==null || e.button!==0 || finished) return
    control.setPointerCapture(e.pointerId)
    pointer=e.pointerId
    control.classList.add('touched')
    paint(e)
  }
  function end(e){
    if(e.pointerId!==pointer) return
    if(e.type==='pointerup') paint(e)
    pointer=last=null
  }
  const listeners={pointerdown:start,pointermove:paint,pointerup:end,pointercancel:end,lostpointercapture:end}
  for(const [type,fn] of Object.entries(listeners)) control.addEventListener(type,fn)
  return ()=>{
    texture.onload=null
    cancelAnimationFrame(raf)
    cancelAnimationFrame(glintFrame)
    dust.clearRect(0,0,W,H)
    for(const [type,fn] of Object.entries(listeners)) control.removeEventListener(type,fn)
  }
}

function Goldwork(){
  return <svg className="goldwork" viewBox="0 0 300 270" aria-hidden="true">
    <defs>
      <linearGradient id="fillet" x2=".28" y2="1">
        {['#865318','#fff4c2','#bb8338','#ffe59c','#ac702c','#fff6cb','#b88741','#ffe599'].map((stop,i)=>
          <stop key={i} offset={i/7} stopColor={stop}/>)}
      </linearGradient>
    </defs>
    <g fill="none" strokeLinejoin="round">
      <path d={outline} stroke="#79491c" strokeWidth="12"/>
      <path d={outline} stroke="url(#fillet)" strokeWidth="11"/>
      <path d={outline} stroke="#956329" strokeWidth="6"/>
      <path d={outline} stroke="#fff1bd" strokeWidth="3.6" strokeLinecap="round" strokeDasharray=".2 5.4"/>
      <path d={outline} stroke="#e2bb69" strokeWidth=".74" transform="translate(150 137) scale(.932) translate(-150 -137)"/>
    </g>
    <g fill="url(#fillet)" stroke="#9c6626" strokeWidth=".55">
      <path d="M150 38Q164 54 150 72Q136 54 150 38M150 53Q133 35 122 47Q139 47 150 64Q161 47 178 47Q167 35 150 53"/>
      <path d="M150 243l9 17-9 19-9-19Z"/>
    </g>
    <path fill="#078487" stroke="#fff2be" d="M150 250l5 10-5 11-5-11Z"/>
  </svg>
}

function CelebrationDust(){
  const canvas=useRef()
  useEffect(()=>{
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const el=canvas.current,ctx=el.getContext('2d')
    const petals=new Image()
    petals.src=petal
    const particles=Array.from({length:99},(_,i)=>({
      x:Math.random(),y:Math.random(),phase:i*2.39996,delay:Math.random()*.61,
      drift:Math.random()*62+16,r:Math.random(),flower:i%4===0
    }))
    const birth=performance.now()
    let raf
    function fall(now){
      const age=(now-birth)/1000,w=el.clientWidth,h=el.clientHeight,d=Math.min(devicePixelRatio,2)
      if(el.width!==Math.round(w*d)||el.height!==Math.round(h*d)){
        el.width=Math.round(w*d)
        el.height=Math.round(h*d)
      }
      ctx.resetTransform()
      ctx.clearRect(0,0,el.width,el.height)
      if(age>3.7) return
      for(const p of particles){
        const t=age-p.delay
        if(t<0)continue
        const x=w*p.x+Math.sin(p.phase+t*3)*p.drift
        const y=p.flower?h*(t*(.28+p.r*.18)+t*t*.045)-38:h*p.y-72*t
        ctx.setTransform(d,0,0,d,x*d,y*d)
        ctx.globalAlpha=Math.min(1,Math.max(0,(3.6-age)*1.6))
        if(p.flower&&petals.naturalWidth){
          const size=14+p.r*22
          ctx.rotate(t*2+p.phase)
          ctx.scale(1,.74*Math.sin(t*5+p.phase)+.25)
          ctx.drawImage(petals,-size/2,-size*.375,size,size*.75)
        }else{
          const k=1+Math.sin(t*6+p.phase)
          ctx.globalAlpha*=Math.min(k,1)
          ctx.scale(k+.1,k+.1)
          ctx.rotate(t*.74+p.phase)
          ctx.fillStyle='#ffe191'
          ctx.shadowColor='#ec9900'
          ctx.shadowBlur=7
          ctx.fill(spark)
          ctx.shadowBlur=0
        }
      }
      raf=requestAnimationFrame(fall)
    }
    const spark=new Path2D('M0 -4 Q.36 -.4 3 0 Q.36 .4 0 4 Q-.36 .4 -3 0 Q-.36 -.4 0 -4Z')
    raf=requestAnimationFrame(fall)
    return ()=>cancelAnimationFrame(raf)
  },[])
  return createPortal(<canvas className="confetti" ref={canvas} aria-hidden="true"/>,document.body)
}

export function Reveal({children}){
  const [revealed,setRevealed]=useState(false)
  const surface=useRef(null)
  const reveal=()=>setRevealed(true)
  useEffect(()=>{
    if(!revealed) return foil(surface.current,reveal)
  },[revealed])
  const guestDate=day+', '+date+' at '+time+' IST'
  return <section className={'reveal'+(revealed?' revealed':'')} aria-label="Invitation date">
    <h2 className="scratch-title">
      <span aria-hidden={revealed}>Scratch to Reveal</span>
      <span aria-hidden={!revealed}>Let the celebration begin</span>
    </h2>
    {children}
    <div className="heart-wrap">
      <svg viewBox="0 0 300 270" aria-hidden="true" className="outline">
        <defs><clipPath id="cut" clipPathUnits="objectBoundingBox">
          <path d={outline} transform="scale(.00333333333 .0037037037)"/>
        </clipPath></defs>
        <defs>
          <radialGradient id="enamel" cx=".48" cy=".28" r=".72">
            <stop stopColor="#006887"/><stop offset=".5" stopColor="#003b64"/>
            <stop offset=".88" stopColor="#031c43"/><stop offset="1" stopColor="#087780"/>
          </radialGradient>
          <clipPath id="engraving"><path d={outline}/></clipPath>
        </defs>
        <path d={outline} fill="url(#enamel)"/>
        <g clipPath="url(#engraving)" stroke="#92e9ee" strokeWidth=".43" opacity=".25" fill="none">
          {Array.from({length:54},(_,i)=><ellipse key={i} cx="150" cy="130" rx="156" ry="97" transform={'rotate('+i*3.3333+' 150 130)'}/>)}
        </g>
      </svg>
      <div className="date-ink" aria-hidden="true">
        <em>You’re Invited!</em>
        <time dateTime={wording.start}>{date}</time>
        <span>{day}</span>
        <span>{time}</span>
        <Ornament/>
      </div>
      <button type="button" className="scratch" disabled={revealed}
        aria-label="Scratch to reveal the date, or press Enter"
        onClick={e=>{if(e.detail===0) reveal()}}>
        <canvas width="750" height="675" ref={surface} aria-hidden="true"/>
        <span className="flare"/><span className="flare"/><span className="flare"/>
      </button>
      <canvas className="fragments" aria-hidden="true" width="600" height="540"/>
      <Goldwork/>
    </div>
    <div role="status" className="sr-only">{revealed?'You’re invited! '+guestDate:''}</div>
    <div className="alternative">
      {revealed?<span>India Standard Time</span>:<button type="button" onClick={reveal}>Tap here to reveal</button>}
    </div>
    {revealed && <CelebrationDust/>}
  </section>
}
