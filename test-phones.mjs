import {chromium,webkit,devices} from 'playwright-core'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const base='http://127.0.0.1:4173/'
const guest='https://birthday.example.org/pinki/'
const engine=process.argv[2]==='webkit'?'webkit':'chrome'
const browser=await (engine==='webkit'?webkit:chromium).launch({headless:true,...(engine==='chrome'?{channel:'chrome'}:{})})
try{
  const type=engine==='webkit'?'iPhone 13':'Pixel 7'
  const page=await browser.newPage({...devices[type],reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,95))})
  await page.addInitScript(()=>{
    Object.defineProperty(navigator,'share',{configurable:true,value:async data=>{window.shared=data}})
    Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async s=>{window.copied=s}}})
    window.open=url=>{window.draft=url}
  })
  // The hypothetical public URL is fulfilled entirely from local build files.
  await page.route(guest+'**',async route=>{
    const pathname=new URL(route.request().url()).pathname.slice('/pinki/'.length)
    assert.ok(!pathname.includes('..'))
    await route.fulfill({path:'dist/'+(pathname||'index.html')})
  })
  await page.goto(base)
  assert.equal(await page.locator('audio').evaluate(el=>el.paused),true)
  await page.locator('.enter').tap()
  await page.waitForSelector('.open')
  const playback=()=>page.locator('audio').evaluate(a=>[a.currentTime,a.duration,a.muted,a.paused,a.loop,a.error?.message])
  await page.waitForTimeout(1100)
  console.log(type,'Audio state',await playback())
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>.3,null,{timeout:7000})
  const before=await playback()
  assert.ok(before[1]>179 && before[1]<181 && !before[2] && !before[3] && before[4])
  await page.locator('.sound').tap()
  await page.waitForTimeout(480)
  const muted=await playback()
  assert.ok(muted[0]>before[0] && muted[2])
  await page.locator('.sound').tap()
  assert.ok(!(await playback())[2])
  assert.equal(await page.locator('.age').textContent(),'Turns 49')
  console.log(type,await page.locator('canvas[data-renderer]').getAttribute('data-renderer'))
  await page.locator('.cue').tap()
  await page.locator('.alternative button').tap()
  await page.waitForSelector('.revealed')
  for(const item of ['save-block','cake','countdown','venue','gallery','rsvp','closing']){
    await page.locator('.'+item).evaluate(e=>e.scrollIntoView({block:'center'}))
    await page.waitForTimeout(480)
    await page.screenshot({path:'review/'+engine+'-phone-'+item+'.png'})
  }
  await page.evaluate(()=>Promise.all(Array.from(document.images,i=>i.decode())))
  assert.ok((await playback())[0]>muted[0]+2)
  await page.locator('audio').evaluate(el=>el.currentTime=el.duration-.45)
  await page.waitForFunction(()=>document.querySelector('audio').currentTime<4,null,{timeout:6500})
  console.log(type,'Music started on tap, mute, resume, section continuity and loop passed')
  await page.locator('.share').tap()
  assert.equal((await page.evaluate(()=>window.shared)).url,undefined)
  await page.locator('.return').tap()
  await page.waitForSelector('.ready')
  assert.equal(await page.locator('.celebration').count(),0)
  // Use the real media endpoint so WebKit can request byte ranges during retry.
  await page.goto(base)
  await page.locator('audio').evaluate(el=>{
    el.play=()=>{
      delete el.play
      return Promise.reject(new DOMException('Permission needed','NotAllowedError'))
    }
  })
  await page.locator('.enter').tap()
  await page.getByRole('button',{name:'Retry music'}).tap()
  await page.waitForFunction(()=>document.querySelector('audio').currentTime>.2,null,{timeout:7000})
  assert.equal(await page.locator('.retry-song').count(),0)
  console.log(type,'Recovered after simulated playback denial')
  await page.goto(guest+'?private=unused#rsvp')
  await page.locator('.enter').tap()
  await page.locator('.share').tap()
  assert.equal(await page.evaluate(()=>window.shared.url),guest)
  await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:undefined}))
  await page.locator('.share').tap()
  assert.equal(await page.evaluate(()=>window.copied),guest)
  assert.deepEqual(errors,[])
  console.log('Phone flow, replay, preview safety and simulated deployment URL sharing passed')
}finally{await browser.close()}
