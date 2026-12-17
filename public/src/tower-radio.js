'use strict'

const radioTrack = {file:'tower-radio', loopSeconds:30, trim:.82}

class TowerRadio {
  constructor(canvas, changed) {
    this.changed = changed
    this.button = document.createElement('button')
    this.button.className = 'fixture radio'
    this.button.type = 'button'
    this.button.setAttribute('aria-label','Radio')
    this.button.style.left = 606/canvas.width*100+'%'
    this.button.style.top = 304/canvas.height*100+'%'
    this.button.style.width = 92/canvas.width*100+'%'
    this.button.style.height = 72/canvas.height*100+'%'
    this.button.addEventListener('click', () => {
      this.set(!this.playing)
      changed()
    })
    this.set(false)
    canvas.parentElement.append(this.button)
    this.glow = lightMap(22, [[0,'#ffb239c0'],[.46,'#ff862738'],[1,'#ff5a0000']])
  }

  set(playing) {
    this.playing = playing
    this.button.setAttribute('aria-pressed',String(playing))
  }

  leave() {
    if (!this.playing) return
    this.set(false)
    this.changed()
  }

  draw(ctx) {
    if (!this.playing) return
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    ctx.drawImage(this.glow,571,298,44,28)
    ctx.fillStyle = '#ffae32'
    for (let i=9; i<24; i++) ctx.fillRect(562+2*i,300+2*Math.round(i*3/8),2,2)
    ctx.fillStyle = '#fff3b1'
    ctx.fillRect(592,310,3,7)
    ctx.restore()
  }
}

// One cell is two native pixels, like the pine tips in the tower windows.
// The 3:8 stair follows the desk without resampling the face or its trim.
function paintTowerRadio(ctx) {
  const palette = {
    '#':'#130d13', n:'#21121a', d:'#321920', m:'#472122', w:'#612d22',
    r:'#854022', s:'#a85b30', t:'#c47d3e', b:'#d99a54', a:'#eeba70',
    h:'#ffdc95', f:'#ffe6b4', k:'#332729', v:'#5d402f',
    o:'#df6c26', y:'#ffac38', j:'#ffdb6a', z:'#240d1580'
  }
  const stair = x => Math.round(x*3/8)
  const dot = (x,y,ink) => {
    ctx.fillStyle = palette[ink]
    ctx.fillRect(562+2*x,270+2*y,2,2)
  }
  ctx.save()
  // Contact shadow, walnut lid, and vented end of the case.
  for (let x=0; x<=44; x++) {
    const top = stair(Math.abs(x-11))-4
    const front = x<=33 ? stair(x) : 12-stair(x-33)
    for (let y=23+front; y<=26+front; y++) dot(x,y,'z')
    for (let y=top; y<=front; y++) {
      const grain = (x*17+y*7+3)%13
      const wood = x<12 ? 'rw' : x<26 ? 'wm' : 'md'
      dot(x,y,y===top ? '#' : wood[grain<5 ? 0 : 1])
    }
    if (x<=33) continue
    for (let y=0; y<=24; y++) {
      const edge = x===44 || y===0 || y===24
      const vent = x>=37 && x<=42 && y>=7 && y<=15 && x%2
      const shade = y>20 || x>41 ? 'n' : 'd'
      dot(x,front+y,edge ? '#' : vent ? 'n' : x===34 ? 'm' : shade)
    }
  }

  // Woven cloth, inset tuning glass and a row of ivory preset keys.
  const face = [
    '##################################',
    '#rstttssssrrrsrrrwwwrwwwmmwmwmwmd#',
    '#smwwwwmmmmmmmmmmmmmmmmdmddddddmd#',
    '#rmtbbbbbbbtttttstttttsstsssssrmn#',
    '#rmbsttttttttttttttttttsssssswrmd#',
    '#wmtaaaaaaababbababbabbbbttttsrmd#',
    '#wmbabbababbabbbtbbbbbtbtbtttswmd#',
    '#wmtbbaaabaababbbabbbbbttttstswmd#',
    '#wmbbabbbabbbbbbbbbtbtbttstttswmd#',
    '#wmtbbabbbbbbbtbbbbbbtbbttttsswmd#',
    '#rmbbabbbbtbbbbbtbbbtttmwmmwsswmd#',
    '#wmttbbbbtbbbbbbtbbtttttstsssrwmd#',
    '#wmsabbabbbbbbttbbttttstttsttswmd#',
    '#wm############################md#',
    '#wm#nnnnnvvvvvvvvvvvvvvvnnnnnn#md#',
    '#wm#nnnnntststsjststststnnnnnn#md#',
    '#wm#nnnnnmwmwmywwmwwmwwwknnnnn#md#',
    '#mm#nnnnnrrsssoosssrrrwvnnnnnn#md#',
    '#mm#nnnnnnnnmnnnnnnnnnnnnnnnnn#dd#',
    '#mm#nnnnnkmkmkmkmkmkmkmknnnnnn#dd#',
    '#mmrsssssthththtatatbtbttssssrmdd#',
    '#mwwrrrrrsbvbvbvtvtvtvtvrrrrrwmdd#',
    '#mmdmmmddmmdmddmdddddddmddddddndn#',
    '#dddnnnndnndddnnnndnnnnnnnnnnnnnn#',
    '##################################'
  ]
  for (const [y,row] of face.entries()) {
    for (let x=0; x<row.length; x++) dot(x,y+stair(x),row[x])
  }

  // Keep the knobs round on the pixel grid, with light from the desk lamp.
  const knob = ['.vvv.', 'vfht#', 'babs#', 'strw#', '.mm#.']
  for (const cx of [6,27]) {
    for (const [y,row] of knob.entries()) {
      for (let x=0; x<5; x++) {
        if (row[x]!=='.') dot(cx+x-2,stair(cx)+y+15,row[x])
      }
    }
  }
  ctx.restore()
}
