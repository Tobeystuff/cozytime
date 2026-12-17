'use strict'

// Reusable light maps keep radial gradients out of the frame loop.
function lightMap(radius, colors) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = radius * 2
  const ctx = canvas.getContext('2d')
  const glow = ctx.createRadialGradient(radius,radius,0,radius,radius,radius)
  for (const [stop,color] of colors) glow.addColorStop(stop,color)
  ctx.fillStyle = glow
  ctx.fillRect(0,0,canvas.width,canvas.height)
  return canvas
}

const flameAnchors = [
      [569, .49, 13, 1.1],[581,.76,16,2.1],[593,.62,16,3.8],
      [606,1,18,1.8],[620,.82,14,2.8],[632,.55,13,5.3],[642,.42,10,6.1]
    ]

function drawFireTongues(ctx,t,fire,flicker) {
  // Each tongue tapers and curls with height. Light cores remain rooted
  // on the logs while the hotter tips split and shed sparks.
  const palette=['#a52708','#ea3d06','#ff7b07','#ffbd17','#fff052','#fffbd3']
  for(let layer=0;layer<palette.length;layer++) {
    ctx.fillStyle=palette[layer]
    for (const [anchor,scale,phaseWidth,phase] of flameAnchors) {
      const x=606+(anchor-606)*(.4+.6*fire)
      const y=431-(x-555)*.38
      const surge=1+.14*Math.sin(t*6+phase*5)+.09*Math.sin(t*10+phase)+.1*flicker
      const height=(6+fire*74)*scale*surge*(1-layer*.147)
      const width=phaseWidth*Math.sqrt(fire)*(1-layer*.157)
      for(let h=0; h<height; h+=3) {
        const v=h/height
        const sway= v*(5*Math.sin(phase+t*4-h*.13)+3*Math.sin(t*7-h*.08))
        const span=width*(1-v**1.2)*(1+.22*Math.sin(h*.37+t*9+phase))
        ctx.fillRect(Math.round((x+sway-span)/2)*2,Math.round((y-h)/3)*3,Math.max(2,Math.round(span)*2),3)
      }
    }
  }
}

class Hearth {
  constructor() {
    this.shade = lightMap(514, [[0,'#090d22cd'],[.38,'#0d10269e'],[.74,'#13122b60'],[1,'#11112b00']])
    this.light = lightMap(400, [[0,'#ff741272'],[.28,'#ff6c1538'],[.68,'#ed4e100e'],[1,'#c73e0000']])
    this.coalGlow = lightMap(84, [[0,'#ff7300d8'],[.45,'#e8430d99'],[1,'#b62d0000']])
    this.arch = new Path2D('M551 458 L551 392 Q560 350 612 336 Q659 318 662 360 L662 423 Z')
    this.shadows = new Path2D([
      'M741 477 L844 517 L859 516 L918 487 L965 509 L879 548 L808 514 Z',
      'M652 548 L741 584 L803 562 L872 604 L796 639 L683 588 Z',
      'M741 598 L758 598 L792 642 L772 642 Z M796 575 L811 574 L854 604 L837 608 Z',
      'M1002 512 L1076 541 L1115 523 L1151 536 L1101 557 Z'
    ].join(' '))
    this.embers = Array.from({length:24}, () => ({
      x: 564 + Math.random()*77, phase: Math.random(), rate: .35+Math.random()*.61
    }))
    this.smoke = document.createElement('canvas')
    this.flue = {x:546,y:100}
    this.smoke.width = 180
    this.smoke.height = 60
  }

