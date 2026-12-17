'use strict'

// The windows share a single patch of ground in cabin coordinates. Trunks
// stay vertical and rooted while the lowest boughs move in the breeze.
class ForestFloor {
  constructor(parts) {
    this.ground = document.createElement('canvas')
    this.ground.width = 500
    this.ground.height = 348
    const ctx = this.ground.getContext('2d')
    ctx.imageSmoothingEnabled = false
    ctx.translate(-648,-96)
    let seed = 193
    const random = n => {
      seed = Math.imul(1664525, seed) + 1013904223 >>> 0
      return Math.floor(seed / 4294967296 * n)
    }
    const block = (x,y,w,h,ink) => {
      ctx.fillStyle=ink
      ctx.fillRect(x,y,w,h)
    }
    const patch = (x,y,w,h,ink) => {
      for(let j=-h;j<=h;j+=2) {
        const half=Math.floor(w*Math.sqrt(1-(j/h)**2))
        block(x-half-random(4),y+j,2*half+random(6),2,ink)
      }
    }

    // Broken moonlight between the pines. Flatten the patches along the
    // ground plane and scatter small bits of moss and pine litter.
    block(648,96,500,348,'#10213b')
    for(let i=0;i<220;i++) {
      patch(648+random(500),96+random(348),10+random(51),4+random(14),
        ['#0b172b84','#29456655','#1736537d','#08172970'][random(4)])
    }
    for(let i=0;i<3100;i++) {
      const x=648+random(500), y=96+random(348)
      const ink=['#40658a5c','#3462638c','#0c192a8f','#2b495eab'][random(4)]
      block(x,y,2+random(7),2,ink)
      if(!random(4)) block(x-3,y+2,4,2,ink)
    }

    // Reuse the same moss, rock faces and foliage as the ground around
    // the platform. Crop inside each irregular silhouette.
    const rocks=parts.undergrowth.sprite
    function detail(x,y,w,h,shape,dx,dy,scale=1) {
      ctx.save()
      ctx.translate(dx,dy)
      ctx.scale(scale,scale)
      ctx.clip(new Path2D(shape))
      ctx.drawImage(rocks,x,y,w,h,0,0,w,h)
      ctx.restore()
    }
    const boulder = (x,y,size) => {
      patch(x+Math.round(38*size),y+Math.round(43*size),Math.round(46*size),9,'#06101fce')
      detail(198,171,87,68,'M0 29 L8 13 L23 4 L47 0 L66 8 L81 24 L86 43 L77 59 L58 63 L43 58 L34 66 L21 54 L8 50 Z',x,y,size)
    }
    const fern = (x,y,size) => detail(44,110,101,82,
      'M0 43 L23 34 L13 14 L34 20 L36 5 L50 28 L63 11 L68 27 L92 17 L81 39 L99 43 L74 53 L88 67 L61 63 L49 81 L32 67 L13 74 L22 57 Z',x,y,size)
    const moss = (x,y,size) => detail(178,202,105,73,
      'M0 41 L24 31 L10 12 L34 22 L41 1 L53 32 L82 14 L72 34 L102 34 L76 50 L82 65 L57 59 L43 71 L31 58 L11 62 Z',x,y,size)
    fern(929,182,.76)
    boulder(1060,242,.85)
    fern(786,209,.58)
    moss(868,180,.6)
    boulder(719,159,.6)

    const trunk = (x,y,width) => {
      const half=Math.round(width/2)
      patch(x+12,y+3,width*2,12,'#071323c9')
      patch(x,y,width+5,7,'#040d1a')
      // Use the bark of the large pine immediately west of the deck.
      for(let j=0;j<width;j+=3) {
        const skip=random(12)
        const offset=149+Math.round(j*22/width)
        for(let bottom=y+skip;bottom>96;bottom-=54) {
          ctx.drawImage(parts['west-pines'].sprite,offset,373,3,54,x-half+j,bottom-54,3,54)
        }
      }
      for(let top=96;top<y-5;top+=3) {
        block(x-half-1,top,3,3,'#050d1c')
        block(x+half-2,top,3,3,'#0c1020')
        if(!random(3))block(x-half+3,top,2,6,'#533445')
        if(!random(5))block(x+random(width)-half,top,3,9,'#0c0e1e9e')
      }
      for(const [sign,run,rise] of [[-1,30,9],[1,24,7],[-1,12,13],[1,14,16]]) {
        const bend=random(4)
        for(let i=0;i<run;i+=2) {
          const h=Math.round((run-i)*.58)+2
          const left=x+sign*(Math.round(half*.56)+i)
          const base=y+Math.round(rise*i/run+Math.sin(i*.27)*bend)
          block(left,base-h,3,h+3,'#060f20')
          block(left,base-h,3,h,random(3)?'#301f31':'#271d2d')
          if (random(3)) block(left,base-h,3,2+random(4),sign<0?'#573645':'#482b42')
        }
      }
    }
    trunk(704,203,19)
    trunk(856,251,29)
    trunk(1009,315,32)
    trunk(1104,371,25)
    boulder(923,272,.72)
    boulder(966,308,.43)
    fern(889,293,.76)
    fern(825,254,.57)
    fern(1012,317,.58)
    moss(1050,355,.83)
    moss(661,195,.57)
    moss(780,244,.66)
    moss(846,237,.45)
    fern(985,305,.4)
    moss(942,327,.63)
    block(648,96,500,348,'#142d5452')

    // Lower skirt of a full-size pine, with no treetops or horizon.
    this.bough = document.createElement('canvas')
    this.bough.width=226
    this.bough.height=158
    const needles=this.bough.getContext('2d')
    needles.clip(new Path2D('M0 0 H226 V110 L213 99 L219 120 L188 110 L199 130 L175 123 L154 102 L158 120 L138 111 L119 126 L96 122 L76 146 L70 134 L53 155 L55 140 L27 149 L35 133 L7 136 L26 117 L0 120 Z'))
    needles.drawImage(parts['west-pines'].sprite,40,227,226,158,0,0,226,158)
    this.crowns = [[704,138,.67],[856,197,.92],[1009,243,.95],[1104,293,.72]]
  }

  draw(ctx,time,breeze,storm,flash,pack) {
    ctx.drawImage(this.ground,648,96)
    pack?.floor.draw(ctx)
    for (const [x,base,size] of this.crowns) {
      const dx=Math.round(6*breeze*Math.sin(time*1.63+x*.028))
      const dy=Math.round(2*breeze*Math.cos(time*2.08+x))
      ctx.drawImage(this.bough,Math.round(x-116*size)+dx,Math.round(base-158*size)+dy,
        Math.round(226*size),Math.round(158*size))
      if(pack) ctx.drawImage(pack.bough.canvas,Math.round(x-116*size)+dx,Math.round(base-158*size)+dy,
        Math.round(226*size),Math.round(158*size))
    }
    pack?.sills.draw(ctx)
    // A cold reflection on the glass. Storm light falls across the forest
    // floor rather than drawing a bolt in front of the trunks.
    ctx.fillStyle='#3962a0'
    ctx.globalAlpha=.16+flash*.2
    ctx.fillRect(648,96,500,348)
    ctx.fillStyle='#030d21'
    ctx.globalAlpha=storm*.32
    ctx.fillRect(648,96,500,348)
    ctx.globalAlpha=1
  }
}
