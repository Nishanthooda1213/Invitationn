// Record the real offline WebGL canvas with the browser encoder, without any network.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {writeFile} from 'node:fs/promises'
const browser=await chromium.launch({channel:'chrome',headless:true})
try {
  const page=await browser.newPage({viewport:{width:390,height:845},deviceScaleFactor:2,isMobile:true,hasTouch:true})
  page.on('console',m=>console.log(m.text().slice(0,200)))
  await page.goto(pathToFileURL('Invitation.html').href)
  await page.waitForSelector('[data-state="ready"]')
  await page.waitForTimeout(650)
  await page.evaluate(async()=>{
    const canvas=document.querySelector('canvas')
    const mimeType=['video/mp4;codecs=avc1.420028','video/mp4','video/webm;codecs=vp9'].find(t=>MediaRecorder.isTypeSupported(t))
    if(!mimeType) throw Error('No local browser encoder')
    const stream=canvas.captureStream(30)
    const rec=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:11200000})
    const chunks=[]
    rec.ondataavailable=e=>chunks.push(e.data)
    const finished=new Promise((resolve,reject)=>{
      rec.onstop=()=>{
        const f=new FileReader()
        f.onload=()=>resolve([mimeType,f.result.split(',')[1]])
        f.onerror=reject
        f.readAsDataURL(new Blob(chunks,{type:mimeType}))
      }
      rec.onerror=reject
    })
    window.stopRecording=()=>{rec.stop();return finished}
    console.log('Encoding',mimeType,canvas.width,canvas.height)
    rec.start()
  })
  await page.setViewportSize({width:390,height:844})
  await page.waitForTimeout(1080)
  await page.touchscreen.tap(192,535)
  await page.waitForSelector('[data-state="open"]')
  await page.waitForTimeout(680)
  const [mime,encoded]=await page.evaluate(()=>window.stopRecording())
  const file='review/Entrance.'+(mime.startsWith('video/mp4')?'mp4':'webm')
  await writeFile(file,Buffer.from(encoded,'base64'))
  console.log('Saved',file)
}finally{await browser.close()}
