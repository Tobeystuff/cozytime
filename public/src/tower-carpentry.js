'use strict'

// The far rails continue the visible rails on the two outer balconies.
// Draw in the valley pass so the glass reflections and furniture occlude them.
function paintRearRails(ctx) {
  ctx.save()
  function board(x,y,w,h,color) {
    ctx.fillStyle = color
    ctx.fillRect(x,y,w,h)
  }
  for (const [left,right,slope,origin,posts] of [
    [398,721,-.396,402,[443,562,680]],
    [1048,1274,.405,-270,[1068,1185]]
  ]) {
    const rail = x => Math.round(origin + x*slope)
    for (const x of posts) {
      const y = rail(x)+3
      board(x,y,13,116,'#15141e')
      board(x+2,y,9,114,'#30232a')
      board(x+2,y,3,111,'#50363a')
      board(x+5,y+22,2,20,'#402c34')
    }
    for (let x=left; x<right; x++) {
      const y = rail(x)
      board(x,y+51,1,13,'#121520')
      board(x,y+52,1,9,'#362831')
      board(x,y+52,1,2,'#67423c')
      board(x,y,1,17,'#12131c')
      board(x,y+1,1,13,'#483038')
      board(x,y+1,1,4,'#805249')
      board(x,y+5,1,1,'#5e3d3c')
      board(x,y+12,1,2,'#30222a')
      if (x%35<6) board(x,y+7,1,2,'#3c2931')
    }
    for (const x of posts) board(x+5,rail(x)+8,2,2,'#977275')
  }
  ctx.restore()
}

