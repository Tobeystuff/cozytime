// Last Light, an original eight-bar cue for the lookout radio.
// Rebuild with Node and FFmpeg on PATH, or pass its executable as argv[2].
const fs = require('node:fs')
const path = require('node:path')
const {execFileSync} = require('node:child_process')
const rate = 32000, duration = 30, length = rate*duration
const beat = 60/64
const tau = 2*Math.PI
const dry = new Float32Array(length)
let seed = 911
const noise = () => (seed=Math.imul(seed,1664525)+1013904223>>>0)/2147483648-1

// Soft hammers, slightly stretched partials and gently beating strings.
// Wrap every note tail onto the first bar, including pedal releases.
function note(at, key, beats, level, voice) {
  const hz = 440*2**((key-69)/12)
  const start = Math.round((at*beat+.009*noise())*rate)
  const bass = voice==='bass', lead = voice==='lead'
  const hold = beats*beat
  const decay = bass ? 1.48 : lead ? 1.26 : 1.21
  const attack = bass ? .028 : lead ? .0045 : .008
  const pitch = tau*hz*(1+.0005*noise())
  let hammer=0
  for(let n=0;n<(hold+1.4)*rate;n++){
    const t=n/rate
    const a=1-Math.exp(-t/attack)
    const env=a*Math.exp(-t/decay-Math.max(0,t-hold)*3.9)
    const p=pitch*t+.11*Math.sin(5.3*t)
    const tone=.65*Math.sin(p)+.35*Math.sin(1.0022*p)
    const body=(bass ? .33 : .20)*Math.sin(2.0007*p+.3)+.13*Math.sin(3.003*p)
    const tine=.15*Math.sin(4.01*p)+.067*Math.sin(5.018*p)+.05*Math.sin(7.044*p)
    hammer=.75*hammer+.25*noise()
    const hit=(lead ? .47 : .29)*Math.exp(-t*28)*hammer
    const bell=lead ? (.24*Math.sin(p*2.006)+.09*Math.sin(p*5.96))*Math.exp(-t*3.3) : 0
    const sound=tone+body*Math.exp(-t*2.8)+(lead ? .8 : .45)*tine*Math.exp(-t*7)+bell+hit
    dry[(start+n+length)%length]+=level*env*sound
  }
}

// Cmaj9, G6/B, Am9, Em7/G, Fmaj9, Cmaj9/E, Dm9, G13sus to G7.
const chords = [
  [36,48,55,59,64], [35,50,55,59,64], [33,48,55,59,64], [31,47,52,55,62],
  [29,48,52,57,60], [28,48,55,59,62], [38,48,53,57,64], [31,50,53,57,60]
]
for(const [bar,[low,...chord]] of chords.entries()) {
  const at=bar*4
  note(at,low,3.55,.285,'bass')
  chord.forEach((key,i)=>note(at+[.04,.53,.58,1.04][i],key,2.77-i*.23,[.21,.19,.175,.16][i]))
  if(bar!==7) note(at+2.54,chord[1],1.25,.17)
}
note(30.06,59,1.52,.23)
note(30.12,53,1.46,.17)

// Let the melody breathe. The pickup at the end leads into the first chord.
for(const [at,key,hold,level] of [
  [.08,67,1.44,.44],[1.56,71,.43,.32],[2.04,74,1.38,.43],[3.56,72,.4,.32],
  [4.07,71,2.2,.43],[6.56,67,.95,.27],
  [8.04,64,1.46,.43],[9.55,67,.45,.32],[10.07,71,1.41,.4],[11.52,69,.44,.28],
  [12.04,67,1.54,.4],[13.58,64,1.6,.33],
  [16.07,69,1.4,.42],[17.55,72,.45,.32],[18.06,76,1.42,.39],[19.55,74,.45,.28],
  [20.05,72,1.55,.39],[21.61,71,.39,.29],[22.08,67,1.52,.38],
  [24.04,65,1.44,.4],[25.58,64,.41,.3],[26.05,62,1.65,.43],
  [28.06,60,1.4,.34],[29.56,59,1.22,.31],[31.07,62,.7,.25]
]) note(at,key,hold,level,'lead')

// Two passes warm up the room reflections and tape filters before export.
function room(side) {
  const out = new Float32Array(length)
  const taps = [1103,1493,1723,2111,2531,3109,3947,4993].map((n,i)=>({
    delay:new Float32Array(n+side*(17+12*i)), value:0
  }))
  let high=0, low=0
  for(let i=0;i<2*length;i++) {
    const pos=i%length
    const drift=4*Math.sin(tau*13*pos/length)+1.2*Math.sin(tau*73*pos/length)
    const x=pos+length+drift, j=Math.floor(x)
    const v=dry[j%length]*(1-(x-j))+dry[(j+1)%length]*(x-j)
    let room=0
    for(const tap of taps) {
      const k=i%tap.delay.length
      tap.value+=.36*(tap.delay[k]-tap.value)
      tap.delay[k]=v+.68*tap.value
      room+=tap.value
    }
    const input=v+.098*room+.087*dry[(pos+length-11370-side*521)%length]
    low+=.014*(input-low)
    high+=.44*(input-low-high)
    out[pos]=Math.tanh(high*.91)
  }
  return out
}
const stereo=[room(0),room(1)]
const power=stereo[0].reduce((sum,x)=>sum+x*x,0)/length
const gain=10**(-28/20)/Math.sqrt(power)
// Extra audio around both ends lets the decoder skip encoder priming.
const pcm=Buffer.alloc((length+rate)*4)
for(let i=0;i<length+rate;i++) {
  for(let c=0;c<2;c++) {
    const v=stereo[c][(i+length-rate/2)%length]
    pcm.writeInt16LE(Math.round(v*gain*32767),i*4+2*c)
  }
}
const mp3=execFileSync(process.argv[2]||'ffmpeg',['-v','error','-f','s16le','-ar',String(rate),
  '-ac','2','-i','pipe:0','-c:a','libmp3lame','-b:a','112k','-f','mp3','pipe:1'],{input:pcm})
fs.writeFileSync(path.join(__dirname,'../public/assets/audio/tower-radio.js'),
  'document.currentScript.recording = "'+mp3.toString('base64')+'"\n')
