import {chromium} from 'playwright-core'
import {writeFileSync} from 'node:fs'
const browser=await chromium.launch({channel:'chrome',headless:true})
const page=await browser.newPage({reducedMotion:'reduce',deviceScaleFactor:2})
await page.goto(process.env.URL||'http://127.0.0.1:5198/')
await page.waitForSelector('canvas[data-ready]')
await page.addStyleTag({content:'header, section {visibility:hidden!important}'})
const client=await page.context().newCDPSession(page)
for(const [width,height,file] of [[1440,900,'desktop'],[390,844,'mobile']]){
  await page.setViewportSize({width,height})
  await page.waitForTimeout(500)
  const clip=await page.locator('canvas').boundingBox()
  const {data}=await client.send('Page.captureScreenshot',{format:'webp',quality:94,clip:{...clip,scale:width>400?.75:1}})
  writeFileSync('public/'+file+'.webp',Buffer.from(data,'base64'))
}
await browser.close()
