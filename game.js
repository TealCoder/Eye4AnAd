const contentTypes=[
 {icon:'🛠️',name:'Useful tutorial',points:50},
 {icon:'😂',name:'Funny meme',points:10},
 {icon:'📰',name:'Well-researched article',points:100},
 {icon:'📷',name:'Interesting photograph',points:20},
 {icon:'🍲',name:'Recipe without a life story',points:75},
 {icon:'🎯',name:'Direct answer',points:150},
 {icon:'⭐',name:'Unbiased product review',points:250}
]
const $=s=>document.querySelector(s), canvas=$('canvas'), c=canvas.getContext('2d'), modal=$('dialog')
c.scale(2,2)
const ink='#211d38', ads=[
 ['Premium Air™','BREATHE BETTER','☁️','#88dcff','Subscribe to oxygen for $19.99/month. Exhaling costs extra.'],
 ['HOT SINGLES','IN YOUR AREA','🍕','#ff8399','One slice. Zero commitment.'],
 ['Get rich!','DO NOTHING','💰','#ffda49','Buy my course and make one of us rich.'],
 ['BrainPlus','MORE RAM','🧠','#c4a1ff','Download 8 GB of childhood memories.'],
 ['Tiny Loans','BIG INTEREST','💸','#6ee7ad','Borrow $1 today. Repay $300 tomorrow.'],
 ['Dog VPN','HIDE YOUR BONES','🐶','#ffab63','Your good boy history is safe with us.']
]
let state,x,y,scroll,rows,hop,score,taken,high=0,deep,time=0,last=0,burst,particles,aim,bonus
try{high=Number(localStorage.eyeBest)||0}catch{}

let audio, muted=false, contact, threat, tears, landed, gaze
const muteButton=$('#mute')
try{muted=localStorage.eyeMuted==='true'}catch{}
function showSound(){
 muteButton.textContent=muted?'🔇':'🔊'
 muteButton.setAttribute('aria-pressed',String(muted))
}
showSound()
function enableAudio(){
 if(muted||!window.AudioContext)return
 audio??=new AudioContext()
 if(audio.state==='suspended')audio.resume()
}
document.addEventListener('pointerdown',enableAudio,true)
document.addEventListener('keydown',enableAudio,true)
function sound(from,to,length,volume=.045,delay=0){
 if(!audio||muted)return
 const wave=audio.createOscillator(), gain=audio.createGain(), start=audio.currentTime+delay
 wave.type='triangle'
 wave.frequency.setValueAtTime(from,start)
 wave.frequency.exponentialRampToValueAtTime(to,start+length)
 gain.gain.setValueAtTime(0,start)
 gain.gain.linearRampToValueAtTime(volume,start+.006)
 gain.gain.exponentialRampToValueAtTime(.0001,start+length)
 wave.connect(gain).connect(audio.destination)
 wave.start(start);wave.stop(start+length)
}
// Mix a soft impact, filtered spray and tiny rising bubbles into one sample.
const wetSamples=new Map()
function wetSound(pop=false){
 if(!audio||muted)return
 if(!wetSamples.has(pop)){
  const rate=audio.sampleRate
  const buffer=audio.createBuffer(1,Math.ceil(rate*(pop?.42:.135)),rate)
  const data=buffer.getChannelData(0)
  let low=0,phase=0
  const tau=2*Math.PI
  for(let i=0;i<data.length;i++){
   const t=i/rate
   const decay=Math.exp(-t/(pop?.068:.028))
   const attack=Math.min(1,t/(pop?.001:.003))
   low+=(Math.random()*2-1-low)*(pop?.36:.21)
   phase+=tau*(85+(pop?760:240)*Math.exp(-t/(pop?.015:.009)))/rate
   data[i]=attack*decay*((pop?.23:.06)*Math.sin(phase)+(pop?.34:.12)*low)
  }
  const bubbles=pop?[.012,.028,.05,.074,.11,.16,.22]:[.009,.024,.042]
  bubbles.forEach((delay,j)=>{
   const hz=[480,880,620,360,1040,530,740][j]
   const duration=pop?.1:.06
   const start=Math.round(delay*rate)
   for(let i=0;i<duration*rate;i++){
    const t=i/rate,u=t/duration
    const envelope=Math.sin(Math.PI*u)*Math.exp(-5*u)
    data[start+i]+=(pop?.23:.075)*envelope*Math.sin(tau*hz*t*(1+.65*u))
   }
  })
  wetSamples.set(pop,buffer)
 }
 const source=audio.createBufferSource()
 source.buffer=wetSamples.get(pop)
 source.playbackRate.value=.94+Math.random()*.12
 source.connect(audio.destination)
 source.start()
}
function targetingSound(){
 // Three accelerating sonar pings, then a distinct two-tone lock at launch.
 sound(690,850,.095,.065)
 sound(870,1030,.095,.065,.19)
 sound(1050,1210,.095,.065,.33)
}
function lockSound(){
 sound(1480,1480,.085,.09)
 sound(1480,1480,.18,.09,.105)
 sound(740,185,.26,.08,.105)
}
muteButton.onclick=()=>{
 muted=!muted;showSound()
 try{localStorage.eyeMuted=muted}catch{}
 if(muted)audio?.suspend()
 else{enableAudio();sound(440,880,.14)}
}