  // The cutout includes baked coals. Rebuild the recess and logs once so
  // a silent fireplace has no remaining flames or orange points of light.
  masonry(ctx, chimney) {
    // The smoke in the concept covered the far corner. Turn the intact
    // near course of capstones around the flue to complete the rim.
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(543,37,97,47,0,0,Math.PI*2)
    ctx.clip()
    const sky=ctx.createRadialGradient(540,45,21,540,45,100)
    sky.addColorStop(0,'#0b1022')
    sky.addColorStop(.8,'#0b1022ee')
    sky.addColorStop(1,'#0b102200')
    ctx.fillStyle=sky
    ctx.fillRect(444,0,200,94)
    ctx.restore()
    const {x:cx,y:cy}=this.flue
    ctx.save()
    ctx.translate(cx,cy)
    ctx.fillStyle='#0b1022'
    ctx.fillRect(38,-31,24,20)
    ctx.fillStyle='#080816'
    ctx.fill(new Path2D('M-28 -16 L0 -28 L54 -5 L46 1 L0 19 L-40 3 Z'))
    // Soot on the inner walls recedes into the throat.
    for(let d=-44;d<=44;d+=2) {
      const top=-19+Math.round(Math.abs(d)*.4)
      const depth=Math.min(11,2-2*top)
      ctx.fillStyle=d<0?'#191528':'#231e35'
      ctx.fillRect(d,top,2,depth)
      ctx.fillStyle='#100e20'
      ctx.fillRect(d,top,2,Math.min(depth,d%18===0?8:3))
    }
    for (const face of [-1,1]) {
      ctx.save()
      ctx.scale(-face,-1)
      ctx.globalAlpha=face===1 ? .93 : 1
      for(let d=0;d<63;d++) {
        const bottom=27-Math.round(d*.41)
        const h=10+Math.floor(d*.04)
        // Blend into the surviving stone at the two side corners.
        if(d>36) ctx.globalAlpha=Math.max(0,1-(d-36)/23)
        ctx.drawImage(chimney.sprite,cx-chimney.x-d-1,cy-chimney.y+bottom-h,1,h,
          -d-1,bottom-h,1,h)
      }
      ctx.restore()
    }
    ctx.restore()
    ctx.save()
    ctx.clip(this.arch)
    ctx.fillStyle='#160f1a'
    ctx.fillRect(548,326,118,136)
    ctx.transform(1,-.38,0,1,551,393)
    const bricks=['#311925','#281421','#361c22','#2c1924']
    for(let row=-3;row<6;row++) {
      for(let col=-1;col<5;col++) {
        const x=col*30 + (row%2)*15
        ctx.fillStyle=bricks[(row+col*3+12)%4]
        ctx.fillRect(x,row*14,28,12)
        ctx.fillStyle='#49232b'
        ctx.fillRect(x+1,row*14,26,2)
      }
    }
    ctx.fillStyle='#0c0a13'
    ctx.fillRect(0,43,115,31)
    for (const [x,y,w] of [[5,41,98],[13,50,45],[57,49,39]]) {
      ctx.fillStyle='#130c12'
      ctx.fillRect(x,y,w,12)
      ctx.fillStyle='#432127'
      ctx.fillRect(x+2,y+2,w-5,6)
      ctx.fillStyle='#67362b'
      ctx.fillRect(x+5,y+2,w-12,2)
      ctx.fillStyle='#24141e'
      for(let n=7;n<w;n+=17) ctx.fillRect(x+n,y+3,4,5)
    }
    ctx.restore()
  }

  draw(ctx, t, fire, breeze) {
    const flicker = Math.sin(t*7.9)*.35 + Math.sin(t*12.7)*.2 + Math.sin(t*4.3)*.25 + Math.sin(t*20.8)*.16
    const power = fire * (1 + flicker*.07)
    ctx.save()
    ctx.globalAlpha=Math.max(0,1-power*.96)
    ctx.drawImage(this.shade,92,-121)
    if (fire>.001) {
      ctx.save()
      ctx.globalAlpha=fire*(.25+.045*flicker)
      ctx.translate(Math.round(2*flicker),Math.round(1.5*flicker))
      ctx.fillStyle='#10091b'
      ctx.fill(this.shadows)
      ctx.restore()
      this.flames(ctx,t,fire,flicker)
      ctx.globalCompositeOperation='screen'
      ctx.globalAlpha=Math.min(.67,power*(.49+.12*flicker))
      ctx.drawImage(this.light,206,-6)
      // Reflected light across the floor, chair arm and bookcase.
      ctx.globalAlpha=fire*(.32+.09*flicker)
      ctx.drawImage(this.light,316,360,660,277)
      ctx.globalCompositeOperation='source-over'
      this.plume(ctx,t,fire,breeze)
    }
    ctx.restore()
  }

