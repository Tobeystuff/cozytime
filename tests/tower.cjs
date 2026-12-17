// Run against the local HTTP build. File URLs block reading pixels in Chrome.
const assert = require('node:assert/strict')
const {chromium} = require('playwright')
const url = process.argv[2] || 'http://localhost:8000/'

async function run(browser) {
  const page = await browser.newPage({viewport: {width: 1672, height: 1190}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript(() => localStorage.setItem('ambient-pixel-world.scene', 'firewatch-tower'))
  await page.goto(url)
  await page.waitForSelector('[data-scene="firewatch-tower"] canvas[data-ready]', {timeout: 8000})

  const result = await page.evaluate(() => {
    scene.pause()
    const tower = scene.active
    const width = tower.canvas.width
    const draw = ({fireplace=0, wind=0, thunderstorm=0, rain=0, snow=0,
      coverage=0, flash=0, time=9, mode=snow ? 'snow' : 'rain'} = {}) => {
      Object.assign(winter.state, {mode, coverage, volume:snow*100, muted:false})
      winter.fall = winter.intensity
      tower.weather.wet = null
      tower.draw(time, {fireplace, wind, thunderstorm, rain}, flash)
      return tower.ctx.getImageData(0,0,width,tower.canvas.height).data
    }
    const sample = (rect, value) => {
      const [x,y,w,h] = rect
      let total = 0
      for (let j=y; j<y+h; j++) {
        for (let i=x; i<x+w; i++) total += value(4*(j*width+i))
      }
      return total
    }
    const changes = (a,b,rect) => sample(rect, i =>
      Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]) > 3)
    const grate = [886,315,54,30], floor = [828,420,142,40]
    const pane = [660,146,52,80], deck = [75,474,140,51], trees = [40,221,160,91]
    const indoor = [[696,330,385,230],[480,350,193,118],[995,355,150,81],
      [1200,380,155,100],[588,560,270,82],[900,560,135,40],[736,623,94,105],[566,269,87,56]]
    const cold = draw()
    const dry = image => indoor.every(rect => !changes(cold,image,rect))
    const surfaces = [[471,355,72,21],[556,178,22,57],[1240,353,114,37]]
    const bulbs = [[500,284,22,6],[586,197,17,14],[1284,303,14,15]]
    const switches = tower.lights.fixtures.map((light,index) => {
      light.target = 0
      tower.lights.update(0,true)
      const off = draw()
      light.target = 1
      tower.lights.update(0,true)
      const restored = draw()
      return sample(bulbs[index],i => cold[i]-off[i]) > 5000 &&
        sample(surfaces[index],i => cold[i]-off[i]) > 15000 &&
        changes(cold,off,trees)===0 && changes(cold,restored,bulbs[index])===0
    })
    const heat = [], reflection = []
    for (const fireplace of [0,.25,.5,.75,1]) {
      const lit = draw({fireplace})
      heat.push(sample(grate, i => lit[i]))
      reflection.push(sample(floor, i => lit[i]-cold[i]))
    }
    const lit = draw({fireplace:1})
    const rain = draw({rain:1})
    const gust = draw({wind:1})
    const storm = draw({thunderstorm:1})
    tower.strike()
    const bolt = draw({thunderstorm:1, flash:1})
    const flakes = draw({snow:1, rain:1})
    const dusting = draw({mode:'snow', coverage:.38})
    const settled = draw({mode:'snow', coverage:1})
    const thawing = draw({coverage:.38})
    const thawed = draw()
    return {
      opaque: !cold.some((v,i) => i%4===3 && v!==255),
      coldPeak: !sample(grate, i => cold[i]>92),
      switches, heat, reflection, flicker: changes(lit, draw({fireplace:1,time:9.25}), grate),
      wet: changes(cold,rain,deck), glass: changes(cold,rain,pane),
      gust: changes(cold,gust,trees),
      sky: sample([100,40,130,45], i => storm[i+2]-cold[i+2]),
      flash: sample(floor,i => bolt[i+2]-storm[i+2]),
      dry:[rain,gust,storm,flakes,settled,thawing].every(dry),
      falling:changes(cold,flakes,[0,0,500,140]),
      accumulation:[deck,trees,[1410,74,130,55],[655,211,65,41],[79,323,139,65]]
        .map(rect => changes(cold,settled,rect)),
      advancing:changes(dusting,settled,deck),
      retreating:changes(dusting,thawing,deck),
      cleared:!tower.pack && !changes(cold,thawed,deck)
    }
  })
  console.log(result)
  assert(result.switches.every(Boolean))
  assert(result.opaque && result.coldPeak && result.dry && result.cleared)
  for (const values of [result.heat,result.reflection]) {
    assert(values.every((n,i) => !i || n>values[i-1]))
  }
  assert(result.flicker>40 && result.wet>1000 && result.glass>500 && result.gust>100)
  assert(result.sky<0 && result.flash>0 && result.falling>0)
  assert(result.accumulation.every(n => n>50))
  assert(result.advancing>500 && result.retreating===0)
  for (const [width,height] of [[1672,1190],[1920,1080],[1024,768],[844,390],[390,844],[320,568]]) {
    await page.setViewportSize({width,height})
    const view = await page.locator('.stage canvas').boundingBox()
    const controls = await page.locator('.channels').boundingBox()
    assert(view.x>=-1 && view.y>=-1 && view.x+view.width<=width+1)
    assert(view.y+view.height<=controls.y+1)
    assert(Math.abs(view.width*941/1672-view.height)<1)
  }
  assert.deepEqual(errors, [])
  console.log('PASS  stove, rain, wind, lightning, reversible snow, dry interior and six viewport sizes')
}

;(async () => {
  const browser = await chromium.launch({channel:'chrome'})
  try { await run(browser) }
  finally { await browser.close() }
})().catch(error => {console.error(error); process.exitCode = 1})
