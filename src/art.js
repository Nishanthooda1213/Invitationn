import facade from './images/facade.webp'
import salon from './images/gallery.webp'
import phone from './images/phone.webp'
import portrait from './images/aria.webp'
import wood from './images/wood.webp'
import salonTall from './images/salonTall.webp'
import salonClear from './images/salonClear.webp'
import panorama from './images/panorama.webp'
import terrazza from './images/terrazza.webp'
import flowers from './images/flowers.webp'
import divan from './images/divan.webp'

// Coordinates are measured in the master photographs. Keep the aperture and
// texture registration in the same coordinate system on every screen.
export function composition(aspect) {
  const mobile = aspect < .615
  const narrowRoom = aspect < .76
  const c = mobile ?
    {front:phone, cx:469.4, base:1575, crown:727, radius:178, rise:173,
      width:941, height:1672, stretch:1.09, view:1516, bottom:1633} :
    {front:facade, cx:823.5, base:900.5, crown:314, radius:137.2, rise:132,
      width:1672, height:941, stretch:1, view:914, bottom:936}
  const R = c.radius*c.stretch
  return {
    ...c, R, H: c.base-c.crown,
    aspect, narrowRoom, mobile, wood,
    inside:narrowRoom ? salonTall : salonClear,
    original:narrowRoom ? portrait : salon,
    terrace:aspect < 1.03 ? terrazza : panorama,
    span: c.view*aspect, top:c.bottom-c.view,
    lens:c.view*1.13,
    wallWidth:Math.max(c.width*c.stretch,c.view*aspect*1.028),
  }
}
const cache = new Map()
export function imageFor(src) {
  if (!cache.has(src)) {
    const img = new Image()
    img.src = src
    cache.set(src, img.decode().then(()=>img))
  }
  return cache.get(src)
}

export async function fetchArt(c,webgl) {
  const [front, inside, lake, wood, roses, sofa] = await Promise.all([
    imageFor(c.front), imageFor(webgl ? c.inside : c.original), imageFor(c.terrace),
    webgl && imageFor(c.wood), webgl && imageFor(flowers), webgl && imageFor(divan),
    document.fonts.load('80px "Pinyon Script"'), document.fonts.load('80px "Great Vibes"'),
  ])
  return {front, inside, lake, wood, roses, sofa}
}

export function makeLettering(c, still=false) {
  const canvas = document.createElement('canvas')
  const W = canvas.width = 1344
  const H = canvas.height = Math.round(W*c.H/(2*c.R))
  const ctx = canvas.getContext('2d')
  ctx.textAlign='center'
  ctx.fillStyle='#063751'
  ctx.shadowColor='rgba(215,251,255,.65)'
  ctx.shadowOffsetY=2
  ctx.shadowBlur=3
  const font = '400 '+W*.244+'px "Pinyon Script"'
  ctx.font = font
  const rows = still ? [['You’re',.274],['Invited',.39]] : [['You’re',.345],['Invited',.466]]
  for (const [label, y] of rows) {
    const m = ctx.measureText(label)
    const x = W/2 + (m.actualBoundingBoxLeft-m.actualBoundingBoxRight)/2
    ctx.fillText(label, x, H*y)
    ctx.strokeStyle='rgba(6,51,72,.62)'
    ctx.lineWidth=3.25
    ctx.strokeText(label, x, H*y)
  }
  ctx.shadowBlur=0
  ctx.font='400 '+Math.round(W*.064)+'px Georgia, serif'
  ctx.letterSpacing='5px'
  const sub = 'tap to open'
  const y=H*(still ? .45 : .526)
  const line = ctx.measureText(sub).width/2 + 38
  ctx.fillText(sub, W/2, y+21)
  for(const sign of [-1,1]) {
    ctx.save()
    ctx.translate(W/2+sign*line,y)
    ctx.scale(sign,1)
    ctx.strokeStyle='#184659'
    ctx.lineWidth=3.8
    ctx.beginPath()
    ctx.moveTo(0,0); ctx.lineTo(120,0)
    ctx.stroke()
    ctx.beginPath()
    ctx.moveTo(27,0);ctx.quadraticCurveTo(47,-4,54,-17)
    ctx.quadraticCurveTo(61,-4,81,0);ctx.quadraticCurveTo(61,4,54,17)
    ctx.quadraticCurveTo(47,4,27,0)
    ctx.fill()
    ctx.restore()
  }
  return canvas
}
