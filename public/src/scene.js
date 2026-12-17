'use strict'

// All sprites share one integer coordinate space. CSS scales the finished
// canvas once, so adjoining outlines never acquire seams on resize.
class CabinScene {
  constructor(canvas, {assets, snow}, {preferences, motion, winter, playEffect}) {
    this.context = canvas.getContext('2d')
    this.context.imageSmoothingEnabled = false
    this.hearth = new Hearth()
    this.weather = new CabinWeather(winter, snow)
    this.motion = motion
    this.lights = new CabinLights(canvas, this.weather.glass, () => this.motion.lightChanged())
    this.companion = new CabinCompanion(canvas, preferences, motion, () => playEffect('cat-purr'))
    this.layers = assets.map(([name, x, y]) => {
      const sprite = new Image()
      sprite.src = 'assets/cabin/' + name + '.png'
      return { name, sprite, x, y }
    })
  }

  async load() {
    await Promise.all([this.companion.load(),...this.layers.map(({sprite}) => sprite.decode())])
    this.parts = Object.fromEntries(this.layers.map(layer => [layer.name, layer]))
    this.lights.prepare(this.parts)
    this.weather.forest = new ForestFloor(this.parts)
    this.base = document.createElement('canvas')
    this.base.width = this.context.canvas.width
    this.base.height = this.context.canvas.height
    this.compose()
  }

  leave() {
    this.weather.pack=null
    // A discovery is permanent, even if the user left during the leap.
    this.companion.elapsed=this.companion.duration
  }

  strike() { this.weather.strike() }
  get thumbnail() { return this.base }

  compose() {
    const ctx = this.base.getContext('2d')
    ctx.imageSmoothingEnabled = false
    ctx.fillStyle = '#111628'
    ctx.fillRect(0,0,this.base.width,this.base.height)
    ctx.save()
    ctx.translate(0, 54)
    ctx.save()
    ctx.beginPath()
    ctx.rect(0, 0, 1536, 686)
    ctx.clip()
    const dynamic = new Set(['flames','smoke','drops','distant-trees','linen-left','linen-right'])
    for (const {name, sprite, x, y} of this.layers) {
      if (!dynamic.has(name)) ctx.drawImage(sprite, x, y)
    }
    this.drawHearthMat(ctx)
    this.hearth.masonry(ctx,this.parts.chimney)
    ctx.restore()
    drawSurroundings(ctx)
    ctx.restore()
  }

  // The woven mat stays in the cached background beneath the cat.
  // Elliptical bands are sampled on a 3px grid, with a warmer fire-facing edge.
  drawHearthMat(ctx) {
    const yarn = ['#381220','#6b2419','#923417','#b94d1d','#db741f','#ffab3d']
    const bands = [3,3,2,2,1,2,3,3,3,3,2,1,2,3,4,3,2,2,2,1]
    for (let y=-30; y<=30; y+=3) {
      for (let x=-81; x<=81; x+=3) {
        const u=x/81, v=y/31
        const radius=Math.hypot(u,v)
        if (radius > 1.02) continue
        const row = Math.min(19,Math.floor(radius*20))
        const stitch = Math.sin(Math.atan2(v,u)*Math.round(radius*32)+row*2)
        const light = u*0.65-v*1.06 + stitch*0.48
        const index=Math.max(0, Math.min(5,Math.round(bands[row]+light)))
        ctx.fillStyle = yarn[index]
        ctx.fillRect(515+x,547+y,3,3)
      }
    }
  }

  draw(time, levels, flash, dt = 0) {
    const ctx = this.context
    const coverage=this.weather.winter.state.coverage
    if(coverage>0) this.weather.pack ??= new Snowpack()
    else this.weather.pack=null
    const base=this.weather.pack?.compose(this.base,coverage) ?? this.base
    ctx.drawImage(base, 0, 0)
    ctx.save()
    ctx.translate(0,54)
    this.lights.update(dt,this.motion.reduced)
    this.lights.darken(ctx)
    const breeze = this.weather.draw(ctx, base, this.parts, time, levels, flash, this.lights)
    this.companion.draw(ctx,dt,time)
    this.hearth.draw(ctx, time, levels.fireplace, breeze)
    this.lights.illuminate(ctx,time,levels.fireplace)
    if (flash>0) this.weather.illuminate(ctx,flash)
    ctx.restore()
  }
}
