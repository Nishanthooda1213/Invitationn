import React,{useRef,useEffect,useState} from 'react'
import {wording,day,date,time,title,venue} from './event'
import portrait from './images/reference.jpeg'
import dayView from './images/loggia.webp'
import frame from './images/orangerie.webp'
import twilight from './images/notte.webp'
import dusk from './images/vespero.webp'
import {useAtmosphere} from './atmosphere'

const destination=encodeURIComponent(wording.venue.toUpperCase()+', '+wording.address).replaceAll("'","%27")
const directions='https://www.google.com/maps/dir/?api=1&destination='+destination

export function Ornament(){
  return <svg className="ornament" viewBox="0 0 240 36" aria-hidden="true" stroke="currentColor" strokeWidth="1" fill="none">
    {[1,-1].map(side=><g key={side} transform={'translate(120 18) scale('+side+' 1)'}>
      <path d="M0 14C3 7 9 7 9 2S0 -5 0 -16M4 9C30 -12 70 12 114 0M10 4C24 -18 47 8 59 -5C63 -11 54 -11 56 -6M19 3C48 -9 46 15 33 8"/>
      <path fill="currentColor" d="M16 -3Q30 -14 39 -7Q31 -8 16 -3M6 9Q19 2 25 9Q16 6 6 9M68 2Q80 -6 89 0L68 2Z"/>
      <circle cx="115" cy="0" r="1.3" fill="currentColor"/>
    </g>)}
    <path fill="currentColor" d="M120 -0l3 10-3 5-3-5Z"/>
  </svg>
}
function Symbol({name}){
  const icons={
    pin:<><path d="M19.4 10c0 5.6-7.4 12-7.4 12s-7.4-6.4-7.4-12a7.4 7.4 0 0 1 14.8 0Z"/><circle cx="12" cy="10" r="2.6"/></>,
    arrow:<path d="m3 11 18-8-7.6 18-1.8-8Z"/>,
    share:<><path d="M12 15V2M7 7l5-5 5 5M6 10H4v11h16V10h-2"/></>,
    replay:<path d="M4 5v5h5M4.2 10a8 8 0 1 1 .8 6"/>,
    clock:<><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></>
  }
  return <svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icons[name]}</svg>
}

function Schedule(){
  return <section className="schedule chapter">
    <div className="marble scenic"/>
    <div className="order inscription">
      <Ornament/>
      <h2>Program Timeline</h2>
      <div className="thread"><Symbol name="clock"/></div>
      <div className="program-entry">
        <time dateTime={wording.start}>{time} <abbr title="India Standard Time">IST</abbr></time>
        <h3>{wording.event}</h3>
        <p>{day}, {date}</p>
      </div>
      <Ornament/>
    </div>
  </section>
}

function Location(){
  const [map,setMap]=useState(false)
  return <section className="venue chapter">
    <img className="loggia scenic" src={dayView} alt="" loading="lazy" decoding="async"/>
    <div className={'portico inscription'+(map?' map-open':'')}>
      <div className="arch-view">
        <div className="venue-title"><Symbol name="pin"/><h2>Venue</h2><Ornament/></div>
        {map && <iframe title="Google Maps – Daddy’s Buoi Cafe, Narela"
          src={'https://www.google.com/maps?q='+destination+'&z=16&output=embed'}
          referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/>}
      </div>
      <h3>{wording.venue.replace("'",'’').toUpperCase()}</h3>
      <address>{wording.address}</address>
      <button className="map-toggle" aria-expanded={map} onClick={()=>setMap(!map)}>{map?'Close map':'View interactive map'}</button>
      <a className="gilt-action" href={directions} target="_blank" rel="noopener noreferrer"><Symbol name="arrow"/>Get Directions</a>
    </div>
  </section>
}

