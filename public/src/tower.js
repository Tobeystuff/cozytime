'use strict'

// The furniture and cold stove are composed once. Weather, settled snow and
// illumination share the artwork's native coordinates and the host clock.
class TowerScene {
  constructor(canvas, {assets, panes}, {winter, motion, radioChanged}) {
    this.canvas = canvas
    this.assets = assets
    this.panes = panes
    this.motion = motion
    this.geometry = new TowerGeometry(panes)
    this.lights = new TowerLights(canvas, this.geometry.glass, () => motion.lightChanged())
    this.radio = new TowerRadio(canvas, radioChanged)
    this.weather = new TowerWeather(winter, this.geometry)
    this.ctx = canvas.getContext('2d')
    this.ctx.imageSmoothingEnabled = false
  }

  async load() {
    const layers = await Promise.all(this.assets.map(async ([name, x, y]) => {
      const sprite = new Image()
      sprite.src = 'assets/tower/' + name + '.png'
      await sprite.decode()
      return {name, x, y, sprite}
    }))
    this.base = document.createElement('canvas')
    this.base.width = this.canvas.width
    this.base.height = this.canvas.height
    const ctx = this.base.getContext('2d')
    ctx.imageSmoothingEnabled = false
    this.canvas.style.maskImage = towerLandscapeMask()
    this.paintBase(ctx, layers)
    this.stove = new TowerStove(layers.find(l => l.name === 'stove-light'), layers.find(l => l.name === 'fire'))
    this.ctx.drawImage(this.base,0,0)
    this.lights.draw(this.ctx)
    this.stove.draw(this.ctx,0,this.motion.levels.fireplace)
  }

  leave() {
    this.radio.leave()
    this.pack = null
    this.weather.wet = null
  }
  strike() { this.weather.strike() }

  draw(t,levels,flash,dt=0) {
    const coverage = this.weather.winter.state.coverage
    if (coverage>0) this.pack ??= new TowerSnow(this.geometry)
    else this.pack = null
    const base = this.pack?.compose(this.base,coverage) ?? this.base
    this.ctx.drawImage(base,0,0)
    this.lights.update(dt,this.motion.reduced)
    this.lights.draw(this.ctx)
    this.radio.draw(this.ctx)
    this.weather.draw(this.ctx,base,t,levels,flash,dt,this.motion.reduced)
    this.stove.draw(this.ctx,t,levels.fireplace)
    if (flash) this.weather.illuminate(this.ctx,flash)
  }

  paintBase(ctx, layers) {
    // The apertures in the artwork provide exact occlusion, including small
    // objects such as the lamp arm and books in front of the glass.
    this.paintValley(ctx)
    this.lights.capturePane(ctx)
    this.paintColdGrate(ctx)
    for (const {name, x, y, sprite} of layers) {
      if (name !== 'fire' && name !== 'stove-light') ctx.drawImage(sprite, x, y)
    }
    paintTowerCutaway(ctx)
    this.paintFlue(ctx)
    this.paintDesk(ctx)
    paintTowerRadio(ctx)
  }

  paintFlue(ctx) {
    // Narrow rolled lip with the dark bore visible from above.
    const ring = (y, rx, ry, ink) => {
      ctx.fillStyle = ink
      ctx.beginPath()
      ctx.ellipse(913.5,y,rx,ry,0,0,Math.PI*2)
      ctx.fill()
    }
    ring(19,16,6,'#110e16')
    ring(17,16,6,'#352932')
    ring(15.5,16,6,'#0e0a12')
    ring(15.5,14.5,4.7,'#62505a')
    ring(15.5,12.5,3.8,'#100d15')
    ring(16.5,11,2.7,'#080710')
  }

