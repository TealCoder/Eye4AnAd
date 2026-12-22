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
function hud(){
 high=Math.max(high,score)
 $('#points').textContent=String(score).padStart(4,'0')
 $('#best').textContent=String(high).padStart(4,'0')
 $('#count').textContent=taken
}
function reset(){
 state='ready';x=350;y=150;scroll=score=taken=deep=0;rows=[];hop=aim=bonus=null;hud()
}
function panel(label,title,copy,button){
 $('small').textContent=label;$('h2').textContent=title;$('p').textContent=copy;$('#again').textContent=button;modal.showModal()
}
function pauseGame(){
 if(state==='ready')return panel('HOW TO PLAY','Keep scrolling.','Tap in any direction to hop one tile. Collect papers and avoid ads. Use arrows or QWE / ASD / ZXC on keyboard.','Got it')
 if(state!=='playing')return
 state='paused';panel('FEED PAUSED','Rest your eyes.','Hop down to keep up. Use arrows or QWE / ASD / ZXC for diagonal play.','Resume')
}
$('#pause').onclick=pauseGame
document.onvisibilitychange=()=>{if(document.hidden)pauseGame()}
modal.oncancel=e=>e.preventDefault()
$('#again').onclick=()=>{modal.close();if(state==='paused')state='playing';else reset()}
function lose(ad,buried=false){
 try{localStorage.eyeBest=high}catch{}
 if(ad){state='over';panel('SPONSORED • SCORE '+score,ad[2]+' '+ad[0],ad[4],'Escape & retry');return}
 state='burst';burst=time
 particles=Array.from({length:38},(_,i)=>({vx:Math.random()*540-270,vy:Math.random()*560-390,r:3+Math.random()*11,color:['white','#ff3860','#df1747','#56dce9'][i%4]}))
 setTimeout(()=>{state='over';panel('SCORE '+score+'   /   BEST '+high,buried?'Lost in the feed.':'Eye popped! ',taken+' pieces of content consumed.','Play again')},720)
}
function move(dx,dy){
 if(hop||!['ready','playing'].includes(state))return
 let X=x+100*dx,Y=y+100*dy
 if(X<0||X>700||Y-scroll<30||Y-scroll>770)return
 state='playing';hop={X,Y,x,y,t:time}
}
function pointer(e){
 let r=canvas.getBoundingClientRect()
 return [(e.clientX-r.left-3)*700/(r.width-6),(e.clientY-r.top-3)*800/(r.height-6)]
}
function direction([a,b]){
 let angle=Math.round(Math.atan2(b+scroll-y,a-x)*4/Math.PI)*Math.PI/4
 return [Math.round(Math.cos(angle)),Math.round(Math.sin(angle))]
}
canvas.onpointermove=e=>aim=pointer(e)
canvas.onpointerleave=()=>aim=null
canvas.onpointerdown=e=>{
 if(!['ready','playing'].includes(state))return
 let [a,b]=aim=pointer(e)
 for(let row of rows)if(row.ad&&Math.abs(row.y-scroll-b)<39&&Math.abs(row.x-a)<row.w/2)return lose(row.ad)
 if(state==='ready'&&a>=410&&a<=631&&b>=125&&b<=175)return move(0,1)
 move(...direction(aim))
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
function drawRow(row){
 let {x:a,y:b,w,ad,v}=row;b-=scroll
 if(ad){
 for(let i=50;i<700;i+=100)label(v>0?'››':'‹‹',i,b,29,'#a7caca')
 if(row.paperX!==null){
 c.save();c.translate(row.paperX,b+4*Math.sin(time*4));c.rotate(-.12)
 dot(0,0,39,'#ffe26b')
 box(-22,-26,48,58,5,ink);box(-25,-30,48,58,5,'white')
 box(-17,-21,32,15,2,'#ff6980',0)
 for(let j=0;j<3;j++)box(-17,j*8,30-j*4,4,2,ink,0)
 label('✦',32,-24,25);c.restore()
 }
 let l=a-w/2
 box(l+3,b-35,w,76,10,ink)
 box(l,b-39,w,76,10,ad[3])
 label(ad[2],l+37,b,44)
 label(ad[0],a+24,b-10,Math.min(27,(w-96)/ad[0].length*1.62))
 label(ad[1],a+24,b+16,13)
 box(l+w-31,b-38,30,20,5,ink,0);label('AD',l+w-16,b-27,12,'white')
 }
}
function frame(now){
 let dt=Math.min(.04,(now-last)/1000);last=now
 if(state!=='paused')time+=dt
 if(state==='playing')scroll+=dt*(36+Math.min(62,deep*1.3)+Math.max(0,y-scroll-360)*2)
 rows=rows.filter(r=>r.y>scroll-100)
 for(let n=rows.length?rows.at(-1).n+1:0;n*100<scroll+900;n++){
 const paperX=n%3===2?[350,550,150,450][Math.floor(n/3)%4]:null
 const startX=[140,80,625,530,180,60,460,130][n]??Math.random()*700
 rows.push({n,y:n*100+50,x:startX,paperX,ad:ads[n%ads.length],
 w:220+n%3*55,v:(n%2?1:-1)*(95+n*37%110+Math.min(70,n))})
 }
 if(hop){
 let f=Math.min(1,(time-hop.t)/.165)
 x=hop.x+(hop.X-hop.x)*f;y=hop.y+(hop.Y-hop.y)*f
 if(f===1){hop=null;let d=(y-150)/100;if(d>deep){deep=d;score+=10;hud()}}
 }
 for(let r of rows){
 if(r.ad&&state==='playing'){
 r.x+=dt*r.v
 if(r.x>700+r.w/2)r.x=-r.w/2
 if(r.x< -r.w/2)r.x=700+r.w/2
 if(Math.abs(r.x-x)<r.w/2+22&&Math.abs(r.y-y)<63)lose()
 }
 if(state==='playing'&&!hop&&r.paperX===x&&r.y===y){r.paperX=null;taken++;score+=50;bonus={x,y,t:time};hud()}
 }
 if(state==='playing'&&y-scroll<24)lose(null,true)
 box(0,0,700,800,0,'#e4f6ee',0)
 for(let r of rows){
 let top=r.y-scroll-50
 if(r.ad)box(0,top,700,100,0,'#cce6e6',0)

 c.fillStyle='#95bfbe'
 for(let i=0;i<700;i+=20)c.fillRect(i,top,10,2)
 for(let i=100;i<700;i+=100)for(let j=10;j<100;j+=16)c.fillRect(i,top+j,2,5)
 drawRow(r)
 }
 let b=y-scroll
 if(state==='burst'||state==='over'){
 if(state==='burst'){let t=time-burst;for(let p of particles)dot(x+t*p.vx,b+t*p.vy+550*t*t,p.r,p.color,2)}
 }else{
 let h=hop?Math.sin((time-hop.t)*Math.PI/.165)*24:0
 box(x-34,b+23,68,19,10,'#211d3833',0)
 b-=h
 let angle=aim?Math.atan2(aim[1]-b,aim[0]-x):Math.sin(Math.floor(time*2)*47)*2+1.5
 dot(x,b,37,'#ffa6af',4);dot(x,b-4,33,'white')
 let u=x+12*Math.cos(angle),v=b+12*Math.sin(angle)
 dot(u,v,21,'#33d5e7',3);dot(u,v,13,ink);dot(u-6,v-7,6,'white');dot(u+6,v+4,2,'white')
 if(state==='ready'){box(410,125,221,50,24,'#ffdf52');label('Tap to hop ↓',520,151,25)}
 if(bonus&&time-bonus.t<.6)label('+50',bonus.x,bonus.y-scroll-42-(time-bonus.t)*65,30)
 }
 requestAnimationFrame(frame)
}
reset();requestAnimationFrame(frame)

