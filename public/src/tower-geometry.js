'use strict'

// Geometry shared by precipitation, wet timber, light and settled snow.
// All coordinates refer to the unscaled tower artwork.
class TowerGeometry {
  constructor(panes) {
    this.exterior = new Path2D('M0 0 H1672 V941 H0 Z M246 228 L846 10 897 29 V13 Q913 3 931 13 V39 L1426 228 V555 L835 842 246 555 Z')
    this.glass = new Path2D()
    for (const pane of panes) {
      this.glass.moveTo(pane[0],pane[1])
      for(let i=2;i<pane.length;i+=2) this.glass.lineTo(pane[i],pane[i+1])
      this.glass.closePath()
    }
    this.forest = new Path2D('M0 0 H1672 V396 L1426 299 246 299 0 396 Z M0 611 L231 718 215 941 H0 Z M1672 615 L1416 726 1420 941 H1672 Z')
    this.deck = new Path2D('M8 491 L248 384 V552 L835 841 1425 552 V386 L1663 486 V576 L835 953 8 566 Z')
    this.rails = [
      [10,403,248,307], [1424,307,1661,406],
      [6,467,834,859], [834,859,1665,469]
    ]
    this.bars = new Path2D()
    this.bars.rect(0,0,1672,941)
    for (const [x,y,u,v] of this.rails.slice(2)) {
      for(const [low,high] of [[-8,12],[43,61]]) {
        this.bars.moveTo(x,y+low)
        this.bars.lineTo(u,v+low)
        this.bars.lineTo(u,v+high)
        this.bars.lineTo(x,y+high)
        this.bars.closePath()
      }
    }
    this.posts = new Path2D()
    this.posts.rect(0,0,1672,941)
    for (const [x,y,w,h] of [
      [15,405,34,65],[140,359,17,80],[199,328,16,82],
      [1456,327,16,84],[1515,354,19,87],[1624,405,34,65],
      [22,470,23],[139,526,22],[260,580,21],[409,649,22],[568,727,26],[694,788,24],[807,841,57],
      [972,789,23],[1120,715,22],[1259,655,23],[1398,591,23],[1533,531,22],[1626,472,22]
    ]) this.posts.rect(x,y,w,h ?? 121)
  }

  clipDeck(ctx) {
    ctx.clip(this.deck)
    ctx.clip(this.bars,'evenodd')
    ctx.clip(this.posts,'evenodd')
  }
}
