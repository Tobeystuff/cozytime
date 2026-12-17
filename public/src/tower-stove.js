'use strict'

class TowerStove {
  constructor(reflection, fire) {
    this.reflection = reflection
    this.fire = fire
    this.door = new Path2D('M881 310 L886 305 893 303 918 305 936 310 944 316 946 320 945 351 881 345 Z')
    this.glow = lightMap(206, [[0,'#ff780b9c'],[.32,'#f9610d50'],[.7,'#ed4e100e'],[1,'#c73e0000']])
    this.shadows = new Path2D([
      'M737 413 L792 389 720 442 677 457 674 438 Z',
      'M979 417 L992 422 1049 443 1048 450 1006 438 Z',
      'M1098 468 L1151 485 1194 512 1139 493 Z',
      'M604 514 L648 495 603 533 557 544 Z',
      'M864 386 L875 390 849 402 838 400 Z M948 400 L958 402 980 420 969 419 Z'
    ].join(' '))
  }

  draw(ctx,t,level) {
    if (level<=0) return
    const flicker=.42*Math.sin(t*7.9)+.32*Math.sin(t*4.3)+.21*Math.sin(t*12.7)
    const power=level*(.94+.06*flicker)
    ctx.save()
    ctx.globalCompositeOperation='lighter'
    ctx.globalAlpha=power
    const {sprite,x,y}=this.reflection
    ctx.drawImage(sprite,x,y)
    ctx.globalCompositeOperation='screen'
    ctx.globalAlpha=power*(.52+.08*flicker)
    ctx.drawImage(this.glow,707,123)
    ctx.drawImage(this.glow,657,334,480,214)
    ctx.globalCompositeOperation='source-over'
    ctx.save()
    ctx.globalAlpha=level*(.26+.06*flicker)
    ctx.translate(Math.round(2*flicker),Math.round(flicker))
    ctx.fillStyle='#160b17'
    ctx.fill(this.shadows)
    ctx.restore()

    ctx.clip(this.door)
    // The amber glass lights up gradually, then the live flames fill it.
    ctx.globalAlpha=.38*power*level
    ctx.drawImage(this.fire.sprite,this.fire.x,this.fire.y)
    ctx.globalAlpha=Math.min(1,level*3)
    ctx.save()
    ctx.translate(913,341)
    ctx.transform(.62,.25,0,.49,0,0)
    ctx.translate(-606,-412)
    drawFireTongues(ctx,t,level,flicker)
    ctx.restore()
    for(let i=0;i<32;i++) {
      const px=882+i*2
      const py=342+Math.floor(i*.19)
      ctx.fillStyle=(i%7===2 ? '#3d1713' : '#681c0d')
      ctx.fillRect(px,py,2,6)
      ctx.fillStyle=Math.sin(t*4+i*3)>.32 ? '#ffb52e' : '#e64409'
      ctx.fillRect(px,py-1,2,i%5===1 ? 3 : 1)
      if (i%7===2) {
        ctx.fillStyle='#431619'
        ctx.fillRect(px-1,py-6,4,8)
        ctx.fillStyle='#b84817'
        ctx.fillRect(px,py-6,2,1)
      }
    }
    for (let i=0;i<10;i++) {
      const age=(i*.39+t*(.36+i*.041))%1
      if (age>level*.85) continue
      ctx.fillStyle=age<.34?'#fff5b4':'#ff9227'
      ctx.fillRect(886+(i*19)%49+Math.round(Math.sin(i+t*2)*3),339-Math.round(age*39),2,2)
    }
    ctx.restore()
  }
}
