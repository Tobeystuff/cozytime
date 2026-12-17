'use strict'

// A two-pixel grid stores a moonlight shade and a settling time for each
// patch. The same patches disappear in reverse order during a thaw.
class SnowLayer {
  constructor(x,y,width,height) {
    this.x=x
    this.y=y
    this.canvas=document.createElement('canvas')
    this.w=this.canvas.width=width/2
    this.h=this.canvas.height=height/2
    this.pen=this.canvas.getContext('2d')
    this.pixels=this.pen.createImageData(this.w,this.h)
    this.delay=new Uint8Array(this.w*this.h)
    this.delay.fill(255)
    this.opacity=new Uint8Array(this.w*this.h).fill(255)
    this.seed=1983
    this.palette=[0x182444,0x24365e,0x334974,0x425e8e,0x5577a6,0x6d90bf,
      0x85a8d1,0x9ebee2,0xb7d3f0,0xd1e8fa,0xe5f7ff]
  }

  random() {
    this.seed=(Math.imul(this.seed,1664525)+1013904223)>>>0
    return this.seed/4294967296
  }

  put(x,y,shade,at,opacity=1) {
    const u=Math.round((x-this.x)/2),v=Math.round((y-this.y)/2)
    if(u<0 || u>=this.w || v<0 || v>=this.h) return
    const index=u+v*this.w
    const color=this.palette[Math.min(10,Math.max(0,Math.floor(shade)))]
    const data=this.pixels.data
    data[index*4]=color>>16
    data[index*4+1]=(color>>8)&255
    data[index*4+2]=color&255
    this.delay[index]=Math.min(231,Math.max(0,Math.floor(at*231)))
    this.opacity[index]=Math.round(opacity*255)
  }

  update(step) {
    const data=this.pixels.data
    for(let i=0;i<this.delay.length;i++) {
      if(this.delay[i]!==255)
        data[4*i+3]=Math.min(this.opacity[i],Math.max(0,step-this.delay[i])*11)
    }
    this.pen.putImageData(this.pixels,0,0)
  }

  draw(ctx) {
    ctx.drawImage(this.canvas,this.x,this.y,this.w*2,this.h*2)
  }

  // Rounded ledges of powder with a broken bright ridge and blue underside.
  pillow(x,y,rx,ry,light,arrival,slope=0) {
    for(let i=-rx;i<=rx;i+=2) {
      const r=i/rx
      const depth=Math.max(1,Math.round(ry*Math.sqrt(1-r*r)/2))
      const middle=y+i*slope+(this.random()<.14?2:0)
      for(let j=-depth;j<=depth;j++) {
        const v=j/depth
        const shade=light-(v>.6?3:v>.14?1:0)-Math.abs(r)*.9+this.random()*.95
        const at=arrival+.24*Math.abs(r)+.17*(1+v)+this.random()*.08
        this.put(x+i,middle+j*2,shade,at)
      }
    }
  }

  // Snow follows the direction of each spray of needles. Drooping branch
  // tips catch small separate deposits before the upper ridges fill in.
  tier(x,y,r,drop,light) {
    for(const side of [-1,1]) {
      const reach=r*(.87+.22*this.random())
      const bend=drop*(.82+.30*this.random())
      const n=Math.max(3,Math.round(reach/8))
      const size=Math.min(13,reach*.18+3)
      const phase=this.random()*.29
      for(let i=n;i>=0;i--) {
        const u=i/n
        const px=x+side*u*reach
        const py=y+bend*(1-(1-u)**1.55)+this.random()*5
        const mound=(.55+this.random()*.52)*(1-.32*u)
        const shade=light+(side>0?-.75:0)+this.random()*1.25
        const tilt=side*(.8-.9*u)
        const at=phase+.15*this.random()
        if(i%2 && r>25) {
          this.pillow(px-side*3,py+size*.86,6,size*.7,shade-2,at+.15,side*.73)
        }
        this.pillow(px,py,size*mound+2,size*mound*.69,shade,at,tilt)
      }
    }
    if(r>30) {
      const direction=this.random()>.5 ? 1 : -1
      for(let j=1;j<=4;j++) this.pillow(x+direction*j*3,y+j*4,9-j,6,
        light+.38*j,.09+.025*j,direction*.47)
    }
  }

  tree(x,tiers,light) {
    for(const [y,reach,drop] of tiers) this.tier(x,y,reach,drop,light)
  }

  // A thin line builds into a raised strip along an isometric timber edge.
  ridge(x,y,endX,endY,depth,light) {
    for(let i=0;i<endX-x;i+=2) {
      const u=i/(endX-x)
      const base=y+u*(endY-y)
      const bump=Math.sin(i*.108)+Math.sin(i*.047)*1.6+this.random()*2
      const height=depth+bump-3*Math.abs(2*u-1)**8
      for(let j=0;j<=height;j+=2) {
        const shade=light-(j<2?4:j<5?2:0)+this.random()*.73+Math.sin(i*.14)*.45
        this.put(x+i,base-j,shade,.15+.17*Math.sin(i*.11)+.45*j/depth+this.random()*.19)
      }
    }
  }