// Use the nearest point on the banner so corners can brush past the eye.
const radius=37, tolerance=radius*2*.20
function proximity(row){
 const dx=Math.sign(row.x-x)*Math.max(0,Math.abs(row.x-x)-row.w/2)
 const dy=Math.sign(row.y-y)*Math.max(0,Math.abs(row.y-y)-38*(row.scale??1))
 const distance=Math.hypot(dx,dy)
 return {distance,angle:Math.atan2(dy,dx),depth:radius-distance,approaching:dx*row.v+dy*(row.vy||0)<0}
}
function checkTraffic(){
 const previous=contact
 contact=threat=null
 for(const row of [...rows,...flights]){
  if(hiddenAd(row)||row.scale===0)continue
  const hit=proximity(row)
  if(hit.depth>0&&active.has('block')){
   if(row.lane){
    row.lane.phase='spent';reenter(row.lane)
    flights=flights.filter(f=>f!==row)
   }else row.destroyed=true
   sound(260,50,.16)
   continue
  }
  if(hit.depth>tolerance)return lose()
  if(hit.depth>0&&(!contact||hit.depth>contact.depth))contact=hit
  if(hit.approaching&&(!threat||hit.distance<threat.distance))threat=hit
 }
 if(contact&&!previous)sound(450,780,.085,.025)
 if(previous&&!contact){
  for(let side of [-1,1])tears.push({x:x+side*23,y:y+14,side,t:time})
 }
}
function drawEye(b,dt){
 tears=tears.filter(drop=>time-drop.t<.52)
 for(const drop of tears){
  const t=time-drop.t
  dot(drop.x+drop.side*42*t,drop.y-scroll+165*t*t,6-9*t,'#6ae3ff',1.5)
 }
 const jump=hop?Math.sin((time-hop.t)*Math.PI/.165):0
 const pressure=contact?contact.depth/tolerance:0
 const fear=contact?1:threat?Math.max(0,1-threat.distance/180):0
 const target=contact?.angle??(fear>.15?threat.angle:aim?Math.atan2(aim[1]-b,aim[0]-x):Math.sin(Math.floor(time*2)*47)*2+1.5)
 gaze+=Math.atan2(Math.sin(target-gaze),Math.cos(target-gaze))*Math.min(1,dt*24)
 box(x-34+jump*9,b+23,68-jump*18,19,10,'#211d3833',0)
 c.save();c.translate(x,b)
 if(contact){
  c.rotate(contact.angle)
  c.translate(-contact.depth/2,0)
  c.scale(1-.20*pressure,1+.12*pressure)
  c.rotate(-contact.angle)
 }else{
  const stretch=.13*jump-.16*Math.max(0,1-(time-landed)/.105)
  c.scale(1-stretch,1+stretch)
 }
 dot(0,0,radius,'#ffa6af',4)
 dot(0,-3,33,'white')
 c.strokeStyle='#e74964';c.lineWidth=1.6
 for(let i=0;i<Math.min(14,Math.floor(deep/3));i++){
  c.save();c.rotate(i*2.4);c.beginPath()
  c.moveTo(33,0);c.lineTo(28,3);c.lineTo(24,1);c.lineTo(20,4)
  c.moveTo(28,3);c.lineTo(26,7);c.stroke();c.restore()
 }
 const u=11*Math.cos(gaze),v=11*Math.sin(gaze)
 dot(u,v,21,'#33d5e7',3);dot(u,v,12+6*fear,ink)
 dot(u-6,v-7,6,'white');dot(u+6,v+4,2,'white')
 c.restore()
}
function hud(){
 high=Math.max(high,score)
 $('#points').textContent=String(score).padStart(4,'0')
 $('#best').textContent=String(high).padStart(4,'0')
 $('#count').textContent=taken
}
// Only the latest pickup in this run influences the next campaign.
const campaigns=[
 ['Tool Club','Rent a hammer by the swing. Nails sold separately.'],
 ['Meme Vault','We saw you laugh. Subscribe to unlock the punchline.'],
 ['Fact Plus','You read the article. Now pay to see the sources.'],
 ['Photo Cloud','Your photos deserve unlimited storage. Limit 3 photos.'],
 ['Soup Box','We know you cook. Try our monthly box of hot water.'],
 ['Answer Pro','You got one answer for free. Your next question costs $9.99.'],
 ['Five Stars','Loved that unbiased review? Buy a few for yourself.']
]
let lastItem,targets,flights
function targetPlayer(row){
 if(!row.target||active.has('private')||hiddenAd(row))return
 if(!row.phase){
  if(Math.abs(row.y-y)>310||row.x<55||row.x>645)return
  const campaign=campaigns[contentTypes.indexOf(lastItem)]
  const [name,copy]=campaign??['Eye Spy','You skipped the articles. We noticed.']
  const pitch=['JUST FOR YOU','WE SAW THAT','WE KNOW YOUR TYPE'][Math.min(targets++,2)]
  row.originalAd=row.ad
  row.ad=[name,pitch,lastItem?.icon??'👁️','#ff8898',copy]
  row.cruise=row.v
  row.v*=.22
  row.phase='aim'
  row.until=time+1.05
  targetingSound()
 }else if(row.phase==='aim'&&time>=row.until){
  // Commit to one pass so the player can dodge after lock-on.
  const dx=x-row.x,dy=y-row.y
  const distance=Math.hypot(dx,dy)||1
  const speed=Math.min(325,Math.abs(row.cruise)*1.65)
  flights.push({lane:row,phase:'chase',x:row.x,y:row.y,w:row.w,ad:row.ad,
   v:speed*dx/distance,vy:speed*dy/distance})
  row.phase='away'
  row.v=row.cruise
  row.ad=row.originalAd
  row.target=false
  lockSound()
 }
}
// Keep the collectible and layout coordinates on the lane. The flying
// banner follows a fixed vector through the feed, independent of shifts.
function advanceFlights(dt){
 flights=flights.filter(f=>{
  f.x+=dt*f.v
  f.y+=dt*f.vy
  if(f.x>=-f.w/2-6&&f.x<=706+f.w/2&&f.y-scroll>=-46&&f.y-scroll<=846)return true
  const row=f.lane
  row.phase='spent'
  row.x=row.v>0?-row.w/2:700+row.w/2
  return false
 })
}
let shift, nextShift
const powers=[
 {id:'block',icon:'🛡️',name:'Ad blocker',label:'BLOCK',seconds:5},
 {id:'private',icon:'🕵️',name:'Incognito',label:'HIDE',seconds:8},
 {id:'slow',icon:'📶',name:'Bad Wi-Fi',label:'SLOW',seconds:6},
 {id:'read',icon:'📖',name:'Reader mode',label:'READ',seconds:6},
 {id:'premium',icon:'💳',name:'Premium',label:'FREE',seconds:10}
]
let active,upsell
function pickupFor(n){
 if(!n||n%6!==0)return null
 const index=n/6-1
 return {x:[350,250,450,150,550][index%5],power:powers[index%5]}
}
function hiddenAd(row){
 return row.phase==='away'||row.destroyed||active.has('premium')||
  (active.has('read')&&row.n%3===2)
}
function reenter(row){
 row.x=row.v>0?-row.w/2:700+row.w/2
}
function activate(power){
 active.set(power.id,time+power.seconds)
 sound(520,1040,.22);sound(780,1560,.22,.06,.1)
 if(['private','read','premium'].includes(power.id)){
  for(const f of flights){f.lane.phase='spent';reenter(f.lane)}
  flights=[]
  for(const row of rows)if(row.phase==='aim'){
   row.ad=row.originalAd;row.v=row.cruise;row.phase=null
  }
 }
}
function updatePowers(){
 for(const [id,end] of active){
  if(time<end)continue
  // Return suppressed ads from the edge instead of spawning on the eye.
  if(id==='premium'||id==='read'){
   for(const row of rows)if(id==='premium'||row.n%3===2)reenter(row)
  }
  if(id==='premium')upsell=time+3
  active.delete(id)
 }
 if(!hop)for(const row of rows){
  if(row.pickup?.x===x&&row.y===y){
   activate(row.pickup.power)
   row.pickup=null
  }
 }
}
function powerStatus(){
 if(state==="burst"||state==="over")return
 const labels=powers.filter(p=>active.has(p.id)).map(p=>p.icon+' '+p.name+' '+Math.ceil(active.get(p.id)-time)+'s')
 if(time<upsell)labels.push('Premium Plus™ · Still hate ads?')
 $('#effects').textContent=labels.join('  ·  ')||'⚡ Hop onto a green badge for a power-up'
}
function reset(){
 active=new Map();upsell=0
 shift=null;nextShift=8;lastItem=null;targets=0;flights=[]
 contact=threat=null;tears=[];landed=-1;gaze=1.5
 state='ready';x=350;y=150;scroll=score=taken=deep=0;rows=[];hop=aim=bonus=null;hud()
}
function panel(label,title,copy,button){
 $('small').textContent=label;$('h2').textContent=title;$('p').textContent=copy;$('#again').textContent=button;modal.showModal()
}
function pauseGame(){
 if(state==='ready')return panel('HOW TO PLAY','Keep scrolling.','Hop onto green badges for power-ups. Avoid cards marked AD, even when they promise points. Collect papers and avoid ads. Use arrows or QWE / ASD / ZXC on keyboard.','Got it')
 if(state!=='playing')return
 state='paused';panel('FEED PAUSED','Rest your eyes.','Green badges activate on landing. Block smashes ads on contact. Hide stops targeting. Slow cuts ad speed by 60%. Read clears article lanes. Free removes all ads. Cards marked AD are traps. Block protects landings. Direct ad clicks still end your run.','Resume')
}
$('#pause').onclick=pauseGame
document.onvisibilitychange=()=>{if(document.hidden)pauseGame()}
modal.oncancel=e=>e.preventDefault()
$('#again').onclick=()=>{modal.close();if(state==='paused')state='playing';else reset()}
function lose(ad,buried=false){
 try{localStorage.eyeBest=high}catch{}
 if(ad){sound(350,80,.36);state='over';panel('SPONSORED • SCORE '+score,ad[2]+' '+ad[0],ad[4],'Escape & retry');return}
 state='burst';burst=time;hop=null
 wetSound(true)
 particles=Array.from({length:38},(_,i)=>({vx:Math.random()*540-270,vy:Math.random()*560-390,r:3+Math.random()*11,color:['white','#ff3860','#df1747','#56dce9'][i%4]}))
 setTimeout(()=>{state='over';panel('SCORE '+score+'   /   BEST '+high,buried?'Lost in the feed.':'Eye popped! ',taken+' pieces of content consumed.','Play again')},720)
}
function destination(dx,dy){
 if(hop||!['ready','playing'].includes(state))return
 let X=x+100*dx,Y=y+100*dy
 if(X<0||X>700||Y-scroll<30||Y-scroll>770)return
 return {X,Y,x,y,t:time}
}
function move(dx,dy){
 const next=destination(dx,dy)
 if(next){state='playing';hop=next;sound(230,520,.1,.025)}
}
function pointer(e){
 let r=canvas.getBoundingClientRect()
 return [(e.clientX-r.left-3)*700/(r.width-6),(e.clientY-r.top-3)*800/(r.height-6)]
}
function direction([a,b]){
 if(state==='ready'&&a>=410&&a<=631&&b>=125&&b<=175)return [0,1]
 let angle=Math.round(Math.atan2(b+scroll-y,a-x)*4/Math.PI)*Math.PI/4
 return [Math.round(Math.cos(angle)),Math.round(Math.sin(angle))]
}
// A paid placement shares an article lane but never replaces the real reward.
function sponsorFor(n,paperX){
 if(n<11||(n-11)%9!==0)return null
 const slots=[50,150,250,350,450,550,650].filter(px=>Math.abs(px-paperX)>=200)
 const item=contentTypes[2+Math.floor(Math.random()*5)]
 const [name,copy]=campaigns[contentTypes.indexOf(item)]
 return {x:slots[Math.floor(Math.random()*slots.length)],item,
  ad:[name,'SPONSORED',item.icon,null,'That “+'+item.points+'” was a paid placement. '+copy]}
}
function visibleSponsor(row){
 return row.sponsor&&!active.has('read')&&!active.has('premium')
}
function resolveSponsor(row){
 if(row.sponsor?.x!==x||row.y!==y)return
 if(!visibleSponsor(row)){row.sponsor=null;return}
 if(active.has('block')){
  row.sponsor=null
  sound(260,50,.16)
 }else lose(row.sponsor.ad)
}
function cardY(row){
 return row.y-scroll+3*Math.sin(time*4)
}
function clickedAd([a,b]){
 const banner=[...flights,...rows].find(row=>!hiddenAd(row)&&Math.abs(row.y-scroll-b)<39*(row.scale??1)&&Math.abs(row.x-a)<row.w/2)
 if(banner)return banner
 return rows.find(row=>visibleSponsor(row)&&Math.abs(a-row.sponsor.x)<=34&&Math.abs(b-cardY(row))<=40)?.sponsor
}
function preview(){
 if(!aim||clickedAd(aim))return
 const next=destination(...direction(aim))
 if(!next)return
 const left=next.X-46,top=next.Y-scroll-46
 box(left,top,92,92,14,'#ffef6138',7)
 c.strokeStyle='#ffef61';c.lineWidth=4;c.stroke()
}
canvas.onpointermove=e=>{if(e.pointerType!=='touch')aim=pointer(e)}
canvas.onpointerleave=()=>aim=null
canvas.onpointerdown=e=>{
 if(!['ready','playing'].includes(state))return
 const pos=pointer(e)
 const hit=clickedAd(pos)
 if(hit)return lose(hit.ad)
 move(...direction(pos))
}
document.onkeydown=e=>{
 if(e.key==='Escape'||e.key==='p')return pauseGame()
 let i='qwea dzxc'.indexOf(e.key.toLowerCase())
 if(e.key.startsWith('Arrow')){e.preventDefault();i={ArrowLeft:3,ArrowRight:5,ArrowUp:1,ArrowDown:7}[e.key]}
 if(i>=0&&i!==4)move(i%3-1,Math.floor(i/3)-1)
}
function box(a,b,w,h,r,color,line=3){
 c.beginPath();c.roundRect(a,b,w,h,r);c.fillStyle=color;c.fill()
 if(line){c.strokeStyle=ink;c.lineWidth=line;c.stroke()}
}
function dot(a,b,r,color,line=0){box(a-r,b-r,r*2,r*2,r,color,line)}
function label(s,a,b,size,color=ink){
 c.font='900 '+size+'px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(s,a,b)
}
function drawCard(row,px,item,paid=false){
 c.save();c.translate(px,cardY(row))
 box(-34,-40,68,80,13,item.points>=100?'#ffe26b':'white')
 label(item.icon,0,-11,40)
 box(-34,12,68,29,9,ink,0)
 label('+'+item.points,0,27,22,'white')
 if(paid){
  box(0,-40,34,22,5,ink,0)
  label('AD',17,-29,16,'white')
 }
 c.restore()
}
function drawRow(row){
 let {x:a,y:b,w,ad,v}=row;b-=scroll
 if(ad){
 for(let i=50;i<700;i+=100)label(v>0?'››':'‹‹',i,b,29,'#a7caca')
 if(row.paperX!==null)drawCard(row,row.paperX,row.item)
 if(visibleSponsor(row))drawCard(row,row.sponsor.x,row.sponsor.item,true)
 if(row.pickup){
  const {x:px,power}=row.pickup
  box(px-39,b-41,78,82,17,'#60ffb6',4)
  label(power.icon,px,b-10,39)
  label(power.label,px,b+24,16)
 }
 if(!hiddenAd(row))drawBanner(row)
 }
}
function drawBanner(row){
 const {x:a,w,ad,v}=row,b=row.y-scroll
 let l=a-w/2
 const aiming=row.phase==='aim', chasing=row.phase==='chase'
 if(aiming||chasing){
  const pulse=aiming&&Math.sin(time*14)>0?'#ffda49':'#ff365d'
  box(l-5,b-44,w+10,87,14,pulse)
 }
 box(l+3,b-35,w,76,10,ink)
 box(l,b-39,w,76,10,ad[3])
 label(ad[2],l+37,b,44)
 label(ad[0],a+24,b-10,Math.min(27,(w-96)/ad[0].length*1.62))
 if(aiming||chasing){
  const dir=aiming?x-a:v
  const vertical=aiming?y-row.y:row.vy
  const arrow=['→','↘','↓','↙','←','↖','↑','↗'][(Math.round(Math.atan2(vertical,dir)*4/Math.PI)+8)%8]
  const status=aiming?'TARGETING '+Math.max(0,row.until-time).toFixed(1)+'s':'LOCKED ON'
  box(a-57,b+4,162,24,6,ink,0)
  label(arrow+' '+status+' '+arrow,a+24,b+16,14,'#ffdf52')
 }else label(ad[1],a+24,b+16,13)
 box(l+w-31,b-38,30,20,5,ink,0);label('AD',l+w-16,b-27,12,'white')
}
// Insert a banner at a grid boundary. The feed moves, but the eye and
// its intended landing tile stay put, even during a hop.
function updateShift(){
 if(!shift&&!active.has('premium')&&deep>=nextShift&&y-scroll<500){
  const seam=Math.floor(y/100)*100+300
  shift={seam,start:time}
  nextShift=deep+10
  sound(520,390,.16);sound(520,390,.16,.04,.21)
 }
 if(!shift)return
 const {seam,start}=shift
 const progress=Math.min(1,(time-start-1.6)/.26)
 if(progress<=0)return
 if(!shift.banner){
  shift.banner={paperX:null,x:350,y:seam,w:300,v:135,ad:ads[(deep+1)%ads.length],scale:0}
  rows.splice(rows.findIndex(r=>r.y>seam),0,shift.banner)
  sound(125,55,.24,.09)
 }
 const scale=progress*(2-progress)
 shift.banner.scale=scale
 shift.banner.y=seam+50*scale
 rows.slice(rows.indexOf(shift.banner)+1).forEach((r,i)=>r.y=seam+50+i*100+100*scale)
 if(progress===1)shift=null
}
function drawWarning(){
 if(!shift||shift.banner)return
 const line=shift.seam-scroll
 const remaining=Math.ceil((1.6-time+shift.start)*10)/10
 box(0,line-5,700,10,0,ink,0)
 for(let i=0;i<700;i+=28)box(i,line-3,15,6,0,'#ffcf39',0)
 box(188,line-19,324,38,9,'#ffcf39')
 label('↓  AD LOADING  ·  '+remaining.toFixed(1)+'s  ↓',350,line,21)
}
function frame(now){
 let dt=Math.min(.04,(now-last)/1000);last=now
 if(state!=='paused')time+=dt
 if(state==='playing')scroll+=dt*(36+Math.min(62,deep*1.3)+Math.max(0,y-scroll-360)*2)
 rows=rows.filter(r=>r.y>scroll-100)
 for(let n=rows.length?rows.at(-1).n+1:0;(rows.at(-1)?.y??-50)<scroll+850;n++){
 const paperX=n%3===2?[350,550,150,450][Math.floor(n/3)%4]:null
 // Eight forward hops from the starting row, easing back to full speed.
 const ease=Math.min(1,Math.max(0,(9-n)/4))
 const item=contentTypes[Math.floor(n/3)%contentTypes.length]
 const startX=[140,80,625,530,180,60,460,130][n]??Math.random()*700
 rows.push({n,y:(rows.at(-1)?.y??-50)+100,x:startX,sponsor:sponsorFor(n,paperX),pickup:pickupFor(n),target:n>=14&&(n-14)%6===0,item,paperX,ad:ads[n%ads.length],
 w:220+n%3*55-20*ease,v:(1-.20*ease)*(n===2||(n!==1&&n%2)?1:-1)*(95+n*37%110+Math.min(70,n))})
 }
 if(state==='playing')updateShift()
 if(hop){
 let f=Math.min(1,(time-hop.t)/.165)
 x=hop.x+(hop.X-hop.x)*f;y=hop.y+(hop.Y-hop.y)*f
 if(f===1){landed=time;wetSound();hop=null;let d=(y-150)/100;if(d>deep){deep=d;score+=10;hud()}}
 }
 if(state==='playing')updatePowers()
 const trafficDt=active.has('slow')?dt*.4:dt
 for(let r of rows){
 if(r.ad&&state==='playing'){
 targetPlayer(r)
 if(r.phase==='away')continue
 r.x+=trafficDt*r.v
 if(r.phase==='spent'){
  if(r.v>0&&r.x>=700-r.w/2||r.v<0&&r.x<=r.w/2)r.v*=-1
  continue
 }
 if(r.x>700+r.w/2)r.x=-r.w/2
 if(r.x< -r.w/2)r.x=700+r.w/2
 }
 }
 if(state==='playing'){advanceFlights(trafficDt);checkTraffic()}
 for(let r of rows){
 if(state==='playing'&&!hop)resolveSponsor(r)
 if(state==='playing'&&!hop&&r.paperX===x&&r.y===y){sound(660,880,.12);sound(990,1320,.18,.04,.075);lastItem=r.item;r.paperX=null;taken++;score+=r.item.points;bonus={x,y,t:time,item:r.item};hud()}
 }
 if(state==='playing'&&y-scroll<24)lose(null,true)
 box(0,0,700,800,0,'#e4f6ee',0)
 for(let r of rows){
 c.save()
 if(r.scale!==undefined){
  c.translate(0,r.y-scroll);c.scale(1,r.scale);c.translate(0,scroll-r.y)
 }
 let top=r.y-scroll-50
 if(!hiddenAd(r))box(0,top,700,100,0,'#cce6e6',0)

 c.fillStyle='#95bfbe'
 for(let i=0;i<700;i+=20)c.fillRect(i,top,10,2)
 for(let i=100;i<700;i+=100)for(let j=10;j<100;j+=16)c.fillRect(i,top+j,2,5)
 drawRow(r)
 c.restore()
 }
 drawWarning()
 for(const flight of flights)drawBanner(flight)
 preview()
 let b=y-scroll
 if(state==='burst'||state==='over'){
 if(state==='burst'){
  const t=time-burst
  if(t<.15)dot(x,b,37+350*t,'#ff567633',5)
  for(const p of particles){
   const px=x+t*p.vx,py=b+t*p.vy+550*t*t
   dot(px,py,p.r*(1-t*.7),p.color,2)
  }
  c.save();c.translate(x+145*t,b-310*t+800*t*t);c.rotate(t*12)
  dot(0,0,20,'#33d5e7',3);dot(0,0,13,ink);dot(-6,-6,5,'white');c.restore()
 }
 }else{
 if(active.has('block'))dot(x,b,46,'#60ffb666',3)
 drawEye(b,state==='paused'?0:dt)
 if(state==='ready'){box(410,125,221,50,24,'#ffdf52');label('Tap to hop ↓',520,151,25)}
 if(bonus&&time-bonus.t<.85){
 const text=bonus.item.name+' +'+bonus.item.points
 const width=text.length*12+26
 const cx=Math.max(width/2+5,Math.min(695-width/2,bonus.x))
 const cy=Math.max(22,bonus.y-scroll-65-(time-bonus.t)*55)
 box(cx-width/2,cy-17,width,34,10,ink,0)
 label(text,cx,cy,20,'white')
 }
 }
 powerStatus()
 requestAnimationFrame(frame)
}
reset();requestAnimationFrame(frame)

