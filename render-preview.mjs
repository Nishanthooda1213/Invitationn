// Capture the full invitation with its HTML lettering and controls.
// The browser clock advances exactly one frame per screenshot.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
  const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,hasTouch:true,isMobile:true})
  page.on('pageerror',e=>console.error(e))
  await page.addInitScript(()=>{
    const orig=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,opts){
      if (type==='webgl2') return orig.call(this,type,{...opts,preserveDrawingBuffer:true})
      return orig.call(this,type,opts)
    }
  })
  const start=new Date()
  await page.clock.install({time:start})
  await page.clock.pauseAt(new Date(start.valueOf()+10000))
  await page.goto(pathToFileURL('Invitation.html').href)
  await page.waitForSelector('[data-state="ready"]',{state:'attached',timeout:45000})
  await page.clock.runFor(700)
  await page.evaluate(()=>{
    const canvas=document.querySelector('.hero canvas')
    const animations=new WeakMap()
    window.poses=t=>{
      // Browser CSS animation time normally follows the recorder's wall clock.
      // Synchronize just the preview to the simulated clock, including fades.
      for(const anim of document.getAnimations()){
        if(!animations.has(anim)){
          animations.set(anim,t)
          anim.pause()
        }
        anim.currentTime=(t-animations.get(anim))*1000
      }
      if(t<11.5)return
      const scroller=document.querySelector('.scroll-area')
      const center=(query)=>{
        const b=document.querySelector(query).getBoundingClientRect()
        return b.y+scroller.scrollTop+(b.height-scroller.clientHeight)/2
      }
      const stops=[
        [11.5,0],[12.35,innerHeight*.63],[12.64,innerHeight*.63],
        [13.65,center('.save-block')],[17.3,center('.save-block')],
        [18.42,center('.cake')],[20.9,center('.cake')],
        [22.1,center('.countdown')],[23.95,center('.countdown')],
        [25.1,center('.schedule')],[26.9,center('.schedule')],
        [28.16,center('.venue')],[30,center('.venue')],
        [31.3,center('.gallery')],[33.15,center('.gallery')],
        [34.53,center('.rsvp')],[36.15,center('.rsvp')],
        [37.74,scroller.scrollHeight-innerHeight],[44,scroller.scrollHeight-innerHeight]
      ]
      for(let i=1;i<stops.length;i++){
        const [a,y]=stops[i-1], [b,z]=stops[i]
        if(t<a || t>b)continue
        const u=(t-a)/(b-a)
        scroller.scrollTop=y+(z-y)*u*u*(3-2*u)
        break
      }
      if(t<14.25 || t>15.72)return
      const b=document.querySelector('.heart-wrap').getBoundingClientRect()
      const points=[[.7,.18],[.16,.38],[.85,.31],[.21,.58],[.77,.47],[.32,.7],[.6,.61],[.5,.84]]
      const k=Math.min(points.length-1.001,(t-14.25)*5.05),i=Math.floor(k)
      const coord=n=>points[i][n]+(points[i+1][n]-points[i][n])*(k-i)
      return [b.x+coord(0)*b.width,b.y+coord(1)*b.height]
    }
    const parts=[]
    const enc=new VideoEncoder({
      output:chunk=>{
        const data=new Uint8Array(chunk.byteLength)
        chunk.copyTo(data)
        parts.push(data)
      },
      error:err=>{throw err},
    })
    enc.configure({codec:'avc1.420028',width:canvas.width,height:canvas.height,
      bitrate:9500000,framerate:30,latencyMode:'realtime',avc:{format:'annexb'}})
    window.addFrame=async ({frameNumber,encoded})=>{
      if(enc.encodeQueueSize>3) await enc.flush()
      const image=await createImageBitmap(new Blob([Uint8Array.fromBase64(encoded)],{type:'image/jpeg'}))
      const frame=new VideoFrame(image,{timestamp:Math.round(1000000*frameNumber/30)})
      image.close()
      enc.encode(frame,{keyFrame:frameNumber%60===0})
      frame.close()
      return document.querySelector('.stage').dataset.state
    }
    window.finish=async()=>{
      await enc.flush()
      enc.close()
      if (parts.length!==1290) throw new Error('Unexpected frame count '+parts.length)
      return new Promise(resolve=>{
        const f=new FileReader()
        f.onload=()=>resolve(f.result.split(',')[1])
        f.readAsDataURL(new Blob(parts))
      })
    }
  })
  let state,dragging=false
  for(let i=0;i<1290;i++){
    await page.clock.runFor(Math.round((i+1)*1000/30)-Math.round(i*1000/30))
    const point=await page.evaluate(t=>window.poses(t),i/30)
    if(point){
      await page.mouse.move(...point)
      if(!dragging){await page.mouse.down();dragging=true}
    }else if(dragging){
      await page.mouse.up()
      dragging=false
    }
    const encoded=(await page.screenshot({type:'jpeg',quality:96,timeout:20000})).toString('base64')
    state=await page.evaluate(payload=>window.addFrame(payload),{frameNumber:i,encoded})
    if(i===30) await page.touchscreen.tap(195,480)
    if(i%30===0) console.log(i,state)
  }
  if(state!=='open') throw new Error('Preview incomplete')
  if(!await page.locator('.revealed').count()) throw new Error('Date did not appear')
  if(!await page.locator('.closing').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight+2))
    throw new Error('Closing did not appear')
  const encoded=await page.evaluate(()=>window.finish())
  await writeFile('review/combined.h264',Buffer.from(encoded,'base64'))
}finally{await browser.close()}
