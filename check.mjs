import {chromium} from 'playwright-core'
import {mkdirSync,writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader']})
const page=await browser.newPage({reducedMotion:'reduce'})
page.on('pageerror',e=>console.log(e))
page.on('console',m=>{ if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,2000))})
mkdirSync('screens',{recursive:true})
const url=process.env.URL||'http://127.0.0.1:5198/'
await page.goto(url)
await page.waitForSelector('canvas[data-ready]',{timeout:15000})
console.log(await page.evaluate(()=>{let gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
for(const width of (process.argv.slice(2).length?process.argv.slice(2).map(Number):[1440,390,1366,1024,1920,768])){
 const height=({1440:900,390:844,1366:768,1024:768,1920:1080,768:1024,320:650,375:812,931:680})[width]||800
 await page.setViewportSize({width,height})
 await page.waitForTimeout(380)
 console.log(width,await page.evaluate(()=>[document.body.scrollWidth,document.body.scrollHeight,...['h1','section','.stage'].map(q=>{const {x,y,width,height}=document.querySelector(q).getBoundingClientRect();return [x,y,width,height].map(Math.round)})]))
 await page.screenshot({path:'screens/'+width+'.png',fullPage:true})
}
await browser.close()

