// Exercise the actual desk button and the same Web Audio graph as the mixer.
const assert = require('node:assert/strict')
const {chromium} = require('playwright')
const {pathToFileURL} = require('node:url')
const path = require('node:path')
const url = process.argv[2] || pathToFileURL(path.resolve(__dirname,'../public/index.html')).href

async function run(browser) {
  const page = await browser.newPage({viewport:{width:1366,height:768}, hasTouch:true})
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  page.setDefaultTimeout(6000)
  const button = name => page.getByRole('button',{name,exact:true})
  const radio = button('Radio')
  const playing = () => page.waitForFunction(() => engine.channels.get('radio')?.source &&
    engine.context.state==='running' && engine.channels.get('radio').level===1)
  await page.addInitScript(() => localStorage.setItem('ambient-pixel-world.scene','firewatch-tower'))
  await page.goto(url)
  await radio.waitFor()
  assert(await page.evaluate(() => !started && !engine.context && !scene.active.radio.playing))
  await radio.click()
  await playing()
  const loop = await page.evaluate(async () => {
    const source = engine.channels.get('radio').source
    const {buffer,loopStart,loopEnd} = source
    window.station = source
    // Render across a wrap on the audio clock, independent of the display rate.
    const ctx = new OfflineAudioContext(2,32000,32000)
    const test = ctx.createBufferSource()
    Object.assign(test,{buffer,loop:source.loop,loopStart,loopEnd})
    test.connect(ctx.destination)
    test.start(0,loopEnd-.5)
    const audio = await ctx.startRendering()
    const samples = audio.getChannelData(0)
    const jump = Math.abs(samples[16000]-samples[15999])
    const rms = data => Math.sqrt(data.reduce((s,v) => s+v*v,0)/data.length)
    return {duration:loopEnd-loopStart, jump, before:rms(samples.slice(0,16000)),
      after:rms(samples.slice(16000)), alone:!started && engine.channels.size===1}
  })
  console.log(loop)
  assert(loop.alone && loop.duration===30 && loop.jump<.005 && loop.before>.002 && loop.after>.002)
  await button('Settings').click()
  await page.locator('.master input').press('PageDown')
  await page.waitForFunction(() => Math.abs(engine.master.gain.value-.32)<.001)
  await page.locator('.master .mute').click()
  await page.waitForFunction(() => engine.context.state==='suspended')
  await page.locator('.master .mute').click()
  await playing()
  assert(await page.evaluate(() => station===engine.channels.get('radio').source && !started))
  await page.keyboard.press('Escape')
  await radio.click()
  await page.waitForFunction(() => !engine.channels.get('radio').source && engine.context.state==='suspended')
  console.log('PASS  radio-only playback, seamless 30s wrap, master volume, mute and idle')
  await button('Play Fireplace').click()
  await page.waitForFunction(() => engine.channels.get('fireplace')?.source)
  await page.evaluate(() => { window.fire = engine.channels.get('fireplace').source })
  await page.setViewportSize({width:320,height:568})
  await page.emulateMedia({reducedMotion:'reduce'})
  await button('Hide UI').tap()
  await radio.tap()
  await playing()
  await button('Desk lamp').tap()
  await button('Hanging lantern').tap()
  assert(await page.evaluate(() => scene.active.radio.playing &&
    !scene.active.lights.desk.target && !scene.active.lights.lantern.target))
  assert(await page.locator('.channels').isHidden())
  await page.keyboard.press('Escape')
  await radio.press('Space')
  await radio.press('Enter')
  await playing()
  await button('Settings').tap()
  await button('Forest Cabin').tap()
  await page.waitForFunction(() => scene.id==='forest-cabin' && !engine.channels.get('radio').source)
  assert(await page.evaluate(() => engine.channels.get('fireplace').source===fire))
  await button('Settings').tap()
  await button('Firewatch Tower').tap()
  assert.equal(await radio.getAttribute('aria-pressed'),'false')
  await radio.tap()
  await playing()
  await button('Settings').tap()
  await button('Reset sliders').tap()
  await page.waitForFunction(() => !engine.channels.get('radio').source && !scene.active.radio.playing)
  await radio.tap()
  await playing()
  await page.reload()
  await radio.waitFor()
  assert(await page.evaluate(() => !engine.context && !scene.active.radio.playing))
  assert.deepEqual(errors,[])
  console.log('PASS  phone touch targets, hidden UI, keyboard, scene changes, reset and silent reload')
}

;(async () => {
  const browser = await chromium.launch({channel:'chrome'})
  try { await run(browser) }
  finally { await browser.close() }
})().catch(error => {console.error(error); process.exitCode = 1})
