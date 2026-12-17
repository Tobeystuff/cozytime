'use strict'

// Buttons follow the canvas when the scene scales or the controls are hidden.
class FixtureLights {
  constructor(canvas, invalidate, offsetY=0) {
    this.canvas = canvas
    this.invalidate = invalidate
    this.offsetY = offsetY
    this.fixtures = []
  }

  makeSwitch(name, x, y, w, h) {
    const {canvas} = this
    const light={target:1,level:1}
    const button=document.createElement('button')
    button.className='fixture'
    button.type='button'
    button.setAttribute('aria-label',name)
    button.setAttribute('aria-pressed','true')
    button.style.left=x/canvas.width*100+'%'
    button.style.top=(y+this.offsetY)/canvas.height*100+'%'
    button.style.width=w/canvas.width*100+'%'
    button.style.height=h/canvas.height*100+'%'
    button.addEventListener('click',()=>{
      light.target=1-light.target
      button.setAttribute('aria-pressed',String(Boolean(light.target)))
      this.invalidate()
    })
    canvas.parentElement.append(button)
    this.fixtures.push(light)
    return light
  }

  update(dt,reduced) {
    for (const light of this.fixtures) {
      const delta=light.target-light.level
      light.level+=reduced || Math.abs(delta)<.002 ? delta : delta*(1-Math.exp(-dt*17))
    }
  }
}

class CabinLights extends FixtureLights {
  constructor(canvas, glass, invalidate) {
    super(canvas, invalidate, 54)
    this.interior=new Path2D()
    this.interior.rect(0,-54,1536,866)
    this.interior.addPath(glass)
    this.halo = lightMap(116, [[0,'#ffdc90c0'],[.2,'#ffae3955'],[1,'#fc5c0000']])
    this.ambient = lightMap(650, [[0,'#09162bc4'],[.56,'#09152db0'],[.88,'#0b133147'],[1,'#10142c00']])
    this.candle = this.makeSwitch('Candle',657,231,46,74)
    this.lantern = this.makeSwitch('Lantern',1173,419,78,122)
  }

  // Remove baked warmth along the grain of each surface. The original
  // sprite silhouettes keep the tint off the glass and neighbouring objects.
  prepare(parts) {
    const tint=(pen,name,axis,stops)=>{
      const {sprite,x,y}=parts[name]
      pen.save()
      const filter=pen.createLinearGradient(...axis)
      for (const [stop,color] of stops) filter.addColorStop(stop,color)
      pen.drawImage(sprite,x,y)
      pen.globalCompositeOperation='source-in'
      pen.fillStyle=filter
      pen.fillRect(x,y,sprite.width,sprite.height)
      pen.restore()
    }
    const surfaces=(x,y,w,h,materials)=>{
      const map=document.createElement('canvas')
      map.width=w
      map.height=h
      const layer=document.createElement('canvas')
      layer.width=w
      layer.height=h
      const pen=layer.getContext('2d')
      pen.translate(-x,-y)
      for (const [name,axis,stops] of materials) {
        pen.clearRect(x,y,w,h)
        tint(pen,name,axis,stops)
        map.getContext('2d').drawImage(layer,0,0)
      }
      // Fade to the surrounding light at the top and bottom of the map.
      const ctx=map.getContext('2d')
      const fade=ctx.createLinearGradient(0,0,0,h)
      for(const [stop,color] of [[0,'transparent'],[.26,'black'],[.81,'black'],[1,'transparent']])
        fade.addColorStop(stop,color)
      ctx.globalCompositeOperation='destination-in'
      ctx.fillStyle=fade
      ctx.fillRect(0,0,w,h)
      return {map,x,y}
    }
    // Continue the window jamb behind the flame using its own grain.
    // Reflect at a shared row so the join matches pixel for pixel.
    const wall=parts['back-wall']
    this.jamb=document.createElement('canvas')
    this.jamb.width=25
    this.jamb.height=25
    const wood=this.jamb.getContext('2d')
    wood.translate(0,this.jamb.height)
    wood.scale(1,-1)
    wood.drawImage(wall.sprite,640-wall.x,170-wall.y,25,25,0,0,25,25)
    const edge=wood.createLinearGradient(0,0,11,0)
    edge.addColorStop(0,'transparent')
    edge.addColorStop(1,'black')
    wood.globalCompositeOperation='destination-in'
    wood.fillStyle=edge
    wood.fillRect(0,0,25,25)
    this.candle.tint=surfaces(460,36,310,320,[
      ['back-wall',[600,215,754,215],[[0,'#ffffff00'],[.36,'#7c84ba'],[1,'#ffffff00']]],
      ['hearth',[530,309,687,250],[[0,'#ffffff00'],[.8,'#aaacd7'],[1,'#afb4d8']]],
      ['picture',[554,237,628,237],[[0,'#f1f5ff'],[1,'#b1b8ef']]],
      ['candle',[640,208,640,255],[[0,'#8286be'],[1,'#a3abd3']]]
    ])
    this.lantern.tint=surfaces(957,190,322,390,[
      ['window-wall',[1037,323,1179,435],[[0,'#ffffff00'],[.63,'#a9a7d4'],[1,'#7176bd']]],
      ['chest',[1000,462,1115,462],[[0,'#ffffff00'],[1,'#acb0e1']]],
      ['lantern-table',[1171,467,1171,555],[[0,'#7379b8'],[1,'#dcdffc']]],
      ['lantern',[1173,362,1173,476],[[0,'#d8dcf4'],[.65,'#6874aa'],[1,'#7c83ad']]]
    ])
    // The right curtain moves, so apply its tint to the cloth before it sways.
    const cloth=parts['linen-right']
    this.curtain=document.createElement('canvas')
    this.curtain.width=cloth.sprite.width
    this.curtain.height=cloth.sprite.height
    const pen=this.curtain.getContext('2d')
    pen.translate(-cloth.x,-cloth.y)
    tint(pen,'linen-right',[1130,270,1130,453],
      [[0,'#ffffff00'],[.6,'#a09fd2'],[1,'#7779b1']])
    pen.globalCompositeOperation='multiply'
    pen.drawImage(cloth.sprite,cloth.x,cloth.y)
  }

