import React,{useEffect,useRef,useState} from 'react'
import {Heart} from './inscription.jsx'
import {Reveal} from './reveal.jsx'
import {wording,secondsLeft,day,date,time,saveDate,whatsAppURL,recipient} from './event.js'
import {Cake} from './cake.jsx'
import {Celebration,Ornament} from './celebration.jsx'

function Rule(){
  return <div className="filigree" aria-hidden="true"><Heart/></div>
}

const symbols={
  clock:<><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>,
  calendar:<><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-9 3v5m-2.5-2.5h5"/></>,
  venue:<><path d="M19.4 10c0 5.6-7.4 12-7.4 12s-7.4-6.4-7.4-12a7.4 7.4 0 0 1 14.8 0Z"/><circle cx="12" cy="10" r="2.6"/></>,
  mail:<><rect x="2.5" y="5" width="19" height="14" rx="1.7"/><path d="m3 6 9 7 9-7"/></>,
  chat:<><path d="M4.1 17A9.4 9.4 0 1 1 8 20.3L2.5 22Z"/><path d="M8 7c-3 3 5 12 8.8 9l.3-1.3-3-1.5-1.2 1.1a9.2 9.2 0 0 1-3.1-3.2l.9-1.2-1.2-3Z"/></>,
}
function Icon({name}){
  return <svg className="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.35"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{symbols[name]}</svg>
}
function Dial({value,unit}){
  const n=String(value).padStart(2,'0')
  return <div className="dial">
    <svg viewBox="0 0 150 164" aria-hidden="true">
      <circle cx="75" cy="82" r="70" fill="url(#rim)" stroke="#89501f" strokeWidth=".7"/>
      <circle cx="75" cy="82" r="65.8" fill="url(#face)" stroke="#996729" strokeWidth="1.4"/>
      <circle cx="75" cy="82" r="62" fill="none" stroke="#bf904c" strokeDasharray="1.2 3.13" strokeWidth="3"/>
      <circle cx="75" cy="82" r="57.8" fill="none" stroke="#c59552" strokeWidth=".7"/>
      {[false,true].map(bottom=><g key={String(bottom)} transform={bottom?'rotate(180 75 82)':''} fill="url(#rim)" stroke="#966328" strokeWidth=".6">
        <path d="M75 3C88 20 92 6 101 13Q88 13 86 20Q80 26 75 20Q70 26 64 20Q62 13 49 13C58 6 62 20 75 3Z"/>
        <path d="M75 7L80 15L75 22L70 15Z" fill="#077177"/>
        <path d="M57 38Q66 40 75 32Q84 40 93 38Q85 43 75 36Q65 43 57 38Z"/>
      </g>)}
    </svg>
    <strong key={n} className={n.length>2?'long':''}>{n}</strong>
    <span>{unit}</span>
  </div>
}

function Countdown(){
  const [left,setLeft]=useState(()=>secondsLeft())
  useEffect(()=>{
    function refresh(){setLeft(secondsLeft())}
    let timer
    function tick(){
      refresh()
      if(secondsLeft()>0)timer=setTimeout(tick,1010-Date.now()%1000)
    }
    tick()
    document.addEventListener('visibilitychange',refresh)
    return ()=>{
      clearTimeout(timer)
      document.removeEventListener('visibilitychange',refresh)
    }
  },[])
  const units=['Days','Hours','Minutes','Seconds']
  const values=[Math.floor(left/86400),Math.floor(left/3600)%24,Math.floor(left/60)%60,left%60]
  return <section className="countdown">
    <svg className="metal" width="0" height="0" aria-hidden="true">
      <defs>
        <linearGradient id="rim" x1="0" y1="0" x2=".62" y2=".87">
          {['#946127','#ffefbc','#bc8b46','#fff2c8','#95632c','#ffecac','#bc8b46'].map((color,i)=>
            <stop key={i} offset={i/6} stopColor={color}/>)}
        </linearGradient>
        <radialGradient id="face" cx=".5" cy=".42" r=".58">
          <stop stopColor="#fffff8"/><stop offset=".82" stopColor="#f8efdc"/><stop offset="1" stopColor="#d4b27b"/>
        </radialGradient>
      </defs>
    </svg>
    <Ornament/>
    <h2>{left?'Counting Down to the Celebration':'Happy Birthday, '+wording.name+'!'}</h2>
    {left>0 && <div className="units" role="timer" aria-label="Time to the birthday party">
      {units.map((unit,i)=><Dial key={unit} unit={unit} value={values[i]}/>)}
    </div>}
    <Ornament/>
  </section>
}

function Rsvp(){
  function openDraft(event){
    event.preventDefault()
    const form=event.currentTarget
    const values=Object.fromEntries(new FormData(form))
    if(!values.guest.trim()){
      const input=form.elements.guest
      input.setCustomValidity('Please enter your name.')
      input.reportValidity()
      return
    }
    // Only the guest's explicit submission opens a WhatsApp draft.
    window.open(whatsAppURL(values),'_blank','noopener,noreferrer')
  }
  return <section className="rsvp">
    <Ornament/><h2>RSVP</h2>
    <form onSubmit={openDraft}>
      <label>Your Name <span aria-hidden="true">*</span>
        <input name="guest" autoComplete="name" required maxLength={80} placeholder="Your full name"
          onInput={event=>event.target.setCustomValidity('')}/>
      </label>
      <label>Email <em>(optional)</em>
        <input name="email" type="email" autoComplete="email" maxLength={120} placeholder="you@example.com"/>
      </label>
      <label>Will you be attending? <span aria-hidden="true">*</span>
        <select name="reply" defaultValue="" required>
          <option value="" disabled>Select…</option>
          <option>Yes, I’ll be there</option>
          <option>Sorry, I can’t make it</option>
        </select>
      </label>
      <label>Your Message <em>(optional)</em>
        <textarea name="note" rows="3" maxLength={400} placeholder="Write your wishes…"/>
      </label>
      <button className="blue-button reply" type="submit"><Icon name="chat"/>RSVP via WhatsApp</button>
      <small>{recipient?'Review your message in WhatsApp, then tap Send.':'Choose the host in WhatsApp, then tap Send.'}</small>
    </form>
  </section>
}

export function Details({replay,onFinale}){
  const page=useRef()
  useEffect(()=>{
    const nodes=page.current.querySelectorAll('.fade-in')
    if(!window.IntersectionObserver) return
    const observer=new IntersectionObserver(entries=>{
      for(const entry of entries) if(entry.isIntersecting){
        entry.target.classList.add('visible')
        observer.unobserve(entry.target)
      }
    },{threshold:[.08,.4]})
    nodes.forEach(node=>observer.observe(node))
    return ()=>observer.disconnect()
  },[])
  return <article className="details" ref={page}>
    <section className="welcome" tabIndex="-1">
      <div className="fade-in">
        <Rule/>
        <h2>Welcome!</h2>
        <p>We’re delighted to have you join us for this special birthday celebration. Your presence is the greatest gift of all.</p>
        <Rule/>
      </div>
    </section>
    <div className="paper">
      <div className="save-block fade-in">
        <Reveal><Ornament/></Reveal>
        <button className="blue-button save" type="button" onClick={saveDate}><Icon name="calendar"/>Save the Date</button>
        <small>Add this event to your calendar</small>
      </div>
      <div className="occasion">
        <Cake/>
        <Countdown/>
      </div>
    </div>
    <Celebration replay={replay} onFinale={onFinale}><Rsvp/></Celebration>
  </article>
}
