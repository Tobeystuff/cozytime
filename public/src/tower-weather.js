'use strict'

class TowerWeather extends WeatherParticles {
  constructor(winter,geometry) {
    super()
    this.winter=winter
    this.geometry=geometry
    this.skySnow={x:0,y:0,width:1672,height:941,count:780,start:0,size:2,opacity:.91}
    this.paneSnow={x:398,y:98,width:878,height:248,count:195,start:330,size:1,opacity:.73}
    this.skyRain=[0,0,1672,941]
    this.paneRain=[398,98,878,248]
    this.wet=null
    this.wash=lightMap(510,[[0,'#e1edffda'],[.47,'#afc9ff80'],[1,'#93b7ff00']])
    this.trees=[[6,204,120,125],[126,165,109,118],[1436,184,111,118],[1547,191,119,150],
      [33,672,115,214],[145,810,70,114],[1450,778,87,135],[1538,670,113,220]]
  }

  strike() {
    // The sound scheduler owns timing. Only the distant fork varies here.
    const west=Math.random()<.5
    let x=this.boltX=Math.round(west ? 171+Math.random()*245 : 1210+Math.random()*185)
    const limit=west ? 111 : 100
    const path=this.bolt=new Path2D()
    path.moveTo(x,0)
    for(let y=7;y<limit;y+=7) {
      x+=Math.round((Math.random()-.5)*24)
      path.lineTo(x,y)
      if(y%28===0) {
        const d=Math.random()>.5?1:-1
        path.lineTo(x+13*d,y+4)
        path.lineTo(x+10*d,y+11)
        path.lineTo(x+25*d,y+19)
        path.moveTo(x,y)
      }
    }
  }

  branches(ctx,base,t,breeze) {
    ctx.save()
    ctx.clip(this.geometry.forest)
    for(const [x,y,w,h] of this.trees) {
      for(let j=0;j<h;j+=8) {
        const v=j/h
        const shake=Math.sin(t*1.8+x*.037-v)+.3*Math.sin(t*3.1+v*5)
        const dx=Math.round(5*breeze*(1-v)*shake)
        if(dx) ctx.drawImage(base,x-dx,y+j,w,8,x,y+j,w,8)
      }
    }
    ctx.restore()
  }

  storm(ctx,t,level,flash) {
    ctx.save()
    if(level>0) {
      ctx.fillStyle='#090f25'
      ctx.globalAlpha=level*.42
      ctx.fillRect(0,0,1672,941)
      const shift=Math.floor((t+this.drift*22)%960)
      ctx.globalAlpha=level*.65
      for(let x=-shift;x<1672;x+=960) ctx.drawImage(this.clouds,x,-44,960,258)
    }
    if(flash>0 && this.bolt) {
      ctx.globalAlpha=flash
      ctx.drawImage(this.wash,this.boltX-430,-335,860,860)
      ctx.lineWidth=7
      ctx.strokeStyle='#c8cfff65'
      ctx.stroke(this.bolt)
      ctx.lineWidth=2
      ctx.strokeStyle='#f8fbff'
      ctx.stroke(this.bolt)
    }
    ctx.restore()
  }

  puddles(ctx,t,rain) {
    ctx.save()
    this.geometry.clipDeck(ctx)
    ctx.globalAlpha=this.wet*.48
    ctx.fillStyle='#13233e'
    ctx.fillRect(0,380,1672,561)
    // Reflections sit on the sloping deck. Impacts briefly split into
    // bright pixels before the ripples disperse.
    ctx.fillStyle='#b8d7ff'
    for(let i=0;i<196;i++) {
      const drop=this.drops[i]
      const x=Math.round(drop.x*1660)
      const edge=x<835 ? 563+.475*x : 574+.458*(1662-x)
      const y=Math.floor(edge-drop.y*(x<247||x>1425 ? 146 : 98))
      const age=(drop.offset+t*drop.speed*1.7)%1
      ctx.globalAlpha=this.wet*(.025+.11*drop.depth)
      ctx.fillRect(x-4,y,6+Math.round(drop.depth*15),2)
      if(age>.3 || !rain) continue
      ctx.globalAlpha=rain*.64*(1-age/.3)
      const dx=Math.round(18*age)
      ctx.fillRect(x-dx,y,3,1)
      ctx.fillRect(x+dx,y,3,1)
      ctx.fillRect(x+1,y-Math.round(3*Math.sin(age*10)),1,2)
    }
    ctx.restore()
  }

  draw(ctx,base,t,levels,flash,dt,reduced) {
    const {wind,thunderstorm}=levels
    const rain=this.winter.snowing ? 0 : levels.rain
    const breeze=wind*(.72+.21*Math.sin(t*.97)+.14*Math.sin(t*2.7))
    this.drift+=dt*(.12+wind*.27)
    this.wet=this.wet===null || reduced || this.winter.snowing ? rain :
      rain+(this.wet-rain)*Math.exp(-dt*(rain>this.wet ? 1.4 : .65))
    ctx.save()
    ctx.clip(this.geometry.exterior,'evenodd')
    if(wind>.01) this.branches(ctx,base,t,breeze)
    if(this.wet>.002) this.puddles(ctx,t,rain)
    if(thunderstorm || flash) this.storm(ctx,t,thunderstorm,flash)
    if(wind>.12 && !this.winter.snowing) this.leafFall(ctx,t,wind,this.skyRain)
    if(rain>.01) this.rainfall(ctx,t,rain,wind,false,this.skyRain,520,.23)
    this.winter.draw(ctx,t,breeze,this.skySnow)
    ctx.restore()

    ctx.save()
    ctx.clip(this.geometry.glass)
    ctx.fillStyle='#0c152d'
    ctx.globalAlpha=thunderstorm*.42+rain*.12
    ctx.fillRect(398,98,878,252)
    if(flash) {
      ctx.fillStyle='#d3e2ff'
      ctx.globalAlpha=flash*.53
      ctx.fillRect(398,98,878,252)
    }
    if(wind>.14 && !this.winter.snowing) this.leafFall(ctx,t,wind,this.paneRain)
    if(rain>.01) this.rainfall(ctx,t,rain,wind,true,this.paneRain,215)
    this.winter.draw(ctx,t,breeze,this.paneSnow)
    ctx.restore()
  }

  illuminate(ctx,flash) {
    ctx.save()
    ctx.globalCompositeOperation='screen'
    ctx.globalAlpha=flash*.43
    ctx.drawImage(this.wash,this.boltX<840 ? 45 : 590,-174)
    ctx.globalAlpha=flash*.21
    ctx.drawImage(this.wash,200,30,1250,800)
    ctx.restore()
  }
}
