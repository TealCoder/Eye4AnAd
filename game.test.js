// Run with node --test from this folder. No npm packages required.
const test = require('node:test')
const assert = require('node:assert/strict')
const vm = require('node:vm')
const source = require('node:fs').readFileSync(require('node:path').join(__dirname,'game.js'),'utf8')

// Give each test a fresh game. Canvas and audio output are not evaluated.
function game(name, run){
 test(name,()=>{
  const noop=()=>{}
  const ctx=new Proxy({},{get:()=>noop})
  const elements=new Map()
  const document={addEventListener:noop,querySelector(key){
   if(!elements.has(key))elements.set(key,{getContext:()=>ctx,setAttribute:noop,showModal:noop,close:noop})
   return elements.get(key)
  }}
  vm.runInNewContext(source+'\nframe(0);('+run+')()',{
   assert,document,window:{},requestAnimationFrame:noop,setTimeout:noop
  },{filename:'game.js'})
 })
}

game('Opening ads move away and first hop earns 60 points',()=>{
 assert(rows[1].v<0&&rows[2].v>0)
 move(0,1)
 for(let i=1;i<=12;i++)frame(i*16)
 assert.equal(score,60)
 assert.equal(taken,1)
})
game('Each badge activates once on landing',()=>{
 for(let i=0;i<5;i++){
  const n=6*(i+1)
  const pickup=pickupFor(n)
  assert.equal(pickup.power,powers[i])
  rows=[{n,pickup,y}]
  x=pickup.x
  updatePowers()
  assert.equal(rows[0].pickup,null)
  assert(active.has(powers[i].id))
 }
 reset()
 assert.equal(active.size,0)
})
game('Blocker destroys a colliding banner and removes its click target',()=>{
 const row=rows[1]
 row.x=x
 activate(powers[0])
 checkTraffic()
 assert(row.destroyed)
 assert(!clickedAd([x,y]))
 assert.notEqual(state,'burst')
})
game('Incognito cancels a flight and prevents new tracking',()=>{
 const row=rows[4]
 row.target=true
 targetPlayer(row)
 time+=1.1
 targetPlayer(row)
 assert.equal(flights.length,1)
 assert(flights[0].vy<0)
 activate(powers[1])
 assert.equal(flights.length,0)
 rows[2].target=true
 targetPlayer(rows[2])
 assert(!rows[2].phase)
})
game('Bad Wi-Fi moves banners and flights at 40% speed',()=>{
 state='playing'
 activate(powers[2])
 const r=rows[1],start=r.x
 flights.push({x:50,y:650,v:100,vy:-100,w:100,ad:ads[0],phase:"chase"})
 frame(40)
 assert(Math.abs(r.x-start-r.v*.016)<1e-6)
 assert.equal(flights[0].y,648.4)
})
game('Reader hides article ads but keeps the collectible and other traffic',()=>{
 activate(powers[3])
 assert(hiddenAd(rows[2]))
 assert(!hiddenAd(rows[1]))
 assert.equal(rows[2].paperX,350)
 assert(!clickedAd([625,250]))
})
game('Premium pauses, lasts ten seconds and restores ads at the edges',()=>{
 state='playing'
 activate(powers[4])
 assert(rows.every(hiddenAd))
 pauseGame()
 frame(40)
 assert.equal(time,0)
 state='playing'
 time=9.99
 updatePowers()
 assert(rows.every(hiddenAd))
 time=10
 updatePowers()
 assert(rows.every(r=>!hiddenAd(r)&&(r.x<0||r.x>700)))
 assert(upsell>time)
})
game('Layout shift preserves pickup alignment',()=>{
 const lane=rows[6],before=lane.y
 deep=8
 updateShift()
 time+=1.9
 updateShift()
 assert.equal(lane.y,before+100)
 assert.equal(lane.pickup.power,powers[0])
 assert.equal(shift,null)
})
game('Grazing produces tears, deeper contact pops the eye',()=>{
 const r=rows[1]
 r.x=x+r.w/2+23
 checkTraffic()
 assert(contact)
 r.x+=50
 checkTraffic()
 assert.equal(tears.length,2)
 r.x=x+r.w/2+22
 checkTraffic()
 assert.equal(state,'burst')
})
game('Sponsored cards start after the opening and preserve the real article',()=>{
 assert(rows.every(r=>!r.sponsor))
 scroll=500
 frame(20)
 const r=rows.find(r=>r.n===11)
 assert(r.sponsor)
 assert(Math.abs(r.paperX-r.sponsor.x)>=200)
 assert.equal(r.item,contentTypes[3])
 assert(!sponsorFor(14,350))
 assert(sponsorFor(20,150))
})
game('A banner covering a decoy takes click priority',()=>{
 const r=rows[2]
 r.sponsor=sponsorFor(11,r.paperX)
 const pos=[r.sponsor.x,cardY(r)]
 r.x=pos[0]
 assert.equal(clickedAd(pos),r)
 r.x=-200
 assert.equal(clickedAd(pos),r.sponsor)
 assert(!clickedAd([r.paperX,pos[1]]))
})
game('Hopping onto a sponsored card ends the run without a content reward',()=>{
 const r=rows[2]
 r.sponsor=sponsorFor(11,r.paperX)
 r.x=-160
 x=r.sponsor.x;y=r.y
 state='playing'
 frame(16)
 assert.equal(state,'over')
 assert.equal(taken,0)
 assert.equal(score,0)
 assert.equal(lastItem,null)
 assert.match($('p').textContent,/paid placement/)
})
game('Blocker protects sponsored landings but leaves direct clicks dangerous',()=>{
 const r=rows[2]
 r.x=-200
 r.sponsor=sponsorFor(11,r.paperX)
 x=r.sponsor.x;y=r.y
 activate(powers[0])
 assert.equal(clickedAd([x,y]),r.sponsor)
 resolveSponsor(r)
 assert.equal(r.sponsor,null)
 assert.equal(r.paperX,350)
})
game('Reader and Premium suppress decoys without a trap on expiry',()=>{
 for(const power of [powers[3],powers[4]]){
  const r=rows[2]
  r.sponsor=sponsorFor(11,r.paperX)
  x=r.sponsor.x;y=r.y
  activate(power)
  assert(!clickedAd([x,y]))
  resolveSponsor(r)
  time+=11
  updatePowers()
  assert(!visibleSponsor(r))
 }
})

