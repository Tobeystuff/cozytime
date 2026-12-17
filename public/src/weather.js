'use strict'

// One particle model, with coordinates supplied by each environment.
class WeatherParticles {
  constructor() {
    this.drops=Array.from({length:520},()=>({
      x:Math.random(),y:Math.random(),speed:.56+Math.random()*.7,
      depth:Math.random(),offset:Math.random()*25
    }))
    this.leaves=Array.from({length:15},()=>({
      x:Math.random(),y:Math.random(),speed:22+Math.random()*48,angle:Math.random()*7
    }))
    this.clouds=this.makeClouds()
    this.drift=0
    this.lastTime=0
    this.flash=lightMap(520,[[0,'#d7e2ffcf'],[.4,'#99bcff6e'],[1,'#99bcff00']])
    this.bolt=null
  }

  makeClouds() {
    const cloud=document.createElement('canvas')
    cloud.width=320
    cloud.height=96
    const pen=cloud.getContext('2d')
    for(let i=0;i<92;i++) {
      const x=Math.random()*320, y=16+Math.random()*53
      const size=6+Math.random()*27
      pen.fillStyle=i%3?'#1317316b':'#34396170'
      for(let j=-size;j<size;j++){
        const d=Math.floor(Math.sqrt(size*size-j*j)*.4+Math.random()*2)
        pen.fillRect((320+Math.floor(x+j))%320,Math.floor(y)-d,1,d*2)
      }
    }
    return cloud
  }

  rainfall(ctx,t,level,wind,glass,area,limit,opacity = glass ? .42 : .12) {
    const count=Math.floor(limit*level**1.41)
    const [left,top,w,h]=area
    ctx.fillStyle=glass?'#9cc8ff':'#83a8e4'
    for(let i=0;i<count;i++) {
      const d=this.drops[i]
      const speed=(glass?208:337)*d.speed
      const fall=t*speed
      const y=top+Math.floor((d.y*h+fall)%h)
      const slant=.12+wind*.27
      const x=left+Math.floor(((d.x*w-speed*this.drift)%w+w)%w)
      const length=Math.floor((2+level*6)*(.5+d.depth))
      ctx.globalAlpha=opacity*(.6+d.depth)*(.56+level*.64)
      for(let a=0;a<length;a++) ctx.fillRect(x-Math.round(a*2*slant),y+a*2,glass?2:1,2)
    }
    if (!glass) return
    // Beads stick to the panes, then accelerate and leave a thin trail.
    for(let i=0;i<level*74;i++) {
      const d=this.drops[210+i]
      const age=(t*d.speed*.32+d.offset)%1
      const x=Math.round(left+w*d.x)
      const y=Math.round(top+h*d.y+age**4*(30+level*83))
      const trail=Math.round(1+age**3*level*55)
      ctx.globalAlpha=.56*Math.sin(age*Math.PI)
      ctx.fillRect(x,y,2,4)
      ctx.globalAlpha*=.53
      ctx.fillRect(x,y-trail,1,trail)
      ctx.fillRect(x-1,y+1,4,2)
    }
  }

  leafFall(ctx,t,wind,area) {
    const [left,top,w,h]=area
    for(let i=0;i<this.leaves.length*wind;i++) {
      const leaf=this.leaves[i]
      const x=left+Math.floor(((leaf.x*w-t*leaf.speed*1.9)%w+w)%w)
      const y=top+Math.floor((leaf.y*h+t*leaf.speed*.45)%h+Math.sin(t*3+i)*8)
      const flip=Math.sin(t*5+leaf.angle)
      ctx.globalAlpha=.5+Math.abs(flip)*.42
      ctx.fillStyle=flip>0?'#71935d':'#3e795f'
      ctx.fillRect(x,y,6,2)
      ctx.fillRect(x+4,y-2,4,2)
    }
  }
}

class CabinWeather extends WeatherParticles {
  constructor(winter, snow) {
    super()
    this.winter=winter
    this.snow=snow
    // Limit weather to the exterior and glass. The mullions, sill, mantel
    // and chimney all occlude the rain, forest and lightning.
    this.outside = new Path2D('M0 -54 H1536 V665 L1310 588 V535 L1270 519 V274 L771 14 L746 24 V33 L613 94 L547 68 L478 93 V158 L257 258 V519 L232 528 V563 L0 652 Z')
    this.glass = new Path2D([
      'M665 165 L687 155 V190 L665 199 Z M695 153 L717 143 V177 L695 187 Z',
      'M665 205 L687 197 V232 L675 235 L666 223 Z M695 196 L717 186 V222 L695 231 Z',
      'M808 115 L907 163 V198 L808 153 Z M919 169 L1021 219 V251 L919 204 Z',
      'M1034 225 L1121 266 V297 L1034 257 Z M808 163 L907 209 V330 L808 286 Z',
      'M919 214 L1021 263 V381 L919 335 Z M1034 269 L1121 309 V419 L1034 384 Z'
    ].join(' '))
  }

