// Export web copies at the native resolution of each art master.
import { chromium } from 'playwright-core'
import { mkdir, readdir, writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

const browser = await chromium.launch({channel:'chrome', headless:true})
try {
  const page = await browser.newPage()
  await mkdir('src/images',{recursive:true})
  for (const name of (await readdir('art')).filter(name => name.endsWith('.png') &&
    (!process.argv[2] || process.argv.slice(2).includes(name.slice(0,-4))))) {
    await page.goto(pathToFileURL('art/'+name).href)
    const [width,height,url] = await page.evaluate(async (name) => {
      const img=document.images[0]
      await img.decode()
      const c=document.createElement('canvas')
      const factor=name==='petal.png'?144/img.naturalWidth:1
      c.width=Math.round(img.naturalWidth*factor)
      c.height=Math.round(img.naturalHeight*factor)
      const ctx=c.getContext('2d')
      ctx.imageSmoothingQuality='high'
      ctx.drawImage(img,0,0,c.width,c.height)
      const quality=/^(orangerie|marmo|loggia|vespero|notte|invito|petal|ora|giardino|dolce|torta|zaffiro)\./.test(name) ? .89 : .955
      return [c.width,c.height,c.toDataURL('image/webp',quality)]
    },name)
    const buffer = Buffer.from(url.split(',')[1], 'base64')
    console.log(name, width,height, Math.ceil(buffer.length/1024),'KiB')
    await writeFile('src/images/'+name.replace('.png','.webp'),buffer)
  }
} finally {
  await browser.close()
}
