'use strict'

// All timings use the cabin clock, which pauses with the scene.
class CabinCompanion {
  constructor(canvas, preferences, motion, onPet) {
    this.canvas=canvas
    this.onPet=onPet
    this.preferences=preferences
    this.motion=motion
    this.discovered=preferences.discovered('cat')
    this.duration=1.24
    this.elapsed=this.duration
    this.sleep=new Image()
    this.sleep.src='assets/cabin/sleeping-cat.png'
  }

  async load() {
    await this.sleep.decode()
    if(this.discovered) return this.enablePetting()
    this.flight=this.flyingPose()
    const chest=document.createElement('button')
    chest.type='button'
    chest.className='fixture'
    chest.setAttribute('aria-label','Open chest')
    chest.style.left=1056/1536*100+'%'
    chest.style.top=(488+54)/866*100+'%'
    chest.style.width=116/1536*100+'%'
    chest.style.height=95/866*100+'%'
    chest.addEventListener('click',()=>{
      if(this.discovered) return
      this.discovered=true
      chest.remove()
      this.preferences.discover('cat')
      this.elapsed=0
      this.motion.animateFor(1400)
    },{once:true})
    this.canvas.parentElement.append(chest)
  }

  enablePetting() {
    const cat=document.createElement('button')
    cat.type='button'
    cat.className='fixture'
    cat.setAttribute('aria-label','Pet sleeping cat')
    cat.style.left=514/1536*100+'%'
    cat.style.top=(540+54)/866*100+'%'
    cat.style.width=100/1536*100+'%'
    cat.style.height=54/866*100+'%'
    cat.addEventListener('click',this.onPet)
    this.canvas.parentElement.append(cat)
    this.petButton=cat
  }

  // A stretched, paws-first jumping pose. Reuse the ginger cat's face,
  // then open its eyes for the brief moment it is airborne.
  flyingPose() {
    const pose=document.createElement('canvas')
    pose.width=148
    pose.height=70
    let pen=pose.getContext('2d')
    pen.imageSmoothingEnabled=false
    const palette={
      '#':'#210f1b',d:'#57201c',r:'#8e3011',b:'#b64009',o:'#ed6711',
      g:'#ffa037',h:'#ffcb6a',s:'#b87c8b',p:'#f4c5b9',w:'#ffebcd'
    }
    function stamp(x,y,rows) {
      rows.forEach((row,j)=>{
        for(let i=0;i<row.length;i++) if(palette[row[i]]) {
          pen.fillStyle=palette[row[i]]
          pen.fillRect(x+2*i,y+2*j,2,2)
        }
      })
    }
    stamp(84,0,[
      '                        ####',
      '                       #wwwp#',
      '                      #wwwps#',
      '                     #wwpps#',
      '                    #ggwps#',
      '                   #ogobd#',
      '                  #boobr#',
      '                 #gbbbr#',
      '               ##ggobr#',
      '             ##oggobr#',
      '          ###obboobr#',
      '       ###ggobbbbrd#',
      '      #ggggoobrrd##',
      '     #ggoobrrdd##',
      '     #rrrdd###'
    ])
    stamp(40,18,[
      '        #####################',
      '     ###ggghhgggbggggbgggbggg##',
      '    #gghhhgoboggbboggbbogbbogggo##',
      '   #oggggggobboobbooobboobbooogggg######',
      '  #oggggoooobboobbooooooobboooooggggoopp##',
      ' #ooggggoooobooboooooooooooooooobboooswwpp#',
      ' #oooggoooooooooooooooooooooooobbbrrdsppps#',
      ' #oboooooooooooooooooobboooooobrrdddd#####',
      ' #booooooobbbooooooooobbbbbbbbrd#',
      ' #bbbbbbbbbboooobbbbbbbbbbbrrrd#',
      ' #rbbbbbbbbbbbbbrrrrbbrrrbbooor#',
      ' #ppwwpppbbbbrrrrrrrrrrrbbooggo##',
      ' #wwwwwwwwpppsssssssrrrddbooooobb##',
      ' #ppwwwwwwwwwwwwpppppssd##bbbooogoo##',
      '  #pspppppppppppppssss#   #rrbbboobpp#',
      '   #sdssssssssssddd###     #drrbbopwwp#',
      '    ###############         ##drrspwwp#',
      '                              ###dppps#',
      '                                 #####'
    ])
    stamp(0,40,[
      '     ######',
      '    #wwwppp##########',
      '   #wwpppgggooooggggo#####',
      '   #spppboobbbboooooobbbbb#',
      '    #sssrbbrrrrrrrrdddddd#',
      '     #########ddddd#####',
      '           ###gggooooogwwppp#',
      '        ###oogggooobppwwwwps#',
      '     ###ogggobbbppwwwwpppss#',
      '  ###pwoooobppwwwwppppssd##',
      ' #wwwppboppwwppppssd####',
      '#wwwppspppppssd####',
      '#psppssssd####',
      ' #sss#####',
      '  ###'
    ])
    pen.save()
    pen.translate(116,6)
    pen.scale(-1,1)
    pen.clip(new Path2D('M54 1 H95 V32 L89 38 L76 42 L61 38 L52 32 L52 20 L56 13 Z'))
    pen.drawImage(this.sleep,0,0)
    pen.restore()
    stamp(29,28,['###    ###','#w##   #w##','####   ####','###    ###'])
    this.peek=document.createElement('canvas')
    this.peek.width=42
    this.peek.height=54
    pen=this.peek.getContext('2d')
    stamp(0,31,[
      '    ##brrrrrrbb##',
      '   #boogpppppgobb#',
      '  #booowwwwwwwoobb#',
      ' #boobpwwwwwwwpboob#',
      ' #bobbgpwwwwppgbbob#',
      ' #bobbrspppppsrbbob#',
      ' #pppbrsspppssrbbpp#',
      '#pwwwpsrsspssrsppwwp#',
      '#wpwwpsrrssrrrspwwpw#',
      '#pspps#rrrrrrr#pspps#',
      ' ####  #######  ####'
    ])
    pen.clip(new Path2D('M0 0 H42 V29 L39 34 L30 41 H11 L0 34 Z'))
    pen.drawImage(pose,21,4,42,44,0,0,42,44)
    return pose
  }