  strike() {
    const path=new Path2D()
    const x=Math.random()<.5 ? 290+Math.random()*130 : 1305+Math.random()*100
    let px=x, py=-45
    path.moveTo(px,py)
    for(let i=0;i<12;i++) {
      px+=Math.floor(Math.random()*27)-15
      py+=6+Math.floor(Math.random()*12)
      path.lineTo(px,py)
      if(i%6===4) {
        const dx=Math.random()>.5?1:-1
        path.lineTo(px+dx*24,py+13)
        path.lineTo(px+dx*17,py+23)
        path.lineTo(px+dx*40,py+51)
        path.moveTo(px,py)
      }
    }
    this.bolt=path
  }

  draw(ctx, base, layers, t, state, flash, lights) {
    const {thunderstorm:storm,wind}=state
    const rain=this.winter.snowing ? 0 : state.rain
    const breeze=wind*(.69+.22*Math.sin(t*.92)+.14*Math.sin(t*2.3))
    this.drift+=Math.max(0,Math.min(.1,t-this.lastTime))*(.12+wind*.27)
    this.lastTime=t
    ctx.save()
    ctx.clip(this.outside)
    if(wind>.01) this.canopy(ctx,base,t,breeze)
    if(storm>.01) {
      ctx.globalAlpha=storm*.32
      ctx.fillStyle='#080916'
      ctx.fillRect(0,-54,1536,722)
      ctx.globalAlpha=storm*.48
      const drift=Math.floor((t+this.drift*17)%960)
      for(let x=-drift;x<1536;x+=960) ctx.drawImage(this.clouds,x,-104,960,302)
    }
    if(flash>0) {
      ctx.globalAlpha=flash*.68
      ctx.drawImage(this.flash,663,-336,920,920)
      ctx.drawImage(this.flash,-298,-273,806,806)
      if (this.bolt) {
        ctx.globalAlpha=flash*.73
        ctx.lineWidth=7
        ctx.strokeStyle='#c1ceff66'
        ctx.stroke(this.bolt)
        ctx.lineWidth=2
        ctx.strokeStyle='#f6f7ff'
        ctx.stroke(this.bolt)
      }
    }
    if (rain>.01) this.rainfall(ctx,t,rain,wind,false,[0,-45,1536,683],520)
    if (wind>.1 && !this.winter.snowing) this.leafFall(ctx,t,wind,[0,0,1540,540])
    this.winter.draw(ctx,t,breeze,this.snow.exterior)
    ctx.restore()

    ctx.save()
    ctx.clip(this.glass)
    this.forest.draw(ctx,t,breeze,storm,flash,this.pack)
    if (flash>0) {
      ctx.globalAlpha=flash
      ctx.drawImage(this.flash,447,-213)
    }
    ctx.globalAlpha=1
    if(wind>.12 && !this.winter.snowing) this.leafFall(ctx,t,wind,[645,108,514,294])
    if(rain>.01) this.rainfall(ctx,t,rain,wind,true,[648,100,493,348],314)
    this.winter.draw(ctx,t,breeze,this.snow.windows)
    ctx.restore()

    // Hinged motion keeps the curtain rods still and lets the hems billow.
    for(const key of ['linen-left','linen-right']) {
      const {sprite,x,y}=layers[key]
      const sign=key==='linen-left'?1:-1
      for(let row=0; row<sprite.height; row+=6) {
        const h=Math.min(6,sprite.height-row)
        const v=row/sprite.height
        const wave=.58+.48*Math.sin(t*2.4-3*v+sign)+.22*Math.sin(t*3.1-v*4)
        const dx=Math.round(sign*v*v*12*breeze*wave)
        ctx.drawImage(sprite,0,row,sprite.width,h,x+dx,y+row,sprite.width,h)
        if(key==='linen-right' && lights.lantern.level<1) {
          ctx.globalAlpha=1-lights.lantern.level
          ctx.drawImage(lights.curtain,0,row,sprite.width,h,x+dx,y+row,sprite.width,h)
          ctx.globalAlpha=1
        }
      }
    }
    return breeze
  }

  illuminate(ctx,flash) {
    ctx.save()
    ctx.globalCompositeOperation='screen'
    ctx.globalAlpha=flash*.57
    ctx.drawImage(this.flash,426,-184)
    ctx.restore()
  }

  canopy(ctx,base,t,wind) {
    // Sample only the exposed pine crowns, anchored below their branches.
    for (const [x,top,w,h] of [[22,20,231,408],[948,-29,139,201],[1113,12,212,345],[1390,132,142,311]]) {
      for (let y=top; y<top+h; y+=8) {
        const v=(y-top)/h
        const dx=Math.round(wind*(1-v)*(8*Math.sin(t*1.56+x*.015+v)+3*Math.sin(t*2.3-v*6)))
        if(dx) ctx.drawImage(base,x-dx,y+54,w,8,x,y,w,8)
      }
    }
  }
}
