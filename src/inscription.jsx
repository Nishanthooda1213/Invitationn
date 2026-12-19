import React from 'react'
import {MathUtils} from 'three'

const {smoothstep}=MathUtils
import {wording} from './event.js'
const beats = [
  ['intro',5.18,5.62], ['heart',5.35,5.8], ['divider',5.03,5.34],
  ['headline',5.37,5.9], ['dedication',5.32,5.78], ['guest',5.66,6.1],
  ['age',5.76,6.17],['cue',6,6.38],
]

// Every property is derived from the current shot time so replay, resize,
// reduced motion and resuming a suspended tab use the same choreography.
export function typeTiming(section,t,scroll) {
  if(!section) return
  const s=section.style
  const settle=smoothstep(t,7.7,9.05)
  const read=smoothstep(t,5.03,6)
  s.setProperty('--shade',read)
  s.setProperty('--lift',(-6.75*settle-7*scroll)+'vh')
  for (const [key,start,end] of beats) {
    const a=smoothstep(t,start,end)
    s.setProperty('--'+key,a)
  }
}

export function Heart(){
  return <svg aria-hidden="true" viewBox="0 0 32 28" className="heart">
    <path fill="currentColor" d="M16 27C11.6 22.6 1 15.7 1 8.5 1 .5 10.2-2.6 16 4.8 21.8-2.6 31 .5 31 8.5 31 15.7 20.4 22.6 16 27Z"/>
  </svg>
}

export function Inscription(){
  return <div className="message" aria-hidden="true">
    <div className="scrim"/>
    <div className="letter">
      <div className="line emblem"><Heart/></div>
      <div className="line intro">{wording.intro}</div>
      <div className="line divider"><Heart/></div>
      <div className="line headline"><span>{wording.event}</span></div>
      <div className="line dedication">{wording.occasion}</div>
      <div className="line guest" style={{'--nameFit':Math.min(1,7/Math.max(1,wording.name.length))}}><span>{wording.name}</span></div>
      <div className="line age">{wording.ageLine}</div>
    </div>
  </div>
}
export const announcement=[wording.intro,wording.event,wording.occasion,wording.name,wording.ageLine].join(' ')

export function ScrollCue({go}){
  return <button type="button" className="cue" aria-label="Scroll to the welcome and party details" onClick={go}>
    <span>Scroll</span>
    <svg viewBox="0 0 22 12" aria-hidden="true"><path d="m2 2 9 8 9-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
  </button>
}
