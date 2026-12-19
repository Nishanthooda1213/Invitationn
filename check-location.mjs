import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
  const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true,reducedMotion:'reduce'})
  page.on('pageerror',e=>console.log(e.message.slice(0,120)))
  page.on('response',r=>{if(r.request().isNavigationRequest()) console.log(r.status(),r.url().slice(0,220))})
  page.on('requestfailed',r=>{if(r.isNavigationRequest()) console.log(r.failure())})
  await page.goto('http://127.0.0.1:4173/')
  await page.locator('.enter').tap()
  await page.locator('.venue').evaluate(e=>e.scrollIntoView({block:'center'}))
  await page.locator('.map-toggle').tap()
  await page.waitForTimeout(5300)
  await page.screenshot({path:'review/venue-map.png'})
  await page.locator('.map-toggle').tap()
  assert.equal(await page.locator('iframe').count(),0)
  const target=await page.locator('.gilt-action').getAttribute('href')
  assert.equal(target,'https://www.google.com/maps/dir/?api=1&destination=DADDY%27S%20BUOI%20CAFE%2C%20Main%2C%20Alipur%20Rd%2C%20Bhorgarh%2C%20Narela%2C%20Delhi%2C%20110040%2C%20India')
  console.log('Directions URL verified')
}finally{await browser.close()}
