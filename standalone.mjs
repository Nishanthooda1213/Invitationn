// One offline entry point. Keep dist/ as the normal Vite production build too.
import {readFileSync, writeFileSync, readdirSync} from 'node:fs'
import {calendar} from './src/calendar.js'

const root = 'dist/'
let html = readFileSync(root+'index.html', 'utf8')
const birthday=JSON.parse(html.match(/<script id="birthday"[^>]*>([\s\S]+?)<\/script>/)[1])
writeFileSync('Birthday.ics',calendar(birthday))
const files = readdirSync(root+'assets')
const types = { m4a:'audio/mp4', jpeg:'image/jpeg', jpg:'image/jpeg', woff2:'font/woff2', webp:'image/webp', svg:'image/svg+xml', woff:'font/woff' }
const resources = new Map()
for (const file of files) {
  const mime = types[file.split('.').pop()]
  if (mime) resources.set(file, 'data:'+mime+';base64,'+readFileSync(root+'assets/'+file).toString('base64'))
}

function load(file) {
  let source = readFileSync(root+'assets/'+file,'utf8')
  for (const [name,uri] of resources) {
    source = source.replaceAll('./'+name,uri).replaceAll('../assets/'+name,uri)
    source = source.replaceAll('"'+name+'"', '"'+uri+'"')
  }
  return source
}
html = html.replace(/<link[^>]*href="\.\/assets\/([^"]+\.css)"[^>]*>/g, (_,file)=>'<style>'+load(file)+'</style>')
html = html.replace(/<script[^>]*src="\.\/assets\/([^"]+\.js)"[^>]*><\/script>/g,
  (_,file)=>'<script type="module">'+load(file).replace(/<\/script/gi,'<\\/script')+'</script>')
const notices = ['react','react-dom','three','@fontsource/pinyon-script','@fontsource/great-vibes','@fontsource/cormorant-garamond'].map(name =>
  name+'\n'+readFileSync('node_modules/'+name+'/LICENSE','utf8')
).join('\n\n')+'\n\nGSAP\n'+readFileSync('node_modules/gsap/README.md','utf8').split('### License').pop()
writeFileSync(root+'THIRD-PARTY.txt',notices)
html+='\n<!--\n'+notices.replaceAll('--','- -')+'\n-->\n'
writeFileSync('Invitation.html',html)
console.log('Offline invitation:', (Buffer.byteLength(html)/1048576).toFixed(2), 'MiB')
