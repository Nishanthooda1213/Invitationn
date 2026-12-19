import {useEffect,useRef,useState} from 'react'
import source from './theme.m4a'

// One element lives above the invitation timeline, including on replay.
export function useMusic(){
  const ref=useRef(null)
  const interacted=useRef(false)
  const level=useRef(null)
  const [active,setActive]=useState(false)
  const [failed,setFailed]=useState(false)
  const sync=()=>{
    const audio=ref.current
    setActive(!!audio && !audio.paused && !audio.muted && !audio.error)
  }
  function start(){
    const audio=ref.current
    interacted.current=true
    setFailed(false)
    if(audio.error)audio.load()
    try{
      audio.volume=.32
      // iOS can leave media elements at full volume. Use a local gain node there.
      if(audio.volume>.5 && !level.current && window.AudioContext){
        const ctx=new AudioContext()
        const gain=ctx.createGain()
        gain.gain.value=.32
        const input=ctx.createMediaElementSource(audio)
        input.connect(gain).connect(ctx.destination)
        level.current=ctx
      }
      level.current?.resume().catch(()=>{})
    }catch{ /* The system output level stays under the visitor's control. */ }
    audio.muted=false
    const retry=()=>{ setFailed(true);setActive(false) }
    try{audio.play()?.catch(retry)}catch{retry()}
  }
  function toggle(){
    const audio=ref.current
    if(!audio.paused && !audio.muted && !failed){
      // Keep the playhead running when muted, including across section changes.
      audio.muted=true
      setActive(false)
    }else start()
  }
  useEffect(()=>()=>{level.current?.close()},[])
  return {
    active,failed,toggle,enter:()=>{if(!interacted.current)start()},
    props:{ref,src:source,loop:true,preload:'metadata',playsInline:true,
      onPlay:sync,onPlaying:sync,onPause:sync,onVolumeChange:sync,
      onError:()=>{setActive(false);if(interacted.current)setFailed(true)}}
  }
}
