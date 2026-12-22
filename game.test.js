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
