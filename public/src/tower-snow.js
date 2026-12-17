'use strict'

// Reuse the cabin's two-pixel snow grid and its reversible settling times.
// Bake a new background only when a coverage step actually changes.
class TowerSnow {
  constructor(geometry) {
    this.geometry=geometry
    this.stage=document.createElement('canvas')
    this.stage.width=1672
    this.stage.height=941
    this.woods=new SnowLayer(0,0,1672,942)
    this.boards=new SnowLayer(0,380,1672,562)
    this.edges=new SnowLayer(0,0,1672,942)
    this.panes=new SnowLayer(398,94,880,258)
    this.forest(this.woods)
    this.floor(this.boards)
    this.ledges(this.edges,this.panes)
  }

  forest(s) {
    // The highest ridges catch the first dusting. Broken snowfields follow
    // the faces below the skyline, with darker gullies on the shaded side.
    for(const [x,y,w,h] of [[233,109,91,36],[458,111,86,33],[1217,115,74,25],[1471,47,168,94]]) {
      for(let dx=-w;dx<w;dx+=2) {
        const rise=Math.abs(dx)*.39
        const flank=1-Math.abs(dx)/w
        const run=h*flank*(.52+.22*Math.cos(dx*.15)+s.random()*.32)
        for(let d=0;d<run;d+=2) {
          const u=dx+(dx>0?1:-1)*d*.43
          const shade=(dx>0?7:5)+s.random()*1.5-2*d/h
          s.put(x+u,y+rise+d,shade,.12+.5*d/run+s.random()*.25,.38+.34*flank)
        }
      }
    }
    for(const [x,top,h] of [
      [17,210,136],[56,208,110],[104,192,145],[151,188,119],[188,170,157],[227,188,102],
      [1436,209,94],[1475,202,99],[1503,185,139],[1540,196,105],[1586,205,126],[1654,200,167]
    ]) {
      for(let d=10;d<h;d+=18) s.tier(x,top+d,3+d*.21,8+d*.09,3.8)
    }
    for(const [x,top,h] of [[56,268,107],[133,247,90],[1585,239,124],[1541,277,71],
      [92,672,213],[196,809,120],[1493,780,150],[1592,668,231],[14,642,121],[1663,661,146]]) {
      for(let d=9;d<h;d+=25) s.tier(x,top+d,6+d*.24,11+d*.09,6.8-d/h)
    }
  }

  floor(s) {
    // Snow spreads in irregular patches and banks up beside the rail.
    for(let x=6;x<1666;x+=2) {
      const side=Math.min(x,1672-x)
      const foot=x<835 ? 563+.475*x : 574+.458*(1662-x)
      const wall=side<252 ? 491-side*.42 : 549+(side-246)*.48
      for(let y=Math.floor(wall)-6;y<=foot+16;y+=2) {
        const d=foot-y
        const wave=Math.sin(x*.038+y*.085)+Math.cos(x*.067-y*.052)+.6*Math.sin(x*.15+y*.19)
        const edge=Math.max(0,1-Math.min(d,y-wall)/32)
        const shade=6.9 + wave*.52 + s.random()*.95 - edge*1.65 + (x>1150 ? .36 : 0)
        const at=.45+.103*wave+.19*s.random()-.23*edge
        s.put(x,y,shade,at,.8+.13*s.random())
      }
    }
  }

  ledges(s,glass) {
    for(const [x,y,u,v] of this.geometry.rails) {
      s.ridge(x,y,u,v,16,9)
      s.ridge(x,y+47,u,v+47,5,6)
    }
    // Top beams break around the flue. The cutaway and indoor door stay dry.
    s.ridge(248,237,847,18,10,7)
    s.ridge(847,18,898,38,9,7)
    s.ridge(930,48,1423,235,10,8)
    // Snow seen beyond the glass rests on the balcony rail and outer sill.
    for(const [x,y,u,v] of [[398,249,720,121],[1048,159,1270,249]]) {
      glass.ridge(x,y,u,v,10,7)
      glass.ridge(x,y+49,u,v+49,5,5)
    }
    for(const [x,y,u,v] of [[402,347,465,323],[483,310,546,289],[608,267,638,257],
      [655,248,717,225],[1051,253,1120,281],[1139,288,1205,313],[1234,325,1267,337]]) {
      glass.ridge(x,y,u,v,9,8)
    }
  }

  compose(base,coverage) {
    const step=Math.round(coverage*255)
    if(this.step===step) return this.stage
    this.step=step
    for(const layer of [this.woods,this.boards,this.panes,this.edges]) layer.update(step)
    const ctx=this.stage.getContext('2d')
    ctx.imageSmoothingEnabled=false
    ctx.drawImage(base,0,0)
    ctx.save()
    ctx.clip(this.geometry.exterior,'evenodd')
    ctx.clip(this.geometry.forest)
    ctx.fillStyle='rgba(139,174,216,'+coverage*.16+')'
    ctx.fillRect(0,0,1672,941)
    this.woods.draw(ctx)
    ctx.restore()
    ctx.save()
    this.geometry.clipDeck(ctx)
    this.boards.draw(ctx)
    ctx.restore()
    ctx.save()
    ctx.clip(this.geometry.glass)
    this.panes.draw(ctx)
    ctx.restore()
    this.edges.draw(ctx)
    return this.stage
  }
}
