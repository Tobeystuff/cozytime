'use strict'

// Coverage uses elapsed, visible seconds. Animation timing and the Web Audio
// clock may slow down or pause independently of the weather.
class WinterWeather {
  constructor(preferences) {
    this.preferences=preferences
    this.state=preferences.loadWeather()
    this.fall=this.intensity
    this.drift=0
    this.lastSave=0
    this.last=null
    this.flakes=Array.from({length:780},(_,i)=>({
      x:Math.random(),y:Math.random(),phase:Math.random()*Math.PI*2,
      layer:i%3,speed:30+17*(i%3)+Math.random()*20
    }))
  }
  get snowing() { return this.state.mode==='snow' }
  get intensity() { return this.snowing && !this.state.muted ? this.state.volume/100 : 0 }
  get changing() {
    return this.snowing ? this.intensity>0 && this.state.coverage<1 : this.state.coverage>0
  }

  change(values) {
    this.advance()
    Object.assign(this.state,values)
    this.preferences.saveWeather(this.state)
  }

  pause() {
    this.advance()
    this.last=null
    this.preferences.saveWeather(this.state)
  }

  advance(now=performance.now()) {
    if(this.last===null) return
    const seconds=Math.max(0,now-this.last)/1000
    this.last=now
    if(!this.changing) return
    const delta=seconds*(this.snowing ? this.intensity : -1)/30
    this.state.coverage=Math.max(0,Math.min(1,this.state.coverage+delta))
    if(!this.changing || now-this.lastSave>=1000) {
      this.lastSave=now
      this.preferences.saveWeather(this.state)
    }
  }

  update(base,dt,reduced,wind) {
    this.advance()
    const delta=this.intensity-this.fall
    this.fall+=reduced || Math.abs(delta)<.002 ? delta : delta*(1-Math.exp(-dt*3.2))
    if(this.fall) this.drift+=dt*wind*1.17
    if(!this.state.coverage) {
      this.pack=null
      return base
    }
    this.pack ??= new Snowpack()
    return this.pack.compose(base,this.state.coverage)
  }

  // Bounded pools with independent depth, drag and lateral sway. Clip to
  // the existing exterior and glass masks before drawing any flakes.
  draw(ctx,time,wind,glass) {
    if(!this.fall) return
    const width=glass?476:1536, height=glass?342:730
    const density=(glass?178:780)*this.fall**1.43
    const count=Math.ceil(density)
    const start=glass?498:0
    for(let i=0;i<count;i++) {
      const flake=this.flakes[start+i]
      const {x,y,speed,phase,layer}=flake
      const wave=Math.sin(time*(.82+speed*.006)+phase)*(8+13*wind)+Math.sin(time*.49+phase)*7
      const left=x*width+wave-this.drift*speed
      const px=Math.floor((left%width+width)%width)+(glass?654:0)
      const py=Math.floor((y*height+time*speed)%height)+(glass?95:-54)
      const size=layer+(glass?1:2)
      const fade=Math.min(1,density-i)
      ctx.globalAlpha=fade*(glass ? .68 : .88)*(.52+layer*.21+.06*Math.sin(phase+time*2))
      ctx.fillStyle=layer===0?'#99b6df':layer===1?'#c5e1fc':'#f3faff'
      ctx.fillRect(px,py,size,size)
      if(layer===2 && phase<2) {
        ctx.fillRect(px+1,py-1,size-2,size+2)
        ctx.fillRect(px-1,py+1,size+2,size-2)
      }
    }
    ctx.globalAlpha=1
  }
}