  flames(ctx,t,fire,flicker) {
    ctx.save()
    ctx.clip(this.arch)
    ctx.globalAlpha=fire
    ctx.drawImage(this.coalGlow,515,313,180,158)
    const coals=['#92270b','#df420a','#ff9317','#ffdc49']
    ctx.globalAlpha=Math.min(1,fire*1.6)
    for (let i=0;i<54;i++) {
      const x=562+(i*37)%86
      const y=Math.round(449-(x-554)*.38-(i%5)*3)
      ctx.fillStyle=coals[Math.floor((1+Math.sin(i*8+t*4))*1.95)]
      ctx.fillRect(x,y,3+i%5,2+i%4)
    }
    ctx.globalAlpha=Math.min(1,fire*5)
    drawFireTongues(ctx,t,fire,flicker)
    // The front log silhouettes the bases of the flames.
    for(let n=0;n<91;n+=3) {
      const y=433-Math.floor(n*.38)
      ctx.fillStyle='#32100f'
      ctx.fillRect(559+n,y,3,7)
      ctx.fillStyle=n%21<5?'#ff8e0b':'#9a2c05'
      ctx.fillRect(559+n,y,3,n%18<5?4:2)
    }
    for (const ember of this.embers) {
      const age=(t*ember.rate+ember.phase)%1
      if (age>fire*.86) continue
      ctx.fillStyle=age<.45?'#ffe76c':'#ef7315'
      ctx.fillRect(Math.round(ember.x+Math.sin(age*7+ember.x)*5),Math.round(425-(ember.x-555)*.38-age*90),2,3)
    }
    ctx.restore()
  }

  plume(ctx,t,fire,breeze) {
    const pen=this.smoke.getContext('2d')
    const center=Math.floor(this.smoke.width/2)
    const base=this.smoke.height-6
    pen.clearRect(0,0,this.smoke.width,this.smoke.height)
    for(let i=0;i<44;i++) {
      const age=(t*.18+i/44)%1
      const rise=age*(28+20*fire)
      // Hot gases rise vertically inside the rim before the wind catches.
      const drift=Math.max(0,age-.07)
      const offset=drift*(13*Math.sin(age*6-t*.76)-12-34*breeze)
        + drift*6*(Math.sin(age*14-t*1.6)+Math.sin(i*17.4))
      const y=base-rise
      const width=(2+age*12+Math.sin(i*23.4)*1.5)*(.5+fire*.5)
      pen.fillStyle=i%3?'#8a7896':'#564a6e'
      const opacity=.47*(1-age**1.6)
      for(let j=-4;j<=4;j++){
        const w=Math.round(width*Math.sqrt(1-(j/5)**2))
        const row=Math.round(y)+j
        // Even the lower edges of mature puffs stay inside the opening.
        const exposure=Math.min(1,Math.max(0,(base-row)/5))
        const x=center+Math.round(offset*exposure)
        pen.globalAlpha=opacity*Math.min(1,(base+5-y-j)/6)
        pen.fillRect(x-w,row,w*2+1,1)
      }
    }
    ctx.globalAlpha=.76*Math.sqrt(fire)
    ctx.drawImage(this.smoke,this.flue.x-center*3-1,this.flue.y-base*3-1,
      this.smoke.width*3,this.smoke.height*3)
  }
}
