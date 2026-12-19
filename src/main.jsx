import React,{useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {createStage} from './stage.js'
import {useMusic} from './music.js'
import {Inscription,ScrollCue,typeTiming,announcement} from './inscription.jsx'
import {Details} from './details.jsx'
import './style.css'
import './inscription.css'
import './details.css'
import './villa.css'

import './jewel.css'

function Sound({music}){
  const {active,failed,toggle}=music
  const label=failed?'Retry music':active?'Mute music':'Play music'
  return <>
    <audio {...music.props}/>
    <button className="control sound" onClick={toggle} aria-label={label} aria-pressed={active} title={label}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M8 17V6l11-2v11M8 9l11-2"/>
        <ellipse cx="5.4" cy="17.5" rx="2.6" ry="2" fill="currentColor"/>
        <ellipse cx="16.5" cy="15.6" rx="2.5" ry="2" fill="currentColor"/>
        {!active&&<path d="m3 3 18 18" className="silent"/>}
      </svg>
    </button>
    {failed&&<div className="retry-song" role="status">Tap the music note to retry</div>}
  </>
}

function Invitation(){
  const music=useMusic()
  const canvas=useRef(), stage=useRef(), open=useRef(), replay=useRef()
  const [state,setState]=useState('loading')
  const [returning,setReturning]=useState(false)
  const [,setFinale]=useState(false)
  const keyboard=useRef(false)
  const section=useRef(), scrollArea=useRef(), hasCue=useRef(false)
  const [cue,setCue]=useState(false)
  function move(t,scroll){
    typeTiming(section.current,t,scroll)
    const available=t>=6
    if (available!==hasCue.current){
      hasCue.current=available
      setCue(available)
    }
  }
  function onScroll(){
    const el=scrollArea.current
    const blend=Math.min(1,Math.max(0,el.scrollTop/120))
    el.querySelector('.hero').style.setProperty('--blend',blend)
  }
  function scroll(e){
    const el=scrollArea.current
    if(e.detail===0) el.querySelector('.welcome').focus({preventScroll:true})
    el.scrollTo({top:el.clientHeight*.9,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
  }
  useEffect(()=>{
    stage.current=createStage(canvas.current,setState,move)
    return ()=>stage.current.dispose()
  },[])
  useEffect(()=>{
    if (!keyboard.current) return
    if(state==='open' && document.activeElement===document.body && !scrollArea.current.scrollTop)
      scrollArea.current.querySelector('.cue')?.focus({preventScroll:true})
    if(state==='ready') open.current.focus({preventScroll:true})
  },[state])
  function enter(e) {
    keyboard.current=e.detail===0
    music.enter()
    stage.current.play()
  }
  function reset(e){
    if(returning)return
    setFinale(false)
    keyboard.current=e.detail===0
    setReturning(true)
    const delay=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:330
    setTimeout(()=>{
      scrollArea.current.scrollTop=0
      stage.current.reset()
      requestAnimationFrame(()=>requestAnimationFrame(()=>setReturning(false)))
    },delay)
  }
  return <section ref={section} className={'stage '+state+(cue?' navigable':'')+(returning?' returning':'')} aria-label="Birthday invitation" data-state={state}>
    <div className="scroll-area" ref={scrollArea} onScroll={onScroll} role="region" aria-label="Invitation and party details" tabIndex={-1}>
    <div className="hero">
    <canvas ref={canvas} aria-hidden="true"/>
    <Inscription/>
    {cue && <ScrollCue go={scroll}/>}
    {state==='ready' && <button ref={open} className="enter" onClick={enter} aria-label="You’re invited. Open the doors"/>}
    {state==='open' && <button ref={replay} className="control replay" onClick={reset} disabled={returning} aria-label="Return to the entrance" title="Return to the entrance">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5v5h5M4.2 10a8 8 0 1 1 .8 6"/></svg>
    </button>}
    </div>
    {cue && <Details replay={reset} onFinale={setFinale}/>}
    </div>
    <Sound music={music}/>
    <div className="veil" aria-hidden="true"/>
    {state==='loading' && <div className="loader" role="status">You’re Invited</div>}
    {state==='error' && <div className="loader" role="alert">The scene couldn’t load.<button onClick={()=>location.reload()}>Try again</button></div>}
    <p role="status" className="sr-only">{state==='open'?announcement:''}</p>
  </section>
}

createRoot(document.getElementById('invitation')).render(<Invitation/>)
