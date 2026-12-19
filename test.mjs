import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {strict as assert} from 'node:assert'
import {mkdir,readFile} from 'node:fs/promises'
const url=process.env.INVITATION_TEST_URL || pathToFileURL('Invitation.html').href
const engine=process.env.TEST_CHANNEL || 'chrome'
const browser=await chromium.launch({channel:engine,headless:true,downloadsPath:process.cwd()+'/review/downloads'})
await mkdir('review',{recursive:true})
let errors=[]
async function test(width,height,name,mode='normal'){
  const touch=width<540
  const page=await browser.newPage({viewport:{width,height},acceptDownloads:true,deviceScaleFactor:1,isMobile:touch,hasTouch:touch,timezoneId:touch?'Asia/Kolkata':'America/New_York',
    reducedMotion:mode==='reduced'?'reduce':'no-preference'})
  const shot=label=>page.screenshot({path:'review/'+name+'-'+label+'.png',timeout:16000})
  const waitState=(name)=>page.waitForSelector('[data-state="'+name+'"]',{timeout:35000})
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(name,m.text().slice(0,365))})
  page.on('pageerror',e=>{console.log('ERROR',e);errors.push(e)})
  page.on('requestfailed',r=>{console.log('FAILED',r.url().slice(0,125));errors.push(r.url().slice(0,120))})
  page.on('request',req=>{if(url.startsWith('file:') && req.url().startsWith('http')) errors.push('External request')})
  await page.addInitScript(()=>{window.open=(url)=>{window.testDraft=url}})
  await page.goto(url)
  await waitState('ready')
  await page.waitForTimeout(590)
  console.log(name,await page.locator('canvas').getAttribute('data-renderer'))
  await shot('entry')
  assert.equal(await page.locator('audio').evaluate(el=>el.paused),true)
  assert.equal(await page.locator('.stage').getAttribute('data-state'),'ready')
  await page.evaluate(()=>{
    window.framesSeen=[]
    const callback=()=>{ if(document.querySelector('.opening')) {window.framesSeen.push(performance.now());requestAnimationFrame(callback)} }
    document.querySelector('.enter').addEventListener('click',()=>requestAnimationFrame(callback))
  })
  if(touch) await page.touchscreen.tap(Math.floor(width*.5), Math.floor(height*.64))
  else await page.locator('.enter').press('Enter')
  const start=Date.now()
  if(mode==='normal'){
    for(const t of [3000,4020,4540,5110,5580,6040,6600,7200,7920,8590]) {
      if(Date.now()-start > t+350) continue
      await page.waitForTimeout(Math.max(0,t-Date.now()+start))
      await shot(t)
    }
  }
  await waitState('open')
  console.log(name,'Open after', Date.now()-start,'ms, rendered frames',await page.evaluate(()=>window.framesSeen.length))
  await page.waitForTimeout(850)
  await shot('open')
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>.2,null,{timeout:6000})
  const playhead=()=>page.locator('audio').evaluate(el=>el.currentTime)
  const mark=await playhead()
  await page.locator('.sound').click()
  assert.equal(await page.locator('audio').evaluate(el=>el.muted),true)
  await page.locator('.sound').click()
  assert.equal(await page.locator('audio').evaluate(el=>el.muted),false)
  assert.equal(await page.locator('.guest').textContent(),'Pinki')
  assert.equal(await page.locator('.age').textContent(),'Turns 49')
  assert.equal(await page.locator('iframe').count(),0)
  assert.doesNotMatch(await page.locator('body').innerText(),/Turns 40|Emily|Google Maps/i)
  assert.equal(await page.locator('.guest').evaluate(e=>getComputedStyle(e).opacity),'1')
  await page.locator('.cue').click()
  await page.waitForFunction(()=>document.querySelector('.scroll-area').scrollTop>=innerHeight*.87)
  await page.waitForTimeout(825)
  await shot('scrolled')
  const center=async query=>page.locator(query).evaluate(el=>el.scrollIntoView({block:'center'}))
  await center('.save-block')
  await page.waitForTimeout(780)
  await shot('heart')
  const heart=await page.locator('.scratch').boundingBox()
  assert.ok(heart)
  if(name==='tablet'){
    await page.locator('.scratch').press('Enter')
  }else if(name==='small'){
    await page.locator('.alternative button').tap()
  }else{
    const move=(x,y,steps=7)=>page.mouse.move(heart.x+x*heart.width,heart.y+y*heart.height,{steps})
    await move(.2,.38)
    await page.mouse.down()
    await move(.81,.19)
    await shot('scratching')
    await move(.18,.52)
    await move(.84,.39)
    await move(.36,.68)
    await move(.65,.62)
    await move(.49,.84)
    await page.mouse.up()
  }
  await page.waitForSelector('.revealed',{timeout:3500})
  await page.waitForTimeout(1150)
  await shot('date')
  const text=await page.locator('.date-ink').innerText()
  assert.match(text,/December 25, 2026/)
  assert.match(text,/Friday/)
  assert.match(text,/11:00 AM/)
  const picker=await page.evaluate(()=>{
    if(location.protocol==='file:' && typeof window.showSaveFilePicker==='function'){
      // Avoid an unattended OS prompt. Exercise the same stream and check
      // the byte content that the browser hands to the selected destination.
      window.showSaveFilePicker=async options=>{
        window.pickedName=options.suggestedName
        return {createWritable:async()=>({
          write:blob=>{window.exported=blob.text()},
          close:async()=>{window.picked=true}
        })}
      }
      return true
    }
    const create=URL.createObjectURL
    URL.createObjectURL=blob=>{
      window.exported=blob.text()
      return create.call(URL,blob)
    }
  })
  const downloaded=picker?null:page.waitForEvent('download',{timeout:9500})
  await page.locator('.save').click()
  const file=await downloaded
  if(picker)await page.waitForFunction(()=>window.picked)
  assert.equal(picker?await page.evaluate(()=>window.pickedName):file.suggestedFilename(),'Birthday-2026-12-25.ics')
  const event=await page.evaluate(()=>window.exported)
  if(picker)console.log(name,'Local Save As data verified with a simulated file chooser')
  else{
    const failure=await file.failure()
    if(!failure)assert.equal(await readFile(await file.path(),'utf8'),event)
    else console.log(name,'Calendar download',failure,'by browser. Checking the original data and local .ics file.')
  }
  const stripTimestamp=txt=>txt.replace(/DTSTAMP:\d+T\d+Z/,'DTSTAMP')
  assert.equal(stripTimestamp(await readFile('Birthday.ics','utf8')),stripTimestamp(event))
  assert.match(event,/DTSTART:20261225T053000Z/)
  assert.ok(event.replace(/\r\n /g,'').replaceAll('\\,',',').includes("LOCATION:Daddy's Buoi Cafe, Main, Alipur Rd, Bhorgarh, Narela, Delhi, 110040, India"))
  assert.ok(event.includes('SUMMARY:Pinki’s Birthday Party'))
  await center('.cake')
  await page.waitForTimeout(mode==='normal'?950:220)
  await page.locator('.cake img').evaluate(img=>img.decode())
  await shot('cake')
  if(mode==='normal'){
    const glow=()=>page.locator('.cake canvas').evaluate(el=>el.toDataURL().slice(-5000))
    const first=await glow()
    await page.waitForTimeout(270)
    assert.ok(await glow()!==first,'Candle and petal animation should change')
  }
  await center('.countdown')
  await page.waitForTimeout(470)
  await shot('countdown')
  const counter=await page.locator('.units strong').allTextContents()
  const delta=Math.max(0,Math.ceil((Date.parse('2026-12-25T05:30:00Z')-Date.now())/1000))
  const shown=counter.reduce((v,n,i)=>v+Number(n)*[86400,3600,60,1][i],0)
  assert.ok(Math.abs(shown-delta)<4)
  await center('.schedule')
  await page.waitForTimeout(mode==='normal'?1940:100)
  await shot('program')
  await center('.venue')
  await page.waitForTimeout(mode==='normal'?1270:100)
  await shot('venue')
  assert.equal(await page.locator('.venue h3').textContent(),"DADDY’S BUOI CAFE")
  assert.equal(await page.locator('.gilt-action').getAttribute('href'),'https://www.google.com/maps/dir/?api=1&destination=DADDY%27S%20BUOI%20CAFE%2C%20Main%2C%20Alipur%20Rd%2C%20Bhorgarh%2C%20Narela%2C%20Delhi%2C%20110040%2C%20India')
  await center('.gallery')
  await page.locator('.original').evaluate(el=>el.decode())
  assert.deepEqual(await page.locator('.original').evaluate(i=>[i.naturalWidth,i.naturalHeight]),[960,1280])
  await shot('portrait')
  await center('.rsvp')
  await page.waitForTimeout(mode==='normal'?1140:130)
  await shot('rsvp')
  await page.locator('.reply').click()
  assert.equal(await page.evaluate(()=>window.testDraft),undefined)
  await page.locator('input[name=guest]').fill('Asha & Jay')
  await page.locator('select').selectOption({index:1})
  await page.locator('textarea').fill('Happy birthday, Pinki! #celebrate')
  await page.locator('.reply').click()
  const link=new URL(await page.evaluate(()=>window.testDraft))
  assert.equal(link.origin,'https://wa.me')
  const number=await page.evaluate(()=>JSON.parse(document.getElementById('birthday').textContent).whatsapp)
  assert.equal(link.pathname,'/'+number.replace(/\D/g,''))
  const message=link.searchParams.get('text')
  for(const key of ['Pinki','Asha & Jay','Friday, December 25, 2026','11:00 AM IST',"Daddy's Buoi Cafe, Main, Alipur Rd, Bhorgarh, Narela, Delhi, 110040, India",'Yes, I’ll be there','#celebrate'])
    assert.ok(message.includes(key))
  await page.locator('.scroll-area').evaluate(el=>el.scrollTop=el.scrollHeight)
  await page.waitForTimeout(mode==='normal'?3310:250)
  await page.locator('.dusk').evaluate(img=>img.decode())
  await shot('closing')
  assert.ok(await playhead()>mark+3)
  assert.ok(await page.locator('audio').evaluate(a=>!a.paused&&!a.error&&a.loop))
  assert.equal(await page.locator('.signature').textContent(),'Harshita')
  assert.equal(await page.locator('.closing h2').textContent(),'Until We Meet…')
  assert.equal(await page.locator('.closing time').textContent(),'25 December 2026')
  assert.equal(await page.locator('body').innerText().then(t=>t.match(/Harshita/g)?.length),1)
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.shared=data}})
  })
  await page.locator('.share').click()
  const details=await page.evaluate(()=>window.shared)
  assert.ok(details.text.includes('Pinki'))
  assert.ok(!details.url)
  await page.evaluate(()=>{
    Object.defineProperty(navigator,'share',{value:undefined})
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async data=>{window.copied=data}}})
  })
  await page.locator('.share').click()
  assert.equal(await page.evaluate(()=>window.copied),details.text)
  assert.equal(await page.locator('.scroll-area').evaluate(el=>el.scrollWidth),width)
  await page.locator('.return').click()
  await waitState('ready')
  assert.equal(await page.locator('.scroll-area').evaluate(e=>e.scrollTop),0)
  await page.waitForTimeout(600)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
  assert.equal(await page.locator('.cue').count(),0)
  await page.close()
}
try {
  const tests={mobile:[390,844,'mobile'],wide:[1440,810,'wide'],tablet:[768,1024,'tablet','reduced'],small:[320,568,'small','reduced'],ultra:[1920,800,'ultra','reduced'],quick:[390,844,'quick','reduced']}
  for(const id of process.argv.length>2?process.argv.slice(2):Object.keys(tests)) await test(...tests[id])
  assert.deepEqual(errors,[])
  console.log('All checks passed')
}finally{await browser.close()}
