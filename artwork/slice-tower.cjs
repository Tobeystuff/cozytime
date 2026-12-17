// Development only. Run with Node and pngjs, passing the 1672 x 941 reference PNG.
// Like the cabin atlas, use one owner per source pixel to avoid scaling seams.
const {PNG} = require('pngjs')
const fs = require('node:fs')
const path = require('node:path')
const out = path.resolve(__dirname, '../public')
const atlas = PNG.sync.read(fs.readFileSync(process.argv[2]))
const {width, height} = atlas
if (width !== 1672 || height !== 941) throw Error('Expected the original lookout illustration')
const names = ['sunset']
const ids = new Uint8Array(width*height)

function polygon(name, points) {
  if (!names.includes(name)) names.push(name)
  const id = names.indexOf(name)
  const ys = points.filter((_,i) => i%2)
  for (let y=Math.min(...ys); y<Math.max(...ys); y++) {
    const cuts = []
    for (let i=0, j=points.length-2; i<points.length; j=i,i+=2) {
      const x0=points[j], y0=points[j+1], x1=points[i], y1=points[i+1]
      if ((y0>y) !== (y1>y)) cuts.push(Math.round(x0+(y-y0)*(x1-x0)/(y1-y0)))
    }
    cuts.sort((a,b) => a-b)
    for (let i=0; i<cuts.length; i+=2) ids.fill(id, y*width+cuts[i], y*width+cuts[i+1])
  }
}

// From far to near. The last polygon owns any shared edges.
polygon('ranges',[0,112,21,109,74,127,115,118,149,128,193,116,233,104,274,116,
  359,130,458,108,512,119,576,106,693,133,1062,130,1128,105,1181,119,1217,111,
  1275,126,1316,116,1390,84,1420,73,1471,43,1507,55,1558,87,1620,109,1672,121,1672,941,0,941])
polygon('west-pines',[0,236,18,207,36,239,57,206,77,230,103,193,124,224,151,186,164,203,188,169,211,213,227,187,264,228,303,578,553,941,0,941])
polygon('east-pines',[1672,228,1653,199,1636,230,1616,215,1604,239,1586,205,1560,199,1552,223,1540,191,1520,215,1504,184,1475,195,1425,205,1360,640,1130,941,1672,941])
polygon('supports',[253,719,315,728,481,941,438,941,310,801,302,941,229,941])
polygon('supports',[1400,706,1337,722,1164,941,1214,941,1330,802,1353,941,1412,941])
polygon('supports',[271,941,472,825,571,849,548,941,510,941,518,855,359,941])
polygon('supports',[1318,941,1153,846,1060,856,1073,941,1117,941,1110,856,1252,941])
polygon('walkway',[6,456,259,384,1410,383,1666,456,1665,596,1647,605,1647,622,
  1561,656,1561,677,1538,670,1429,716,1429,731,1406,745,1383,735,884,941,
  777,941,210,707,190,713,167,703,167,684,35,615,8,594])
polygon('railings',[6,460,24,454,834,793,1648,451,1667,460,1667,485,1648,495,
  1647,621,1629,628,1629,596,857,922,857,941,816,941,816,924,24,598,24,612,7,600])
for (const [x,y,dx,dy] of [[11,397,243,-100],[12,451,243,-100],[1414,295,248,105],[1414,350,248,105]]) {
  polygon('railings',[x,y,x+dx,y+dy,x+dx,y+dy+16,x,y+16])
}
for (const [x,y] of [[12,404],[140,350],[202,326],[1459,327],[1514,352],[1580,379],[1640,406]]) {
  polygon('railings',[x,y,x+16,y,x+16,y+77,x,y+77])
}

polygon('lookout',[247,230,847,11,1425,228,1425,538,836,841,247,530])
polygon('library',[745,89,807,64,866,56,885,81,875,268,868,355,746,406])
polygon('ranger-desk',[280,415,284,376,416,330,412,296,499,247,517,246,534,288,
  459,329,604,280,647,287,652,316,707,338,707,451,663,476,654,516,527,547,445,575,281,533])
polygon('bunk',[977,329,1062,291,1199,340,1223,441,1153,484,1098,465,1088,443,
  993,423,977,415])
polygon('kitchen',[1183,367,1259,342,1260,253,1272,250,1275,225,1293,222,1369,251,
  1389,274,1387,530,1249,563,1182,493])
polygon('stove',[861,263,871,245,896,247,898,16,902,12,914,10,925,12,929,16,929,251,988,263,
  986,283,976,293,973,387,959,408,947,405,943,384,877,377,870,393,860,392,858,361])
polygon('cutaway',[247,372,690,558,688,476,715,464,862,524,862,607,1401,386,1425,400,
  1425,538,833,841,247,530])