game('One soft sample per landing, louder pop on death, mute suppresses both',()=>{
 const samples=[]
 audio={
  sampleRate:48000,
  createBuffer(ch,length){
   const data=new Float32Array(length)
   return {getChannelData:()=>data}
  },
  createBufferSource(){
   return {playbackRate:{},connect(){},start(){samples.push(this.buffer.getChannelData(0))}}
  }
 }
 sound=()=>{}
 move(0,1)
 for(let i=1;i<=12;i++)frame(i*16)
 assert.equal(samples.length,1)
 lose()
 assert.equal(samples.length,2)
 const peak=data=>data.reduce((max,s)=>Math.max(max,Math.abs(s)),0)
 assert(peak(samples[0])>0)
 assert(peak(samples[1])>peak(samples[0]))
 assert(peak(samples[1])<1)
 muted=true
 wetSound();wetSound(true)
 assert.equal(samples.length,2)
})
game('Targeting pings once per acquisition and lock sounds at launch',()=>{
 const tones=[]
 sound=(...args)=>tones.push(args)
 const row=rows[4]
 row.target=true
 targetPlayer(row)
 targetPlayer(row)
 assert.equal(tones.length,3)
 assert(tones[0][0]<tones[1][0]&&tones[1][0]<tones[2][0])
 time+=1.06
 targetPlayer(row)
 targetPlayer(row)
 assert.equal(flights.length,1)
 assert.equal(tones.length,6)
 assert.equal(tones[3][0],tones[4][0])
})
