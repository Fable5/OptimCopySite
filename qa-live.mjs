import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'})
const url=process.env.URL||'http://127.0.0.1:5198/'
page.on('pageerror',e=>console.log(e))
page.on('console',m=>{ if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,2000))})
await page.goto(url)
await page.waitForSelector('canvas[data-ready]')
await page.waitForTimeout(2100)
async function shot(name){await page.screenshot({path:'screens/'+name+'.png'})}
await shot('motion')
await page.mouse.click(1000,340)
await page.waitForTimeout(715)
await shot('turn')
await page.waitForTimeout(1100)
await shot('reverse')
console.log('frame sample',await page.evaluate(()=>new Promise(resolve=>{
 const dt=[],start=performance.now()
 let p=start
 function measure(t){
   dt.push(t-p)
   p=t
   if(t-start<4800) requestAnimationFrame(measure)
   else resolve({fps:dt.length*1000/(t-start),p95:dt.sort((a,b)=>a-b)[Math.floor(dt.length*.95)],buffer:document.querySelector('canvas').width})
 }
 requestAnimationFrame(measure)
})))
assert.equal(await page.locator('.controls,#flip,#pause').count(),0)
await page.locator('canvas').press('Enter')
await page.mouse.move(10,890)
await page.waitForTimeout(1910)
await shot('last')
await page.locator('canvas').press('Space')
assert.equal(await page.locator('canvas').getAttribute('data-paused'),'true')
for(let panel of ['services','about','contacts','order']){
 await page.click('[data-panel='+panel+']')
 assert(await page.locator('dialog').isVisible())
 await page.keyboard.press('Escape')
}
await page.setViewportSize({width:390,height:844})
await page.click('.menu')
await page.click('#body [data-panel=contacts]')
assert((await page.locator('#body').innerText()).includes('Бибиревская'))
await page.keyboard.press('Escape')
await page.click('.more')
assert(await page.locator('#body a').count()===5)
await page.keyboard.press('Escape')
await page.emulateMedia({reducedMotion:'reduce'})
await page.mouse.click(180,550)
await shot('phone-reverse')
console.log('controls ok')
await page.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(type,...args){
    return type==='webgl2'?null:original.call(this,type,...args)
  }
})
await page.reload()
await page.waitForSelector('.still')
await shot('fallback-mobile')
await page.setViewportSize({width:1366,height:768})
await page.waitForTimeout(300)
await shot('fallback')
await browser.close()