  // Broad drifts between rocks, broken up by small wind-swept hollows.
  drift(x,y,rx,ry,light) {
    for(let j=-ry;j<ry;j+=2) {
      const half=rx*Math.sqrt(1-(j/ry)**2)
      for(let i=-half;i<half;i+=2) {
        const u=i/rx,v=j/ry
        const edge=u*u+v*v
        const waves=Math.sin(i*.07+j*.23)+Math.sin(i*.16-j*.39)
        if(edge>.84+this.random()*.18+waves*.05) continue
        const shade=light+waves*.48+this.random()*.74-v*1.35-edge*1.5
        const opacity=Math.min(.94,Math.max(0,1.9-2*edge+waves*.09))
        this.put(x+i,y+j,shade,.32+waves*.10+edge*.35+this.random()*.23,opacity)
      }
    }
  }

  // Leave the lit rock sides visible below the cap. A few chips interrupt
  // the lower edge so boulders retain their faceted silhouette.
  stone(x,y,r,h) {
    for(let i=-r;i<=r;i+=2) {
      const u=i/r
      const edge=1-Math.abs(u)**1.65
      const low=h*(.12+edge*.46+.17*Math.cos(i*.32)) + this.random()*3
      const high=h*(.98*edge+.19*Math.sin(i*.17)) + this.random()*3
      for(let j=-Math.round(high/2);j<low/2;j++) {
        const tone=8.5+this.random()-Math.abs(u)-Math.max(0,4*(2*j+5)/h)
        this.put(x+i,y+2*j,tone,.1+.26*Math.abs(u)+.22*(1+2*j/h)+this.random()*.1)
      }
    }
  }

  shrub(x,y,r) {
    for(let j=0;j<20;j++) {
      const dx=(2*this.random()-1)*r
      const dy=-r*(.2+.63*this.random())+.52*Math.abs(dx)
      for(let n=0;n<9;n++) {
        const v=n/9
        this.pillow(x+dx*v,y+dy*v,3+this.random()*2,1.6,1+this.random()*2,.28)
      }
      this.pillow(x+dx,y+dy,4+this.random()*6,3,6+this.random()*2,.11+.35*this.random(),-dx/r*.38)
    }
  }
}

class Snowpack {
  constructor() {
    this.stage=document.createElement('canvas')
    this.stage.width=1536
    this.stage.height=866
    this.exterior=new SnowLayer(0,-54,1536,866)
    this.floor=new SnowLayer(648,96,500,348)
    this.bough=new SnowLayer(0,0,226,158)
    this.sills=new SnowLayer(648,96,500,348)
    this.landscape(this.exterior)
    this.windowView()
  }