  // The brass-edged lid rotates about the far rail. Its underside is
  // drawn in the same isometric axes as the front and sides of the chest.
  lid(ctx,open) {
    if(open<=0) return
    ctx.save()
    const ink='#170d19'
    const poly=(color,...points)=>{
      ctx.fillStyle=color
      ctx.beginPath()
      for(let i=0;i<points.length;i+=2)
        ctx.lineTo(Math.round(points[i]/2)*2,Math.round(points[i+1]/2)*2)
      ctx.closePath()
      ctx.fill()
    }
    ctx.globalAlpha=Math.min(1,open*5)
    poly(ink,997,451,1035,436,1114,467,1114,487,1075,503,997,472)
    poly('#502319',1000,452,1035,439,1110,469,1110,484,1036,454,1000,469)
    poly('#9c4723',1000,452,1035,439,1035,442,1000,456)
    poly('#381722',1001,461,1036,447,1036,450,1001,464)
    poly('#833c20',999,470,1036,454,1111,484,1075,500)
    poly('#2a111b',1006,470,1036,458,1104,484,1075,496)
    poly('#0f0915',1009,472,1036,466,1098,486,1075,496)
    poly('#e28739',999,468,1075,498,1075,502,999,472)
    poly('#ac5228',1075,498,1113,482,1113,486,1075,502)
    const angle=open*1.67
    const x=1036-38*Math.cos(angle)
    const y=454+16*Math.cos(angle)-48*Math.sin(angle)
    poly(ink,1034,455,x-2,y-13,x+15,y-20,x+82,y+6,1114,486)
    poly('#77311f',x,y-12,x+15,y-18,x+82,y+9,x+76,y+18)
    poly('#e28739',x,y-12,x+14,y-17,x+80,y+9,x+75,y+13)
    poly('#50201c',x,y-11,x+76,y+18,1112,484,1036,454)
    poly('#2b1119',x+5,y-6,x+70,y+20,1106,479,1042,454)
    for (const v of [.33,.68]) {
      const u=x+(1036-x)*v
      const z=y-6+(460-y)*v
      poly('#190e19',u+6,z,u+70,z+26,u+70,z+28,u+6,z+2)
    }
    for(const a of [0,70]) {
      ctx.save()
      ctx.translate(0,a*.4)
      poly('#a34c22',x+a,y-12,x+a+6,y-10,1042+a,456,1036+a,454)
      poly('#e68736',x+a,y-12,x+a+2,y-11,1038+a,455,1036+a,454)
      ctx.fillStyle='#ffbf5b'
      ctx.fillRect(Math.round(x+a+1),Math.round(y-7),3,3)
      ctx.restore()
    }
    poly('#b56026',x,y-12,x+76,y+18,x+76,y+21,x,y-9)
    poly('#311523',x+31,y+4,x+31,y-6,x+42,y-2,x+42,y+9)
    poly('#a78277',x+33,y+1,x+33,y-4,x+40,y-1,x+40,y+5)
    ctx.restore()
  }

  draw(ctx,dt,time) {
    if(!this.discovered) return
    const t=this.elapsed=this.motion.reduced ? this.duration : Math.min(this.duration,this.elapsed+dt)
    if(t===this.duration && !this.petButton) this.enablePetting()
    ctx.save()
    if(t<this.duration) {
      const open=Math.min(1,t/.24,Math.max(0,(.88-t)/.26))
      this.lid(ctx,Math.sin(open*Math.PI/2))
    }
    if(t>=.22 && t<.4) {
      const v=(t-.22)/.18
      ctx.save()
      ctx.clip(new Path2D('M990 380 H1120 V480 L1074 498 L999 468 Z'))
      const y=Math.round(482-51*(1-(1-v)**3)+4*v**8)
      ctx.translate(1055,y)
      ctx.drawImage(this.peek,-21,0)
      ctx.restore()
    } else if(t>=.4 && t<.96) {
      const v=(t-.4)/.56
      const arc=4*v*(1-v)
      const x=1056-542*v
      const y=454+85*v-205*arc
      const stretch=.66+.34*Math.min(1,v*6,(1-v)*7)
      ctx.translate(Math.round(x),Math.round(y))
      ctx.rotate(.60-1.42*v)
      ctx.scale(stretch,1)
      ctx.drawImage(this.flight,-63,-35)
    } else if(t>=.96) {
      const land=(t-.96)/.28
      const squash=.23*Math.sin(land*Math.PI*2)*Math.exp(-land*2.7)
      const breath=this.motion.reduced || t<this.duration ? 0 : Math.round(Math.sin(time*1.64)*.86)
      const w=Math.round(100*(1+squash*.6))
      const h=Math.round(54*(1-squash))+breath
      ctx.fillStyle='#270c1b96'
      ctx.beginPath()
      ctx.ellipse(512,553,53,16,0,0,Math.PI*2)
      ctx.fill()
      ctx.drawImage(this.sleep,514-Math.round(w/2),567-h,w,h)
    }
    ctx.restore()
  }
}
