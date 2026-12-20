// Package the built Vite app as a single, offline, double-clickable demo.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs'
const dist = 'dist/'
const read = file=>readFileSync(dist+file,'utf8')
const data = (file,mime)=>'data:'+mime+';base64,'+readFileSync(dist+file).toString('base64')
const assets=readdirSync(dist+'assets')
const js=name=>'assets/'+assets.find(file=>file.startsWith(name+'-') && file.endsWith('.js'))
const css=read('assets/'+assets.find(file=>file.endsWith('.css')))
  .replace(/url\(\.\.\/(\w+.webp)\)/g,(_,file)=>'url('+data(file,'image/webp')+')')
  .replace(/url\(\.\/([\w-]+.woff2)\)/g,(_,file)=>'url('+data('assets/'+file,'font/woff2')+')')
const scene=js('scene')
const main=read(js('index')).replace('./'+scene.slice(7),data(scene,'text/javascript'))
const html=read('index.html').replaceAll('./mark.svg',data('mark.svg','image/svg+xml'))
  .replace(/<script type="module"[^>]+><\/script>/,'')
  .replace(/<link rel="stylesheet"[^>]+>/,()=>'<style>'+css+'</style>')
  .replace('</body>',()=>'<script type="module">'+main+'</script></body>')
const credits=['Three','Onest'].map(name=>readFileSync(name+'-LICENSE.txt','utf8')).join('\n')
const standalone = html+'\n<!--\n'+credits+'\n-->'
writeFileSync('OptimCopy.html', standalone)
writeFileSync('index.html', standalone)
for (const name of ['Three', 'Onest']) {
  writeFileSync(dist+name+'-LICENSE.txt', readFileSync(name+'-LICENSE.txt'))
}