  darken(ctx) {
    const lamp=1-this.lantern.level
    const candle=1-this.candle.level
    ctx.save()
    if(candle>0) {
      ctx.globalAlpha=candle
      ctx.drawImage(this.jamb,640,195)
    }
    ctx.globalCompositeOperation='multiply'
    for(const light of [this.candle,this.lantern]) {
      if(light.level===1) continue
      const {map,x,y}=light.tint
      ctx.globalAlpha=1-light.level
      ctx.drawImage(map,x,y)
    }
    ctx.globalCompositeOperation='source-over'
    if(lamp>0) {
      ctx.globalAlpha=lamp
      this.unlitLantern(ctx)
    }
    if(candle>0) {
      ctx.globalAlpha=candle
      this.unlitCandle(ctx)
    }
    ctx.restore()
  }

  unlitLantern(ctx) {
    const box=(x,y,w,h,color)=>{
      ctx.fillStyle=color
      ctx.fillRect(x,y,w,h)
    }
    // Two panes meet at the existing central metal strut.
    for(let i=0;i<20;i+=2) {
      const y=416+Math.floor(i*.38)
      const extent=34+Math.min(3,Math.floor(i*.3))
      box(1150+i,y,2,extent,'#0b1021')
      box(1192-i,y,2,extent,'#0b1021')
      box(1150+i,y+3,2,extent-6,i<4?'#283044':'#1b2435')
      box(1192-i,y+3,2,extent-6,i<4?'#192537':'#131927')
    }
    box(1169,421,5,39,'#14111f')
    box(1170,424,2,34,'#3b2b34')
    box(1155,424,2,18,'#394460')
    box(1158,424,3,7,'#485475')
    box(1184,425,3,13,'#27324a')
    box(1159,445,9,6,'#110f1b')
    box(1174,445,9,6,'#100d17')
    box(1163,443,5,2,'#685051')
    box(1174,443,6,2,'#533e43')
  }

  unlitCandle(ctx) {
    const box=(x,y,w,h,color)=>{
      ctx.fillStyle=color
      ctx.fillRect(x,y,w,h)
    }
    box(644,222,23,26,'#4f3541')
    box(645,220,19,30,'#77534c')
    box(648,218,14,33,'#856254')
    box(646,222,5,24,'#61424a')
    box(660,223,6,25,'#553b41')
    box(663,224,4,18,'#432f38')
    box(649,220,15,7,'#a37b65')
    box(646,222,19,3,'#c19878')
    box(651,220,10,3,'#775446')
    box(654,214,3,9,'#17101a')
    box(655,213,3,3,'#24151d')
    box(652,226,3,9,'#a57f69')
  }

  illuminate(ctx,t,fire) {
    ctx.save()
    // Let moonlight take over when no warm light reaches the chair and floor.
    const darkness=(1-fire)*((1-this.candle.level)*.34+(1-this.lantern.level)*.66)
    if (darkness>0) {
      ctx.save()
      ctx.clip(this.interior,'evenodd')
      ctx.globalAlpha=darkness*.65
      ctx.drawImage(this.ambient,185,69,1260,768)
      ctx.restore()
    }
    ctx.globalCompositeOperation='screen'
    ctx.globalAlpha=this.candle.level*(.48+.31*(1-fire)+.1*Math.sin(t*4.9)+.048*Math.sin(t*10.4))
    ctx.drawImage(this.halo,566,124,182,182)
    ctx.globalAlpha=this.lantern.level*(.35+.06*Math.sin(t*3.1))
    ctx.drawImage(this.halo,1058,322)
    ctx.restore()
  }
}