function Portrait(){
  return <section className="gallery chapter" aria-label={'Portrait of '+wording.name}>
    <img className="salon-depth scenic" src={frame} loading="lazy" alt=""/>
    <figure className="portrait">
      <img className="carving" src={frame} width="1122" height="1402" loading="lazy" alt=""/>
      <img className="original" src={portrait} loading="lazy" width="960" height="1280" alt={wording.name+' beside a decorated Christmas tree'}/>
      <svg viewBox="0 0 544 680" className="petal-trim" aria-hidden="true">
        <defs><clipPath id="trim"><path d="M0 0H544V680H0V0M108 214V445L115 452 110 457 118 462 113 470 125 475 125 482 118 487 129 490 131 495H407L417 489 411 481 418 479 418 473 428 467 428 216C428 130 358 62 282 64L279 73 273 76 267 73 265 65C173 67 108 130 108 214" clipRule="evenodd"/></clipPath></defs>
        <image href={frame} width="544" height="680" clipPath="url(#trim)" preserveAspectRatio="none"/>
      </svg>
    </figure>
  </section>
}

// A local preview can share the event text. Only a public site can supply a guest link.
export function invitationLink(raw){
  const u=new URL(raw)
  const host=u.hostname.toLowerCase().replace(/\.$/,'')
  if(!/^https?:$/.test(u.protocol)||!host.includes('.')||/(^|\.)(localhost|local|test|internal|invalid)$/.test(host)||
    /^(127|10|0)\.|^192\.168\.|^169\.254\.|^172\.(1[6-9]|2\d|3[01])\./.test(host))return ''
  return u.origin+u.pathname
}
function Share(){
  const [status,setStatus]=useState('')
  const [manual,setManual]=useState('')
  async function share(){
    const url=invitationLink(location.href)
    const text=title+'\n'+day+', '+date+' · '+time+' IST\n'+venue
    setStatus('')
    setManual('')
    if(navigator.share){
      try{
        await navigator.share({title,text,...(url?{url}:{})})
        return
      }catch(e){if(e.name==='AbortError')return}
    }
    const copy=url||text
    try{
      await navigator.clipboard.writeText(copy)
      setStatus(url?'Invitation link copied':'Event details copied. A public link will be available once published.')
    }catch{setManual(copy)}
  }
  return <>
    <button className="share" onClick={share}><Symbol name="share"/>Share Invitation</button>
    <div role="status" className="share-status">{status}
      {manual&&<textarea aria-label="Select and copy the invitation" value={manual} onFocus={e=>e.target.select()} readOnly/>}
    </div>
  </>
}

function Finale({replay}){
  return <footer className="closing chapter">
    <div className="twilight">
      <picture>
        <source media="(max-aspect-ratio: 9/10)" srcSet={twilight}/>
        <img className="dusk" src={dusk} alt="" loading="lazy" decoding="async"/>
      </picture>
      <canvas className="reflections" aria-hidden="true"/>
    </div>
    <div className="valediction">
      <h2>Until We Meet…</h2>
      <p>Every celebration becomes more beautiful when shared with the people who make life special.</p>
      <p>Your presence will be the most precious part of this beautiful day.</p>
      <p className="regards">With warmth, love &amp; anticipation,</p>
      <div className="signature">Harshita<Ornament/></div>
      <time dateTime={wording.start}>25 December 2026</time>
    </div>
    <div className="curtain">
      <Share/>
      <button className="return" onClick={replay}><Symbol name="replay"/>Replay Experience</button>
    </div>
  </footer>
}

export function Celebration({replay,onFinale,children}){
  const ref=useRef()
  useAtmosphere(ref,onFinale)
  return <div className="celebration" ref={ref}>
    <Schedule/>
    <Location/>
    <Portrait/>
    <section className="stationery chapter">
      <img className="loggia scenic" src={dayView} loading="lazy" alt=""/>
      <div className="letterpress">{children}</div>
    </section>
    <Finale replay={replay}/>
    <canvas className="air" aria-hidden="true"/>
  </div>
}