// Open the panoramic views around the lamp, book spines and framed print.
// Glass is drawn behind these openings by the scene renderer.
const panes = [
  [402,218,464,196,464,274,428,297,424,294,414,302,415,315,419,317,420,340,402,346],
  [429,312,464,287,464,319,431,332],
  [484,188,545,167,545,289,536,292,534,272,525,262,517,261,513,249,505,245,496,248,494,258,484,264],
  [485,276,497,268,493,280,493,291,499,298,506,303,485,310],
  [610,144,637,134,637,256,610,266,610,233,611,188,610,174],
  [655,126,716,105,716,224,655,247],
  [1052,135,1119,159,1119,280,1108,276,1105,261,1091,255,1080,244,1060,235,1052,235],
  [1140,168,1204,192,1204,311,1172,299,1162,289,1140,285],
  [1234,204,1267,216,1267,249,1255,254,1255,263,1267,269,1267,319,1254,318,1234,323]
]
for (const points of panes) polygon('glass',points)

// The iron door surrounds a separate fire sprite. The metal rim and grate
// stay on the cold stove, so removing the sprite leaves no burning pixels.
polygon('fire',[881,310,886,305,893,303,918,305,936,310,944,316,946,320,
  945,351,881,345])

const layers = []
function exportLayer(name, left, top, png) {
  fs.writeFileSync(path.join(out,'assets/tower',name+'.png'),PNG.sync.write(png))
  layers.push([name,left,top])
}

// Store the stove's reflected light as an additive pass. At full strength the
// sum is the source colour, preserving all the grain and textile highlights.
const light = new PNG({width:540,height:430})
for (let i=0; i<ids.length; i++) {
  if (!['lookout','library','bunk','stove'].includes(names[ids[i]])) continue
  const x = i%width, y = Math.floor(i/width)
  if (x<632 || x>=1172 || y<152 || y>=582) continue
  const pool = (cx,cy,w,h) => Math.max(0,1-((x-cx)/w)**2-((y-cy)/h)**2)**2
  const rim = x>=878 && x<=949 && y>=300 && y<=358
  const strength = Math.max(.45*pool(905,326,204,169),.61*pool(890,423,253,155))
  if (!strength) continue
  const j = ((y-152)*540 + x-632)*4
  for (const [c,weight] of [1, .83, .36].entries()) {
    const k = 4*i+c
    const reflected = Math.round(Math.max(0,atlas.data[k]-17)*strength*weight)
    const amount = rim ? Math.max(reflected, atlas.data[k]-[55,39,35][c]) : reflected
    atlas.data[k] -= amount
    light.data[j+c] = amount
  }
  light.data[j+3] = 255
}

// Continue the door stile and the straight length of the stovepipe from
// matching strips of the atlas. The beam rises 6 pixels per 16 across.
function material(x,y) {
  if (x>=709 && x<732 && y>=652 && y<710) {
    // Feather the grain into the untouched stile above and below the latch.
    const mix = Math.min(1,(y-652)/12,(710-y)/13,(732-x)/4,(x-709)/3)
    const i = 4*(y*width+x)
    const wood = i-4*width*52
    let rgb = 0
    for (let c=0; c<3; c++) {
      rgb = rgb*256 + Math.round(atlas.data[i+c]*(1-mix)+atlas.data[wood+c]*mix)
    }
    return rgb*256+255
  }
  if (x>=885 && x<=931 && y>=9 && y<61) {
    if (x>=898 && x<=928 && y>=16) y+=63
    else if (y<20) x+=50
    else if (x<898) { x-=16; y-=6 }
    else { x+=16; y+=6 }
  }
  return atlas.data.readUInt32BE(4*(y*width+x))
}

for (const [id,name] of names.entries()) {
  if (name==='glass') continue
  let left=width, top=height, right=0, bottom=0
  for (let i=0; i<ids.length; i++) if (ids[i]===id) {
    const x=i%width, y=Math.floor(i/width)
    left=Math.min(x,left)
    right=Math.max(x,right)
    top=Math.min(y,top)
    bottom=Math.max(y,bottom)
  }
  const png = new PNG({width:right-left+1,height:bottom-top+1})
  for (let y=top; y<=bottom; y++) for (let x=left; x<=right; x++) {
    const i=y*width+x
    if (ids[i]===id) png.data.writeUInt32BE(material(x,y),4*((y-top)*png.width+x-left))
  }
  exportLayer(name,left,top,png)
}
exportLayer('stove-light',632,152,light)
const manifest = '// Generated by artwork/slice-tower.cjs. Native pixel coordinates.\n' +
  'const towerSprites = [\n  ' + layers.map(layer => JSON.stringify(layer)).join(',\n  ') +
  '\n]\nconst towerPanes = [\n  ' + panes.map(pane => JSON.stringify(pane)).join(',\n  ') + '\n]\n'
fs.writeFileSync(path.join(out,'src/tower-sprites.js'),manifest)
