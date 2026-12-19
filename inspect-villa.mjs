import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:"chrome",headless:true})
try{
  const p=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce'})
  p.on('pageerror',e=>console.log(e.message))
  p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,200))})
  await p.goto(process.env.INVITATION_TEST_URL || pathToFileURL('Invitation.html').href)
  await p.click('.enter')
  await p.waitForSelector('.stage.open')
  await p.evaluate(()=>Promise.all([...document.images].map(i=>{i.loading='eager';return i.decode()})))
  for(const [width,height] of [[390,844],[1366,768],[320,568],[768,1024]]){
    await p.setViewportSize({width,height})
    for(const item of ['schedule','venue','gallery','rsvp','closing']){
      await p.locator('.'+item).evaluate(e=>e.scrollIntoView({block:'center'}))
      await p.waitForTimeout(145)
      await p.screenshot({path:'review/'+width+'-'+item+'.png'})
    }
    console.log(width,'done')
  }
}finally{await browser.close()}
