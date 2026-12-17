'use strict'

// Complete the two edges where the original concept ends. Coordinates here
// use the same origin as the cabin sprites. Keep the 54px sky margin above it.
function drawSurroundings(ctx) {
  const source = document.createElement('canvas')
  source.width = 1536
  source.height = 686
  source.getContext('2d').drawImage(ctx.canvas, 0, -54)
  const tile = (sx, sy, width, height, x, y) => {
    ctx.drawImage(source, sx, sy, width, height, x, y, width, height)
  }
  let seed = 49
  function random(limit) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor(seed / 4294967296 * limit)
  }
  function block(x, y, w, h, color) {
    ctx.fillStyle = color
    ctx.fillRect(x, y, w, h)
  }

  // Carry the treetops upward, narrowing into the night sky.
  block(0,-54,1536,54,'#0b1021')
  for (let x=0; x<1536; x+=3) {
    const pine = x>=997 && x<1045
    const rise = pine ? 36-Math.abs(x-1019)*1.6 : 19+random(6)
    for (let d=3;d<=45;d+=3) {
      ctx.globalAlpha=Math.max(0,Math.min(1,(rise+random(5)-d)/19))
      tile(x,0,3,3,x,-d)
    }
  }
  ctx.globalAlpha=1
  for (let d=0;d<32;d+=2) {
    const spread=d>22 ? 2 : d>15 ? 5 : d>11 ? 9 : 12
    block(1019-spread,-d,spread*2,2,'#040c1b')
  }

  // Ground beneath the platform, with the original cool shadows at its edges.
  const shadow=ctx.createRadialGradient(765,685,30,765,685,724)
  shadow.addColorStop(0,'#030915')
  shadow.addColorStop(.68,'#060c1c')
  shadow.addColorStop(1,'#111628')
  ctx.save()
  ctx.translate(0,549)
  ctx.scale(1,.2)
  block(0,685,1536,625,shadow)
  ctx.restore()
  for (let x=0;x<1536;x+=3) {
    if (x>=504 && x<1134) continue
    const depth = 14 + random(11)
    for (let d=0;d<depth;d+=3) {
      ctx.globalAlpha = 1-d/depth
      tile(x,683-d,3,3,x,686+d)
    }
  }
  ctx.globalAlpha=1

  // Reuse the grain and end cuts of the left rim, following the two
  // isometric axes to their intersection at the front corner.
  const corner=734
  for (let x=470;x<958;x+=2) {
    const left=x<corner
    const dist=Math.abs(corner-x)
    const edge=743-2*Math.round(dist*.19)
    const foot=edge+44
    if (foot<=686) continue
    const start=Math.max(686,edge)
    // Row 686 in the concept is a horizontal UI shadow. Replace it, carrying
    // each board's grain along its isometric axis in staggered strips.
    for (let y=686; y<edge; y+=2) {
      const u=x-Math.floor((y-686)*2.46)
      const grain = 2*random(4)
      const sourceX=Math.max(585,u-2-Math.round(grain*2.45))
      tile(sourceX,684-grain,2,Math.min(2,edge-y),x,y)
      if (Math.abs(u-633)<3 || Math.abs(u-702)<3 || Math.abs(u-812)<3)
        block(x,y,2,2,'#49191da6')
      if (u>727 && u<738) block(x,y,2,2,'#5520186b')
    }
    const tx=left?496-(dist%88):406+(dist%88)
    const ty=Math.round(453+.39*tx)
    tile(tx, ty+start-edge, 2,foot-start,x,start)
    if (edge>=686) {
      block(x,edge,2,2,left?'#703020':'#a34f2c')
      block(x,edge+2,2,2,'#28101a')
    }
    if (!left) block(x,start,2,foot-start,'#07071944')
    block(x,Math.max(start,foot-10),2,Math.min(10,foot-start),'#080e20aa')
    if (dist%34 < 2) block(x,start,2,foot-start,'#080614aa')
    block(x,foot-3,2,3,'#050813')
  }
  // Continue the platform posts behind the stairs in the shade.
  for(let x=949;x<1014;x++) {
    const bottom=704+Math.floor((x-955)*.36)
    for(let y=686;y<bottom;y+=4) {
      tile(Math.min(x,978),681-((y-686)%12),1,Math.min(4,bottom-y),x,y)
    }
    block(x,686,1,bottom-686,'#04051564')
    block(x,bottom-4,1,5,'#030612')
  }

  // Draw the entire last tread and riser from the course above. The
  // sampling follows the grain, right through the old canvas boundary.
  for(let x=1000;x<1125;x++) {
    const sx=x-5*Math.round((x-1051)*.08)-5
    const sourceLip=1066-Math.round(sx*.4)
    const lip=1107-Math.round(x*.4)
    const back=Math.min(18,Math.max(0,Math.floor((1124-x)*.82)))
    tile(sx,sourceLip-back,1,back+20,x,lip-back)
    block(x,lip-back,1,back+20,'#170e1b31')
    block(x,lip+16,1,5,'#07071591')
    block(x,lip+20,1,3,'#030612')
  }

  // Timber stringer leading from the square post to the last step.
  for(let y=663;y<722;y++) {
    const left=979+Math.round((y-663)*.36)
    const row=Math.floor((y-663)*.31)
    const sy=664+row
    const sx=980+Math.round(row*.36)
    block(left-3,y,25,1,'#0c0914')
    tile(sx,sy,18,1,left,y)
    block(left,y,18,1,'rgba(19,13,27,'+((y-651)/255)+')')
    if(y>717) block(left-2,y,25,1,'#0b0815')
  }

  // Small patches of evergreen ground cover break up the shadow at the base.
  for (let i=0;i<620;i++) {
    const x=339+random(875)
    const y=779-Math.round(Math.abs(x-738)*.30)+random(40)
    if(y<686 || y>799 || (x>957 && x<1125 && y<734-(x-1013)*.4)) continue
    const shade=random(4)
    const colors=['#070d1a','#0d1924','#0a2128','#132e32','#1c423e','#2f5441']
    block(x,y,8,4,colors[shade])
    block(x+3,y-3,4,4,colors[shade+1])
    if (random(4)===1) block(x,y-5,3,4,colors[shade+2])
  }
  const fade=ctx.createLinearGradient(0,772,0,812)
  fade.addColorStop(0,'#11162800')
  fade.addColorStop(1,'#111628')
  block(0,772,1536,40,fade)
}
