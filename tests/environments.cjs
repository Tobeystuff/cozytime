// Run with Node, Playwright and Chrome. Pass an optional HTTP URL to test a hosted build.
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')
const path = require('node:path')
const {chromium} = require('playwright')
const url = process.argv[2] || pathToFileURL(path.resolve(__dirname, '../public/index.html')).href

async function run(browser) {
  const page = await browser.newPage({viewport: {width: 1366, height: 768}, hasTouch: true})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(10000)
  const wait = condition => page.waitForFunction(condition)
  const button = name => page.getByRole('button', {name, exact: true})
  const ready = id => page.waitForSelector('[data-scene="' + id + '"] canvas[data-ready]')
  const choose = async (label, id) => {
    await button('Settings').tap()
    assert.equal(await page.locator('.scene-options [aria-pressed=true]').count(), 1)
    await button(label).tap()
    await ready(id)
    assert(await page.locator('#panel').isHidden())
    assert.equal(await page.locator('.stage canvas').count(), 1)
  }
  const tower = () => choose('Firewatch Tower', 'firewatch-tower')
  const cabin = () => choose('Forest Cabin', 'forest-cabin')

  await page.goto(url)
  await ready('forest-cabin')
  assert(await page.evaluate(() => !started && !engine.context && scene.views.size === 1))
  const atZero = () => page.evaluate(() => winter.state.volume===0 &&
    ids.every(id => mix[id].volume===0) && [...document.querySelectorAll('.channels input')].every(el => el.value==='0'))
  assert(await atZero())
  await button('Hide UI').tap()
  await button('Candle').click()
  assert(await page.locator('.channels').isHidden())
  await button('Show UI').tap()
  await button('Open chest').click()
  for (const name of ['Fireplace','Rain','Thunderstorm','Wind']) await button('Play '+name).click()
  await button('Settings').click()
  assert.equal(await button('Forest Cabin').getAttribute('aria-pressed'), 'true')
  await page.click('.master .mute')
  await page.locator('.master input').press('Home')
  await page.locator('.master input').press('PageUp')
  await page.keyboard.press('Escape')
  await page.locator('[data-channel="wind"] input').press('PageDown')
  await wait(() => engine.channels.size === 4 && engine.context.state === 'running' &&
    [...engine.channels.values()].every(channel => channel.source))
  await page.evaluate(() => {
    window.before = {
      context: engine.context, time: engine.context.currentTime, motion: scene.motion,
      cabin: scene.active, mix: JSON.stringify(mix), sources: [...engine.channels.values()].map(c => c.source)
    }
  })
  await tower()
  assert.equal(await page.locator('.fixture').count(), 4)
  await button('Hide UI').tap()
  assert(await button('Settings').isHidden())
  assert(await page.locator('.channels').isHidden())
  for (const name of ['Desk lamp','Hanging lantern','Kitchen light']) {
    await button(name).tap()
    assert.equal(await button(name).getAttribute('aria-pressed'),'false')
    assert(await page.locator('.channels').isHidden())
  }
  await page.keyboard.press('Escape')
  assert(await page.locator('.channels').isVisible())
  await page.evaluate(() => {
    window.cabinDraws = 0
    const paint = before.cabin.draw.bind(before.cabin)
    before.cabin.draw = (...args) => { window.cabinDraws++; paint(...args) }
  })
  await page.waitForTimeout(380)
  assert(await page.evaluate(() => cabinDraws === 0 && engine.context === before.context &&
    engine.context.currentTime > before.time && before.mix === JSON.stringify(mix) &&
    [...engine.channels.values()].every((c,i) => c.source === before.sources[i])))
  await cabin()
  await button('Pet sleeping cat').waitFor()
  assert(await page.evaluate(() => scene.active === before.cabin && scene.active.lights.candle.target === 0))
  await page.evaluate(async () => {
    for (let i=0; i<24; i++) await scene.select(sceneRegistry[(i+1)%2])
    await Promise.all([scene.select(sceneRegistry[1]), scene.select(sceneRegistry[0])])
  })
  assert(await page.evaluate(() => scene.views.size === 2 && scene.active === before.cabin &&
    scene.motion === before.motion && engine.context === before.context && before.mix === JSON.stringify(mix) &&
    [...engine.channels.values()].every((c,i) => c.source === before.sources[i])))
  assert.equal(await page.locator('.fixture').count(), 3)
  console.log('PASS  four continuous audio sources, one clock, rapid selection, cabin fixtures and cat')

  const combinations = await page.evaluate(async () => {
    scene.pause()
    const saved = {...winter.state}
    const levels = {...scene.motion.levels}
    const fall = winter.fall
    let checks = 0
    // Cross both thresholds for each channel in clear, wet, falling,
    // snow-covered and thawing conditions. Keep the audio graph live.
    for (const [mode,volume,coverage] of [
      ['rain',0,0],['rain',100,0],['snow',100,.4],['snow',0,1],['rain',100,.55]
    ]) {
      Object.assign(winter.state,{mode,volume,coverage,muted:false})
      winter.fall = winter.intensity
      for (let bits=0; bits<8; bits++) {
        const current = scene.motion.levels
        Object.assign(current, {fireplace:bits&1, thunderstorm:(bits>>1)&1,
          wind:(bits>>2)&1, rain:mode==='rain' ? volume/100 : 0})
        for (const index of [1,0]) {
          const entry = sceneRegistry[index]
          await scene.select(entry)
          if (current.thunderstorm) {
            scene.active.strike()
            scene.draw(8,current,.85)
          }
          if (scene.id!==entry.id || winter.state.mode!==mode || winter.state.coverage!==coverage ||
              scene.stage.childElementCount!==1 ||
              ![...engine.channels.values()].every((c,i) => c.source===before.sources[i])) {
            throw Error('Switch failed for '+JSON.stringify({mode,volume,coverage,bits,index}))
          }
          checks++
        }
      }
    }
    Object.assign(winter.state,saved)
    winter.fall = fall
    Object.assign(scene.motion.levels,levels)
    scene.resume()
    return checks
  })
  assert.equal(combinations,80)
  console.log('PASS  both scenes across 40 combinations of weather, stove, wind and thunder')

  await button('Switch to snow').click()
  await button('Start Snow').click()
  await wait(() => winter.state.coverage > .01)
  const coverage = await page.evaluate(() => winter.state.coverage)
  await tower()
  await page.waitForTimeout(320)
  assert(await page.evaluate(old => winter.snowing && winter.state.coverage > old, coverage))
  await button('Settings').click()
  await page.click('.master .mute')
  await button('Forest Cabin').click()
  await ready('forest-cabin')
  assert(await page.evaluate(() => mix.master.muted && winter.snowing && scene.active.weather.pack))
  await tower()
  assert(await page.evaluate(() => scene.active.lights.fixtures.every(light => light.target===0)))
  const saved = await page.evaluate(() => JSON.stringify(mix))
  await page.reload()
  await ready('firewatch-tower')
  assert(await page.evaluate(data => !started && !engine.context && winter.snowing &&
    winter.state.coverage > 0 && JSON.stringify(mix) === data, saved))
  await page.emulateMedia({reducedMotion: 'reduce'})
  await page.setViewportSize({width:390,height:844})
  await cabin()
  await button('Pet sleeping cat').waitFor()
  await page.setViewportSize({width:844,height:390})
  await tower()
  assert(await page.evaluate(() => document.querySelector('.scene-view').getAnimations().length === 0))
  const rect = await page.locator('.stage canvas').boundingBox()
  assert(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= 844 && rect.y + rect.height <= 390)
  console.log('PASS  snow progression, mute and silent restore, reduced motion and mobile touch')

  await page.setViewportSize({width:320,height:568})
  await button('Desk lamp').tap()
  await button('Hanging lantern').tap()
  await button('Kitchen light').press('Enter')
  assert(await page.evaluate(() => scene.active.lights.fixtures.every(light => light.level===0)))
  await button('Hide UI').tap()
  for (const name of ['Desk lamp','Hanging lantern','Kitchen light']) await button(name).tap()
  assert(await page.evaluate(() => scene.active.lights.fixtures.every(light => light.level===1)))
  assert(await page.locator('.channels').isHidden())
  await page.touchscreen.tap(28,405)
  assert(await page.locator('.channels').isVisible())
  await button('Settings').tap()
  await button('Reset sliders').tap()
  assert(await atZero())
  await button('Switch to rain').tap()
  await page.reload()
  await ready('firewatch-tower')
  assert(await atZero())
  console.log('PASS  zero defaults and reset, independent fixtures, hidden controls and touch restore')

  await page.evaluate(() => localStorage.setItem('ambient-pixel-world.scene', 'obsolete'))
  await page.reload()
  await ready('forest-cabin')
  await button('Pet sleeping cat').waitFor()
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', {
    get() { throw new Error('Storage disabled') }
  }))
  await page.reload()
  await ready('forest-cabin')
  await tower()
  await cabin()
  assert.deepEqual(errors, [])
  console.log('PASS  invalid scene fallback and switching with browser storage disabled')
}

;(async () => {
  const browser = await chromium.launch({channel: 'chrome'})
  try { await run(browser) }
  finally { await browser.close() }
})().catch(error => { console.error(error); process.exitCode = 1 })