// Rebuild the surfaces hidden behind the near wall frames at native scale.
// The room ends at the low timber sills. The walkway and door stay intact.
function paintTowerCutaway(ctx) {
  ctx.save()
  // Preserve all visible desk and sink details in front of the rebuilt panels.
  const source = document.createElement('canvas')
  source.width = 1160
  source.height = 220
  source.getContext('2d').drawImage(ctx.canvas,-250,-350)
  function preserve(...points) {
    ctx.save()
    path(points)
    ctx.clip()
    ctx.drawImage(source,250,350)
    ctx.restore()
  }
  let seed = 629
  const rand = n => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0
    return Math.floor(seed/4294967296*n)
  }
  const rect = (color,x,y,w,h) => {
    ctx.fillStyle=color
    ctx.fillRect(x,y,w,h)
  }
  const path = points => {
    ctx.beginPath()
    for (let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1])
    ctx.closePath()
  }
  const poly = (color,...points) => {
    path(points)
    ctx.fillStyle=color
    ctx.fill()
  }
  function line(color,width,...points) {
    ctx.beginPath()
    for (let i=0;i<points.length;i+=2) ctx.lineTo(points[i],points[i+1])
    if(points.length>4) ctx.closePath()
    ctx.lineWidth=width
    ctx.strokeStyle=color
    ctx.stroke()
  }
  function grain(x,y,w,h,count) {
    for(let i=0;i<count;i++) rect(rand(2)?'#ffbb6912':'#180e2021',x+rand(w),y+rand(h),1+rand(5),1+rand(3))
  }
  function gradient(x,y,x1,y1,...colors) {
    const g=ctx.createLinearGradient(x,y,x1,y1)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }

  // The floor is laid in the same two isometric directions as the rug.
  function floor(points,left,right) {
    ctx.save()
    path(points)
    ctx.clip()
    rect('#76402d',left,414,right-left,332)
    const shades=['#914d2c','#94502f','#995431','#884729','#9e5633','#88482e']
    const slope=.415
    for(let y=-60; y<660; y+=26) {
      for(let x=left-60+rand(70); x<right+80; x+=112) {
        const a=y+x*slope
        const b=a+112*slope
        const corners=[x,a,x+112,b,x+80,b+13.3,x-32,a+13.3]
        poly(shades[rand(shades.length)],...corners)
        line('#461e1cb8',1.8,...corners)
        line('#ffa54c80',1,x,a+1,x+110,b+1)
        for(let i=0;i<16;i++) {
          const u=rand(88), v=rand(29)
          const px=x+u-v, py=a+(u+v)*slope
          const length=3+rand(23)
          line(rand(2)?'#ffb76d23':'#371b2232',1+rand(2),px,py,px+length,py+length*slope)
        }
        rect('#33171880',x+2,Math.round(a+3),2,1)
      }
    }
    grain(left,435,right-left,308,3800)
    if(left<700) {
      rect(gradient(500,477,535,575,'#1b0e1ad9','#25101992','#431d181f','#ff8a2c17'),left,400,320,320)
      poly('#26152260',400,402,672,432,673,499,435,589)
      rect(gradient(496,507,556,513,'#190a1790','#1b0c1a00'),430,452,140,130)
    } else {
      rect(gradient(933,538,1052,720,'#481c1938','#48232c53','#39212c48'),left,396,550,370)
      poly('#20152c65',1131,432,1350,482,1337,604,1144,519,1108,495)

      rect(gradient(1179,485,1142,565,'#1c10198c','#291a2200'),1006,430,333,180)
    }
    ctx.restore()
  }

  floor([391,550,476,446,531,469,568,487,602,504,691,543,691,685,390,563],390,700)
  floor([855,602,916,577,918,577,1058,517,1154,473,1188,459,1338,488,1343,546,856,745],852,1350)

  // Reinstate the two chair feet where they meet the shadow of the desk.
  poly('#180e1290',551,469,591,482,637,506,599,522,543,481)
  poly('#180f13',550,453,558,455,554,486,543,483)
  poly('#59321e',551,458,555,457,551,483,546,482)
  poly('#180e12',592,472,604,475,608,518,599,520)
  poly('#64381c',594,473,601,476,605,516,600,517)
  line('#ae6333',1,595,477,601,514)

  // The writing desk, storage trunk and two-drawer filing cabinet.
  poly('#27161a',270,374,343,407,402,449,403,557,271,509)
  for(let x=272;x<344;x+=16) rect('#190f17',x,399,2,102)
  poly('#100b13',279,431,343,414,382,433,382,554,279,516)
  poly('#583721',282,452,322,467,322,530,282,511)
  poly('#3b241b',322,467,375,448,375,549,322,530)
  poly('#28181a',282,468,322,484,375,462,375,466,322,488,282,471)
  poly('#211816',281,430,330,414,368,430,368,461,322,478,281,461)
  poly('#56502d',283,431,329,417,365,431,322,446)
  poly('#413922',283,432,321,447,321,475,283,460)
  poly('#342e1e',323,448,366,432,366,459,323,475)
  line('#8d7036',1,322,448,322,470)
  for(const x of [287,309,346]) {
    const y=x===346?444:x===287?435:444
    rect('#271917',x,y,5,8)
    rect('#a17435',x+1,y+1,3,4)
  }
  grain(285,429,78,66,188)
  poly('#190e13',350,413,408,440,502,420,501,533,402,573,350,551)
  poly('#342731',354,420,402,444,402,570,354,550)
  poly(gradient(403,455,474,533,'#493338','#71504a','#42303b'),404,444,474,421,474,541,404,567)
  poly('#3b2119',474,455,500,440,499,532,474,542)
  poly('#754127',479,449,496,441,495,530,479,537)
  for (const y of [462,514,559]) {
    line('#301c23',2,404,y,473,y-26)
    line('#97654d',1,405,y+2,473,y-24)
  }
  for (const y of [481,529]) {
    poly('#2a1b1b',423,y,449,y-10,449,y-3,423,y+7)
    line('#b88a65',2,425,y+1,447,y-7)
    line('#e1b080',1,426,y+1,431,y-1)
    poly('#513531',427,y+10,447,y+2,447,y+9,427,y+17)
    line('#c59772',2,429,y+13,445,y+7)
  }
  grain(357,451,137,90,234)
  poly('#140d1290',351,413,501,424,501,460,429,485,351,453)
  poly('#180e12',273,379,434,443,502,416,502,444,435,468,273,402)
  poly(gradient(274,380,433,449,'#4d2119','#71351c','#8c4726'),275,381,435,444,435,465,275,400)
  poly('#4f2417',435,444,501,418,501,441,435,465)
  line('#b97038',2,275,382,434,445)
  line('#e39a51',1,437,445,501,419)
  poly('#a85829',272,378,281,374,441,436,501,414,500,417,435,444)
  poly('#512016',435,447,500,420,500,435,435,461)
  line('#ae5830',1,435,448,499,421)
  line('#4f241e',1,280,395,430,456)
  line('#8d4526',1,340,420,430,457)
  line('#bc7036',1,340,419,369,430)
  line('#f8ae55',1,298,388,434,443)
  grain(286,385,142,58,125)
  preserve(271,371,289,364,441,385,506,384,507,418,433,442,279,376)
  preserve(282,408,346,435,346,521,281,497)
  preserve(373,449,396,460,396,545,373,537)
  line('#321810',1,479,497,495,490)
  // Low brass drawer pulls and worn edges catch the lamp.
  line('#130e11',3,456,455,477,447)
  line('#d6995e',1.5,456,454,477,446)
  line('#47241d',2,480,489,499,482)
  line('#dc8134',1,496,451,496,525)
  line('#160f16',2,401,467,401,557)
  line('#774d42',1,404,468,404,557)
  line('#593837',2,463,459,463,545)
  line('#ab7660',1,465,457,465,543)
  for(const y of [486,533]) {
    rect('#3c1f1d',425,y-6,2,4)
    rect('#eab079',427,y-6,2,2)
  }
  grain(480,452,16,75,85)

  // Return panel, door fronts and the towel beneath the kitchen sink.
  poly('#180e16',1182,399,1235,391,1327,407,1399,382,1401,514,1304,564,1183,505)
  poly('#4c4029',1188,403,1251,414,1251,481,1188,455)
  poly('#4c3028',1255,402,1328,420,1328,487,1255,447)
  poly(gradient(1190,429,1253,530,'#655138','#48402b','#322924'),1188,430,1254,452,1254,533,1188,508)
  poly('#241a19',1193,437,1248,457,1248,524,1193,503)
  poly('#47412b',1195,440,1246,459,1246,522,1195,501)
  rect('#1c1016',1238,467,3,15)
  rect('#966035',1238,467,2,4)
  poly('#693d35',1204,415,1228,422,1227,475,1203,466)
  poly('#b2846a',1206,416,1226,423,1224,472,1204,465)
  for(const x of [1209,1215,1222]) line('#78504b',2,x,421,x-2,465)
  poly('#563a32',1256,412,1328,433,1328,561,1256,537)
  poly(gradient(1261,472,1324,475,'#6c4838','#875d49','#654536'),1260,432,1323,454,1323,547,1260,524)
  line('#9a6f59',2,1263,459,1263,523)
  line('#37211d',2,1266,459,1266,522)
  line('#2b171a',1,1319,479,1319,502)
  line('#8a6041',1,1266,460,1317,479)
  line('#301c1d',3,1264,454,1317,473)
  line('#c18d65',2,1267,451,1312,467)
  poly(gradient(1327,405,1392,513,'#42362b','#302c29','#20212a'),1328,418,1382,394,1382,521,1328,550)
  line('#a17541',2,1330,426,1330,545)
  poly('#24161a',1267,507,1304,493,1363,515,1363,549,1319,568,1267,543)
  poly('#43424b',1269,509,1320,529,1320,563,1269,542)
  poly('#302e36',1320,531,1360,515,1360,546,1320,564)
  poly(gradient(1274,513,1319,526,'#b67e50','#b67946','#834631'),1269,506,1304,494,1361,514,1320,529)
  line('#de9b5b',2,1271,507,1319,526)
  line('#291c22',2,1320,530,1354,518)
  poly('#a13c22',1269,515,1320,535,1360,520,1360,526,1320,541,1269,521)
  grain(1190,448,166,87,460)
  // Narrow counter lip continues behind the kettle.
  poly('#201319',1183,377,1327,442,1399,411,1399,382,1329,419,1183,364)
  poly('#8c6050',1185,365,1329,422,1329,438,1185,377)
  poly(gradient(1295,399,1399,386,'#e3a65b','#b47a3f','#84502e'),1283,400,1379,373,1400,387,1329,422)
  poly('#583730',1330,425,1399,393,1399,409,1330,438)
  line('#ffd079',2,1330,423,1398,391)
  line('#e0a268',2,1185,370,1328,424)
  line('#4a2a27',2,1325,427,1325,439)
  poly('#251919',1270,393,1311,383,1351,400,1314,413)
  line('#b9783f',1,1315,414,1351,401)
  grain(1275,392,121,34,226)
  preserve(1180,354,1398,355,1397,387,1385,383,1328,405,1309,410,1255,393,1255,414,1181,439)
  preserve(1332,435,1397,408,1397,508,1364,520,1362,510,1332,501)
  poly('#190f17',1254,404,1326,432,1326,478,1254,451)
  poly(gradient(1257,412,1270,459,'#492d28','#765042','#664137'),1256,408,1325,434,1325,475,1256,449)
  poly('#301e19',1273,429,1308,441,1308,451,1273,439)
  line('#d3955e',2,1274,431,1305,442)
  line('#aa7756',2,1275,437,1305,448)
  line('#9e7251',1,1256,447,1323,472)
  line('#977459',2,1269,514,1318,535)
  line('#311c22',2,1320,541,1359,526)
  line('#71442a',2,1320,529,1357,516)
  rect('#40282a',1283,516,8,7)
  rect('#b87951',1284,517,6,3)
  line('#7f5037',1,1268,528,1309,544)
  grain(1261,433,61,24,76)


  function sill(x0,y0,x1,y1) {
    const dy = (y1-y0)/(x1-x0)
    for(let x=x0;x<x1;x++) {
      const y = Math.round(y0+(x-x0)*dy)
      rect('#1a111c',x,y,1,35)
      rect('#5b3940',x,y+11,1,22)
      rect('#493039',x,y+14,1,17)
      if(x%68<27) rect('#774842',x,y+17,1,1)
      rect('#241723',x,y+31,1,2)
      rect('#815140',x,y+1,1,9)
      rect('#d89250',x,y+3,1,7)
      rect('#f1b66b',x,y+6,1,4)
      const light = Math.max(0,Math.min(1,(x-355)/200,(1340-x)/225))
      rect('rgba(48,22,32,'+(.5-.5*light)+')',x,y+1,1,30)
      if(!rand(3))rect('#29162241',x,y+rand(26)+2,2+rand(4),2)
      if(x%108===28){
        rect('#251828',x,y+20,5,4)
        rect('#8c6661',x,y+19,3,3)
      }
    }
  }
  sill(270,494,684,676)
  sill(856,731,1400,505)
  ctx.restore()
}
