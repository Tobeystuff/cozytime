'use strict'

class TowerLights extends FixtureLights {
  constructor(canvas, glass, invalidate) {
    super(canvas, invalidate)
    this.glass = glass
    this.desk = this.makeSwitch('Desk lamp', 513,274,74,68)
    this.lantern = this.makeSwitch('Hanging lantern', 594,200,65,88)
    this.kitchen = this.makeSwitch('Kitchen light', 1291,307,64,78)

    // Reflections are on the glass, underneath the moving droplets.
    this.reflections = [
      [this.desk,514,289,59,'#ffab5199'], [this.desk,516,288,29,'#ff973490'],
      [this.lantern,594,204,67,'#ff944972'], [this.kitchen,1295,312,80,'#f8934054']
    ].map(([light,x,y,r,color]) => ({
      light, x:x-r, y:y-r, image:lightMap(r, [[0,color],[1,'#ff914700']])
    }))

    // Grade the lit wood, metal and paper independently of the view outside.
    this.room = new Path2D('M247 231 L846 12 1424 230 V552 L835 840 247 552 Z')
    this.room.addPath(glass)
    this.ambient = lightMap(360, [[0,'#121d40d9'],[.57,'#131d40ab'],[1,'#19214000']])
    const cool = lightMap(200, [[0,'#595f99'],[.38,'#7782bbed'],[.71,'#8387bb7a'],[1,'#b4bff000']])
    const shade = lightMap(128, [[0,'#565e94'],[.36,'#5d6a9ec0'],[1,'#6774a000']])
    this.shadows = [
      [this.desk,cool,270,240,469,292],
      [this.desk,shade,397,234,203,148],
      [this.lantern,cool,481,71,250,284],
      [this.lantern,shade,532,125,124,165],
      [this.lantern,cool,477,232,344,236],
      [this.kitchen,cool,1057,194,449,384],
      [this.kitchen,shade,1171,221,248,205]
    ]
  }

  // The original lamp has a baked beam just below its rim. Keep the actual
  // valley pixels from behind the desk for when the reflector goes dark.
  capturePane(ctx) {
    this.pane = document.createElement('canvas')
    this.pane.width = 46
    this.pane.height = 30
    this.pane.getContext('2d').drawImage(ctx.canvas,-492,-276)
    this.beam = new Path2D('M494 290 L533 277 536 278 536 292 505 304 497 298 Z')
    this.rim = new Path2D('M495 290 L533 276 534 279 524 286 513 291 504 292 495 292 Z')
    this.reflector = new Path2D('M499 290 L531 278 525 282 506 290 Z')
  }

  draw(ctx) {
    ctx.save()
    ctx.clip(this.glass)
    for (const {light,x,y,image} of this.reflections) {
      ctx.globalAlpha = light.level
      ctx.drawImage(image,x,y)
    }
    ctx.restore()
    if (this.fixtures.every(light => light.level === 1)) return

    ctx.save()
    ctx.clip(this.room,'evenodd')
    ctx.globalCompositeOperation = 'multiply'
    for (const [light,map,x,y,w,h] of this.shadows) {
      if (light.level === 1) continue
      ctx.globalAlpha = 1-light.level
      ctx.drawImage(map,x,y,w,h)
    }
    const dim = 1-(this.desk.level+this.lantern.level+this.kitchen.level)/3
    ctx.globalCompositeOperation = 'source-over'
    ctx.globalAlpha = .68*dim
    ctx.drawImage(this.ambient,84,20,1504,978)
    ctx.restore()

    ctx.save()
    if (this.desk.level < 1) {
      ctx.globalAlpha = 1-this.desk.level
      ctx.save()
      ctx.clip(this.beam)
      ctx.drawImage(this.pane,492,276)
      ctx.restore()
      // The unlit reflector sits inside the sloped lip of the shade.
      ctx.fillStyle = '#171624'
      ctx.fill(this.rim)
      ctx.fillStyle = '#635463'
      ctx.fill(this.reflector)
      ctx.fillStyle = '#99838a'
      ctx.fillRect(512,286,5,2)
    }
    this.unlitGlass(ctx,this.lantern,579,187,30,32)
    this.unlitGlass(ctx,this.kitchen,1279,299,23,26)
    ctx.restore()
  }

  unlitGlass(ctx,light,x,y,w,h) {
    if (light.level === 1) return
    ctx.globalAlpha = 1-light.level
    const box = (u,v,width,height,color) => {
      ctx.fillStyle = color
      ctx.fillRect(x+u,y+v,width,height)
    }
    box(2,0,w-4,h,'#171722')
    box(0,4,w,h-8,'#191725')
    box(3,3,w-6,h-6,'#303044')
    box(2,5,2,h-12,'#423948')
    box(w-4,5,2,h-12,'#342c38')
    box(5,5,w-11,h-10,'#252434')
    box(4,5,2,h-13,'#5b5e78')
    box(6,5,3,5,'#777994')
    box(w-6,7,2,h-17,'#4e526c')
    box(6,h-7,w-12,5,'#17151f')
    box(Math.floor(w/2)-2,h-9,4,3,'#765047')
    box(2,h-3,w-4,2,'#382633')
  }
}