  paintValley(ctx) {
    let seed = 375
    const random = n => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return Math.floor(seed / 4294967296 * n)
    }
    // Both banks of glass look down into the valley. Project the receding
    // ridges along the two walls so they continue past each window frame.
    for (const [left, right, slope, sill] of [[398,722,-.376,349],[1048,1274,.382,255]]) {
      const base = x => sill + (x-left)*slope
      for (let x=left; x<right; x+=2) {
        const y = Math.round(base(x))
        const mist = ctx.createLinearGradient(0,y-140,0,y)
        mist.addColorStop(0,'#2c395a')
        mist.addColorStop(.5,'#615773')
        mist.addColorStop(1,'#2c3b5a')
        ctx.fillStyle = mist
        ctx.fillRect(x,y-152,2,171)
      }
      const ridges = [
        [102,18,37,'#384565','#404c6a'],
        [78,12,24,'#2a3959','#2f405e'],
        [50,10,31,'#1f2e48','#25334f'],
        [22,6,26,'#101f32','#18273b']
      ]
      for (const [depth, amp, period, shade, light] of ridges) {
        for (let x=left; x<right; x+=2) {
          const rise = amp*(Math.sin(x/period) + .33*Math.cos(x/11))
          const y = 2*Math.round((base(x)-depth+rise)/2) + random(3)
          ctx.fillStyle = shade
          ctx.fillRect(x,y,2,Math.ceil(base(x)-y)+17)
          ctx.fillStyle = light
          ctx.fillRect(x,y,2,2+random(4))
          for (let i=0; i<depth/6; i++) {
            const offset = random(depth)
            ctx.fillStyle = random(2) ? '#91a5db0c' : '#030f250d'
            ctx.fillRect(x,y+offset,2+random(4),1+random(3))
          }
          if (depth>50 || random(3)) continue
          // Stagger the evergreen tips so the near ridge has a broken edge.
          const h = depth===22 ? 9+random(26) : 3+random(10)
          ctx.fillStyle = random(3) ? shade : light
          for (let d=0; d<h; d+=2) {
            const w = Math.floor(d*(d%6===4 ? .28 : .16))
            ctx.fillRect(x-w,y-h+d,2*w+2,3)
          }
        }
      }
    }

    paintRearRails(ctx)
    // Reflected skylight. Warm reflections follow the light switches.
    ctx.save()
    ctx.fillStyle = '#b6d2fb09'
    for (const [x0,y0,x1,y1] of this.panes) {
      if (x1-x0 < 48) continue
      const x=x1-9, y=Math.min(y0,y1)+26
      for (let i=0; i<32; i+=2) {
        ctx.fillRect(x-i,y+i,7,2)
        ctx.fillRect(x-i+12,y+i,2,2)
      }
    }
    ctx.restore()
  }

  paintColdGrate(ctx) {
    ctx.fillStyle = '#18131b'
    ctx.fillRect(875,299,76,58)
    for (let i=0; i<4; i++) {
      const x=881+i*15, y=335+(i%2)*3
      ctx.fillStyle = '#382729'
      ctx.fillRect(x,y,17,8)
      ctx.fillStyle = '#5c4439'
      ctx.fillRect(x+2,y,11,2)
      ctx.fillStyle = '#110e16'
      ctx.fillRect(x+5,y-3,4,16)
    }
  }

  paintDesk(ctx) {
    // Pocket field journal and pencil beside the survey map. Draw the paper
    // block and cloth cover in the same isometric axes as the desk.
    const polygon = (ink, points) => {
      ctx.fillStyle = ink
      ctx.beginPath()
      for (let i=0; i<points.length; i+=2) ctx.lineTo(points[i],points[i+1])
      ctx.closePath()
      ctx.fill()
    }
    polygon('#34141891',[459,388,482,379,507,388,482,399])
    polygon('#21131a',[457,382,480,373,504,381,504,388,481,397,457,388])
    polygon('#aa6736',[459,383,481,391,481,395,459,387])
    polygon('#edb96a',[481,391,502,383,502,387,481,395])
    polygon('#142324',[457,382,480,373,504,381,481,392])
    polygon('#4b5346',[460,382,480,374,501,381,481,390])
    polygon('#38423b',[462,382,480,375,500,381,481,390])
    polygon('#e4b575',[482,392,501,384,501,385,482,393])
    polygon('#6a381c',[482,393,501,385,501,386,482,394])
    polygon('#192e33',[465,379,468,378,490,386,490,392,487,393,487,388])
    polygon('#deae5e',[477,381,483,379,488,381,482,384])
    polygon('#5b2a1e',[486,398,512,387,515,389,489,400])
    polygon('#ffc668',[486,397,511,386,513,387,489,399])
    ctx.fillStyle='#37202a'
    ctx.fillRect(485,397,3,2)
  }
}