  landscape(s) {
    // Background pines recede into the night.
    s.tree(298,[[109,13,22],[133,23,26],[172,34,25],[195,24,7]],3)
    s.tree(415,[[124,12,17],[145,20,13],[156,26,17]],2)
    s.tree(1019,[[-23,13,29],[2,34,32],[35,54,46],[77,65,41]],3)
    s.tree(1364,[[133,14,32],[171,19,23],[203,34,27],[243,40,27]],2)
    s.tree(1461,[[166,14,26],[197,24,37],[239,38,28],[282,44,32],
      [323,53,43],[366,68,47],[423,63,38],[459,77,43]],4)
    s.tree(1217,[[31,15,37],[67,29,25],[94,38,24],[125,50,37],
      [160,65,43],[193,73,28],[221,76,44],[271,86,40]],5)
    s.tree(1327,[[350,16,30],[389,24,28],[424,38,35],[475,48,38]],6)
    s.tree(155,[[34,12,21],[59,23,22],[83,37,29],[116,51,28],
      [146,65,49],[181,83,32],[221,93,42],[263,105,50],[307,111,55],[347,109,45]],7)

    // Keep tree snow behind the two cabin walls.
    for(let x=254;x<=1270;x+=2) {
      const top=x<758 ? 381-.458*x : 18+.519*(x-770)
      for(let y=Math.max(0,Math.floor((top+54)/2));y<s.h;y++) s.delay[y*s.w+x/2]=255
    }
    // Ground slopes away from the raised deck. Leave the two fascia
    // faces exposed, even at full coverage.
    s.drift(136,588,145,77,4)
    s.drift(232,628,167,59,5)
    s.drift(409,678,191,47,4)
    s.drift(1296,630,205,77,4)
    s.drift(1398,594,135,58,4)
    for(let x=150;x<=1410;x+=2) {
      const foot=x<734 ? 787-(734-x)*.406 : 787-(x-734)*.408
      const top=x<734 ? Math.min(490,foot-110) : Math.min(490,foot-140)
      if(x>=234 && x<1310) {
        for(let y=Math.floor((top+54)/2);y<Math.ceil((foot+54)/2);y++) s.delay[y*s.w+x/2]=255
      }
      if(x<245 || x>1310) continue
      const width=34+10*Math.sin(x*.038)+s.random()*8
      for(let d=0;d<width && foot+d<809;d+=2) {
        if(x>946 && x<1129 && foot+d<725-Math.abs(x-1013)*.40) continue
        const wave=Math.sin(x*.068+d*.19)+Math.sin(x*.17-d*.3)
        if(d>width-4 && s.random()<.55) continue
        const tone=1+3*Math.sin(Math.PI*d/width)+wave*.59+s.random()*.8
        const fade=Math.min(.95,(width-d)*.051,(809-foot-d)*.046)
        s.put(x,foot+d,tone,.37+.15*wave+.2*s.random()+.15*d/width,fade)
      }
    }
    for(const [x,y,rx,ry] of [[146,484,33,14],[192,550,36,14],[239,585,37,14],
      [150,515,15,7],[1246,635,35,13],[1220,670,23,9]]) {
      s.stone(x,y,rx,ry)
    }
    for(const [x,y,r] of [[217,459,32],[202,490,30],[95,557,46],[82,599,42],
      [155,626,30],[223,649,42],[338,653,53],[416,672,30],[1382,550,44],
      [1364,591,42],[1427,609,38],[1310,602,28],[1316,661,40],[1166,655,27]]) {
      s.shrub(x,y,r)
    }
    // A sheltered drift continues beneath the step without covering its face.
    for(let i=-87;i<112;i+=2) {
      const base=724-Math.abs(i)*(i<0 ? .31 : .397)
      const depth=22+5*Math.sin(i*.12)+s.random()*4
      for(let d=0;d<depth;d+=2) {
        const opacity=Math.min(1,(depth-d)*.09,(87+i)*.04,(112-i)*.04)
        s.put(1013+i,base+d,1+2.5*Math.sin(d/depth*Math.PI)+s.random(),
          .39+.12*Math.sin(i*.18)+s.random()*.23,opacity)
      }
    }
    // Cutaway beams, exposed flue rim, stair stringer and step noses.
    s.ridge(262,269,480,169,14,8)
    s.ridge(614,109,761,43,13,7)
    s.ridge(752,34,772,25,12,8)
    s.ridge(770,25,1265,281,15,8)
    s.ridge(482,99,546,75,8,7)
    s.ridge(546,75,609,102,8,7)
    s.ridge(482,100,546,128,8,8)
    s.ridge(546,128,610,104,8,7)
    s.ridge(940,627,982,644,8,7)
    s.ridge(982,644,998,638,7,6)
    s.ridge(1004,664,1096,626,12,6)
    s.ridge(1015,702,1123,659,16,7)
  }

  windowView() {
    const s=this.floor
    // The patches under the windows follow the same roots as ForestFloor.
    for(let x=648;x<1124;x+=2) for(let y=116;y<424;y+=2) {
      let shade=0
      for(const [cx,base,half] of [[704,203,10],[856,251,15],[1009,315,17],[1104,371,13]]) {
        const d=Math.abs(x-cx)
        if((y<base+6 && d<=half) || (y<base+8 && y>base-22+(d-half)*.75 && d<half+25)) {
          shade=10
          break
        }
        if(y<base+17 && d<half+35) shade=Math.max(shade,1.3)
      }
      if(shade>5) continue
      const wave=Math.sin(.051*x+.16*y)+Math.sin(.134*x-.27*y)
      const cover=1-Math.max(0,1-Math.hypot((x-952)/31,(y-296)/22))*.98
      s.put(x,y,4.9+wave*.58+s.random()*.67-shade,.33+.13*wave+.23*s.random()+.15*shade,cover)
    }
    for(const [x,y,r] of [[952,279,28],[983,313,16],[1092,251,28]]) {
      s.stone(x,y,r,r*.39)
    }
    for(const [x,y] of [[831,276],[884,276],[923,320],[1044,345],[1084,383],[685,218]]) {
      s.shrub(x,y+21,21)
    }
    this.bough.tree(116,[[23,74,35],[49,85,40],[89,97,32],[110,54,24]],5)
    this.sills.ridge(807,287,1120,420,9,8)
    this.sills.ridge(665,239,719,221,6,7)
  }

  compose(base,coverage) {
    const step=Math.round(coverage*255)
    if(this.step===step) return this.stage
    this.step=step
    for(const layer of [this.exterior,this.floor,this.bough,this.sills]) layer.update(step)
    const pen=this.stage.getContext('2d')
    pen.imageSmoothingEnabled=false
    pen.drawImage(base,0,0)
    pen.save()
    pen.translate(0,54)
    this.exterior.draw(pen)
    pen.restore()
    return this.stage
  }
}
