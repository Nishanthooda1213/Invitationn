import {chromium} from 'playwright-core'
import {preview} from 'vite'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'

const server=await preview({preview:{host:'127.0.0.1',port:4192}})
const base=server.resolvedUrls.local[0]
const browser=await chromium.launch({channel:'msedge',headless:true})
try{
  for(const simple of [false,true]){
    const page=await browser.newPage({viewport:{width:412,height:915},hasTouch:true,isMobile:true,acceptDownloads:true})
    const errors=[]
    page.on('pageerror',error=>errors.push(error))
    page.on('console',m=> {if(m.type()==='error') errors.push(m.text().slice(0,420))})
    page.on('request',r=>{if(r.url().startsWith('http')&&!r.url().startsWith(base)) errors.push('Unexpected network request')})
    if(simple) await page.addInitScript(()=>{
      const original=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        if(type==='webgl2')return null
        return original.call(this,type,...args)
      }
    })
    await page.goto(base)
    const state=expected=>page.waitForSelector('[data-state="'+expected+'"]',{timeout:16000})
    await state('ready')
    assert.equal(await page.locator('canvas').getAttribute('data-renderer'),simple?'still':'three')
    await page.waitForTimeout(500)
    await page.touchscreen.tap(200,530)
    await state('opening')
    await page.waitForTimeout(5500)
    await page.setViewportSize({width:915,height:412})
    await page.waitForTimeout(1090)
    await page.screenshot({path:'review/'+(simple?'dissolve':'rotate')+'.png'})
    await state('open')
    await page.setViewportSize({width:412,height:915})
    await page.waitForTimeout(700)
    await page.screenshot({path:'review/'+(simple?'fallback-open':'edge-open')+'.png'})
    assert.equal(await page.locator('.guest').evaluate(e=>getComputedStyle(e).opacity),'1')
    await page.locator('.cue').tap()
    await page.waitForFunction(()=>document.querySelector('.scroll-area').scrollTop>780)
    await page.waitForTimeout(710)
    await page.locator('.save-block').evaluate(el=>el.scrollIntoView({block:'center'}))
    await page.waitForTimeout(810)
    const start=await page.locator('.scroll-area').evaluate(el=>el.scrollTop)
    const b=await page.locator('.scratch').boundingBox()
    const device=await page.context().newCDPSession(page)
    const drag=(x,y,type='touchMove')=>device.send('Input.dispatchTouchEvent',{
      type,touchPoints:type==='touchEnd'?[]:[{x:b.x+x*b.width,y:b.y+y*b.height,id:1}]
    })
    await drag(.17,.36,'touchStart')
    await drag(.66,.19)
    await drag(.86,.27)
    await drag(.14,.46)
    await drag(.8,.48)
    await drag(.27,.63)
    await drag(.66,.64)
    await drag(.5,.83)
    await drag(0,0,'touchEnd')
    await page.waitForSelector('.revealed',{timeout:3600})
    assert.equal(await page.locator('.scroll-area').evaluate(el=>el.scrollTop),start)
    await page.waitForTimeout(1200)
    await page.screenshot({path:'review/'+(simple?'dissolve-date':'edge-date')+'.png'})
    if(!simple){
      const download=page.waitForEvent('download',{timeout:10000})
      await page.locator('.save').tap()
      const file=await download
      const reason=await file.failure()
      if(!reason) {
        assert.match(await readFile(await file.path(),'utf8'),/DTSTART:20261225T053000Z/)
        console.log('Edge saved calendar and date checked')
      }else console.log('Edge download result',reason)
    }
    await page.setViewportSize({width:915,height:412})
    await page.waitForTimeout(240)
    assert.equal(await page.locator('.revealed').count(),1)
    assert.equal(await page.locator('.scroll-area').evaluate(el=>el.scrollWidth),915)
    await page.setViewportSize({width:412,height:915})
    await page.locator('.scroll-area').evaluate(el=>el.scrollTop=0)
    await page.waitForFunction(()=>document.querySelector('.scroll-area').scrollTop===0)
    await page.locator('.replay').tap()
    await state('ready')
    await page.waitForTimeout(600)
    await page.screenshot({path:'review/'+(simple?'still':'replayed')+'.png'})
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.locator('.enter').press('Space')
    await state('open')
    assert.equal(await page.locator('.revealed').count(),0)
    await page.clock.setFixedTime(new Date('2026-12-25T05:29:57Z'))
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
    await page.waitForSelector('.units strong',{state:'attached',timeout:2500})
    await page.clock.setFixedTime(new Date('2026-12-25T05:30:04Z'))
    await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')))
    await page.waitForSelector('.countdown h2:has-text("Happy Birthday, Pinki!")',{state:'attached',timeout:3500})
    assert.deepEqual(errors,[])
    console.log('Edge local rotation, touch scratching, replay, countdown expiry and reduced motion passed',simple?'without WebGL':'with WebGL')
    await page.close()
  }
}finally{
  await browser.close()
  await server.close()
}
