// The matte is drawn once in the reference illustration's coordinate space.
// Its alpha follows the ridge, then the closer pines, independently of the wood.
function towerLandscapeMask() {
  const mask = document.createElement('canvas')
  mask.width = 1672
  mask.height = 941
  const ctx = mask.getContext('2d')
  const fade = (start, end, value) => {
    const t = Math.max(0, Math.min(1, (value - start) / (end - start)))
    return t * t * (3 - 2 * t)
  }

  const skyline = [
    [0,112],[21,109],[74,127],[115,118],[149,128],[193,116],[233,104],
    [274,116],[359,130],[458,108],[512,119],[576,106],[693,133],
    [1062,130],[1128,105],[1181,119],[1217,111],[1275,126],[1316,116],
    [1390,84],[1420,73],[1471,43],[1507,55],[1558,87],[1620,109],[1672,121]
  ]
  // Foreground evergreens. Each crown widens in tiers of hanging branches.
  const pines = [
    [56,207,130],[104,193,166],[150,187,154],[188,170,174],[57,268,125],
    [1504,185,156],[1540,192,132],[1586,205,158],[1653,200,125],[1585,238,140],
    [92,672,239],[195,809,120],[1492,780,150],[1592,668,226]
  ]
  // Sample at the artwork's two-pixel scale, then trace the roof at full
  // resolution to keep the brighter sky from outlining the timber.
  const terrain = document.createElement('canvas')
  terrain.width = mask.width / 2
  terrain.height = Math.ceil(mask.height / 2)
  const pen = terrain.getContext('2d')
  const pixels = pen.createImageData(terrain.width, terrain.height)
  let segment = 1
  for (let x = 0; x < mask.width; x += 2) {
    while (x > skyline[segment][0]) segment++
    const [x0,y0] = skyline[segment-1], [x1,y1] = skyline[segment]
    const ridge = y0 + (y1-y0)*(x-x0)/(x1-x0) + 2*Math.sin(x*1.3)
    const side = Math.min(x, mask.width-x)
    const floor = 626 + .52*side + 9*Math.sin(x*.027)
    const belowDeck = fade(166,246,side)
    const nearby = pines.filter(([cx,,height]) => Math.abs(cx-x) < height*.32)
    for (let y = 0; y < mask.height; y += 2) {
      // The sky recedes behind the peaks. The valley fades sooner than
      // the near forest, so the perimeter breaks along the tree line.
      const sky = .72*fade(0, ridge+10, y)
      const mountain = fade(ridge-3,ridge+5,y) * (.8+.2*fade(ridge, ridge+65,y))
      const distance = Math.max(sky, mountain) * fade(12,245,side)
      const woods = fade(158,325,y) * fade(0,165,side)
      const ground = Math.max(belowDeck, fade(floor+132, floor-26, y))
      let alpha = Math.max(distance, woods) * ground
      for (const [cx,top,height] of nearby) {
        const d = y-top
        if (d<0 || d>height) continue
        const tier = (d%22)/22
        const spread = 2 + d*(.15+.15*tier) + 2*Math.sin(y*2.7+x*.25)
        const branch = fade(spread+3,spread-2,Math.abs(x-cx))
        alpha = Math.max(alpha, branch*fade(0,45,side)*fade(height,height*.58,d))
      }
      pixels.data[4*((y/2)*terrain.width + x/2)+3] = 255*alpha
    }
  }
  pen.putImageData(pixels,0,0)
  ctx.drawImage(terrain,0,0,mask.width,terrain.height*2)

  // Keep the roof, flue, deck and rails out of the landscape fade.
  const tower = new Path2D([
    'M248 231 L846 12.5 L898 32 V16 Q898 10 913 10 Q929 10 929 16 V42',
    'L1424 230 V299 L1662 400 V427 L1667 462 V598 L1630 626 L1546 661',
    'L1414 720 L266 720 L20 602 L5 594 V460 L10 396 L248 298 Z'
  ].join(' '))
  ctx.fill(tower)
  return 'url(' + mask.toDataURL() + ')'
}
