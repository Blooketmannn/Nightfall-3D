const $=id=>document.getElementById(id),C=$('c'),g=C.getContext('2d'),F=document.createElement('canvas'),f=F.getContext('2d');
const TAU=Math.PI*2,WW=2080,WH=1560,CS=40,COLS=52,ROWS=39,KEY='nightfall3d';
const R=(a=1,b=0)=>b+Math.random()*(a-b),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),pickOne=a=>a[Math.random()*a.length|0];
const SURV=[['Runner',0,'Blink and decoys','#2a7a9a'],['Medic',0,'Healing and syringes','#3d8a58'],['Brawler',300,'Slam and grapple','#a8621f'],['Engineer',450,'Turrets and repairs','#a89a22'],['Shadow',600,'Cloak and mines','#5d3f8a']];
const AB={dash:['Phase Dash','Short forward blink',0,10],decoy:['Decoy','Running clone tricks the killer',0,18],beacon:['Healing Beacon','Drone heals nearby allies',1,30],syringe:['Syringe','Speed and brief shield',1,22],slam:['Shockwave Slam','Stuns a close killer 3s',2,20],grapple:['Grapple Hook','Pull yourself to a distant wall',2,12],emp:['EMP Turret','Zaps the killer 2.5s',3,25],clock:['Overclock','Much faster repairs for 8s',3,25],cloak:['Cloak Veil','Nearly invisible 5s',4,22],mine:['Flash Mine','Proximity stun 3s',4,22]};
const KILL=[['Stalker',0,150,['Lunge',5],['Blood Tracker',18],'#3a1a1a'],['Phantom',500,152,['Teleport',12],['Hallucinate',20],'#2c2244'],['Warden',800,142,['Bear Trap',10],['Rage',25],'#3a2c1a']];
const PRICE=[0,150,250,400,500,650];
const SHOP={s0:[['Cyber Neon','#101828','#00f0ff'],['Spring Runner','#3f7d4a','#ff9ecb'],['Ghost Runner','#c9d6e8','#8fffe0'],['SolarFlare','#b86a00','#ffd23a'],['Street Racer','#17191d','#22e5ff']],s1:[['Night Shift','#18222e','#39ff6a'],['Biohazard','#3f4f12','#b6ff00'],['Crimson Cross','#5a0b12','#ff5566'],['Valkyrie','#e9e4d2','#ffd75a'],['Deep Sea Diver','#24505a','#8fe8ff']],s2:[['Iron Fist','#4b5563','#f59e0b'],['Frostbite','#1e3a5f','#9be8ff'],['Lava Breaker','#1a1214','#ff6a00'],['Mecha Heavy','#d8a800','#ffe66b'],['Stone Golem','#6d6a66','#55ffd0']],s3:[['Stealth Ops','#141a14','#66ff88'],['Hazard Crew','#b8860b','#ffcc00'],['Blueprint','#0b2a66','#7ab8ff'],['Cyberpunk Tech','#1b1030','#ff2bd6'],['Steampunk Tinker','#5a3a1c','#ffb35a']],s4:[['Void Walker','#0c0716','#a855f7'],['Blood Moon','#2a050a','#ff2244'],['Snow Wraith','#c9d6df','#38bdf8'],['Samurai Ronin','#2b1c1c','#e0243a'],['Astral Eclipse','#101040','#c8b6ff']],k0:[['Crimson Reaper','#3c0509','#ff2233'],['Butcher Neon','#20201c','#39ff14'],['Winter Stalker','#20344a','#9be8ff'],['Scarecrow','#6b5327','#ffae2b'],['Cyber Executioner','#0c0c10','#ff1030']],k1:[['Frost Spirit','#12324a','#7df9ff'],['Ember Ghost','#3a1206','#ff7a18'],['Toxic Shade','#10260f','#8cff3a'],['Banshee Queen','#46506a','#e6f0ff'],['Void Anomaly','#08040f','#ff3df2']],k2:[['Gilded Jailer','#4a3308','#ffd75a'],['Plague Warden','#27340f','#c6ff33'],['Abyss Warden','#10303a','#35e0c0'],['Clockwork Automaton','#4a3416','#ffb000'],['Frost Titan','#2a4a66','#bff4ff']]};
const skinName=(key,n)=>n==0?'Default':n<6?SHOP[key][n-1][0]:'Milestone '+['I','II','III','IV'][n-6];
const MAPS=[['Whispering Woods','Pines, cabins, fallen logs','#16251a','150,170,160'],['Abandoned Asylum','Tight halls, flickering lights','#24262b','110,120,140'],['Misty Docks','Containers, piers, coastal fog','#17242e','130,160,180']];

let save={coins:0,surv:[0,1],kill:[0],s:0,k:0,load:['dash','decoy'],chance:10,force:false,skins:{},eq:{},lv:{}};
try{Object.assign(save,JSON.parse(localStorage.getItem(KEY))||{})}catch(e){}
const store=()=>{if(!window.SANDBOX)try{localStorage.setItem(KEY,JSON.stringify(save))}catch(e){}$('coins').textContent='Coins: '+save.coins};

let A,noiseBuf;
function audio(){if(!A){const X=window.AudioContext||window.webkitAudioContext;if(!X)return;A=new X;noiseBuf=A.createBuffer(1,A.sampleRate/2,A.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=R(1,-1)}A.resume()}
function env(src,d,v,at){const n=A.createGain(),t=A.currentTime+at;n.gain.setValueAtTime(v,t);n.gain.exponentialRampToValueAtTime(.001,t+d);src.connect(n);n.connect(A.destination);src.start(t);src.stop(t+d)}
function tone(a,b,d,v=.1,at=0,type='sine'){if(!A)return;const o=A.createOscillator(),t=A.currentTime+at;o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);env(o,d,v,at)}
function hiss(d,v){if(!A)return;const s=A.createBufferSource();s.buffer=noiseBuf;env(s,d,v,0)}

/* maps */
let walls,lights,mapId,grid;
const wall=(x,y,w,h,type,low)=>walls.push({x,y,w,h,type,low});
function buildMap(id){mapId=id;walls=[];lights=[];
wall(-40,-40,WW+80,40,'edge');wall(-40,WH,WW+80,40,'edge');wall(-40,0,40,WH,'edge');wall(WW,0,40,WH,'edge');
const house=(x,y,w,h,type)=>{const gap=80;wall(x,y,(w-gap)/2,16,type);wall(x+(w+gap)/2,y,(w-gap)/2,16,type);wall(x,y+h-16,(w-gap)/2,16,type);wall(x+(w+gap)/2,y+h-16,(w-gap)/2,16,type);wall(x,y+16,16,(h-gap)/2-16,type);wall(x,y+(h+gap)/2,16,(h-gap)/2-16,type);wall(x+w-16,y+16,16,h-32,type)};
if(id==0){house(280,200,240,200,'cabin');house(1040,760,260,200,'cabin');for(let i=0;i<90;i++)wall(R(WW-120,80)|0,R(WH-100,60)|0,28,28,'tree');for(let i=0;i<10;i++)wall(R(1300,200),R(950,150),110,18,'log',true);for(const p of[[800,600],[350,900],[1250,300]])lights.push({x:p[0],y:p[1],r:130,col:'255,140,50',fire:1})}
if(id==1){
  /* Clean non-overlapping Asylum wards & hallways (fixes Z-fighting & trapped rooms) */
  for(const x of[320,640,960,1280]){
    wall(x,40,18,170,'ward');
    wall(x,290,18,110,'ward');
    wall(x,418,18,170,'ward');
    wall(x,670,18,130,'ward');
    wall(x,818,18,170,'ward');
    wall(x,1070,18,90,'ward');
  }
  for(const y of[400,800]){
    for(const x of[40,338,658,978,1298]){
      const span=x==40?280:302;
      wall(x,y,span*0.36,18,'ward');
      wall(x+span*0.64,y,span*0.36,18,'ward');
    }
  }
  for(let i=0;i<18;i++){
    const bx=110+(i%5)*320,by=110+((i/5|0)*400);
    if(by<1120)wall(bx,by,56,26,'bed',true);
  }
  for(let i=0;i<12;i++)lights.push({x:180+(i%4)*380,y:200+(i/4|0)*400,r:130,col:'190,220,255',flick:1});
}
if(id==2){house(620,430,360,300,'warehouse');for(let i=0;i<26;i++){const v=i%3==0,x=110+(i%7)*215+R(30,-30),y=90+(i/7|0)*290+R(40,-40);if(x>520&&x<1000&&y>300&&y<760)continue;wall(x,y,v?60:130,v?130:60,'box'+i%3)}for(let i=0;i<8;i++)wall(R(1350,120),R(1000,100),90,20,'crate',true);for(const p of[[200,600],[800,580],[1420,600],[800,150],[800,1050]])lights.push({x:p[0],y:p[1],r:120,col:'255,200,120'})}
grid=[...Array(COLS*ROWS)].map((_,i)=>{const x=i%COLS*CS+20,y=(i/COLS|0)*CS+20;return walls.some(w=>x>w.x-12&&x<w.x+w.w+12&&y>w.y-12&&y<w.y+w.h+12)?1:0})}
const cellOf=p=>clamp(p.y/CS|0,0,ROWS-1)*COLS+clamp(p.x/CS|0,0,COLS-1),center=i=>({x:i%COLS*CS+20,y:(i/COLS|0)*CS+20});
function bfs(a,b){const s=cellOf(a),t=cellOf(b),prev=new Int32Array(COLS*ROWS).fill(-1),q=[t];prev[t]=t;for(let h=0;h<q.length&&prev[s]<0;h++){const c=q[h],x=c%COLS;for(const n of[x>0?c-1:-1,x<COLS-1?c+1:-1,c-COLS,c+COLS])if(n>=0&&n<grid.length&&prev[n]<0&&(!grid[n]||n==s)){prev[n]=c;q.push(n)}}return prev[s]<0||s==t?b:center(prev[s])}
function freeSpot(from,min){for(let i=0;i<300;i++){const c=Math.random()*grid.length|0,p=center(c);if(!grid[c]&&from.every(o=>D(o,p)>min)&&(bfs(p,{x:60,y:60})!=null))return p}return{x:60,y:60}}
function reachable(){const seen=new Set([COLS+1]),q=[COLS+1];for(const c of q)for(const n of[c-1,c+1,c-COLS,c+COLS])if(n>=0&&n<grid.length&&!grid[n]&&!seen.has(n)){seen.add(n);q.push(n)}return q}
function collide(e,r=12){for(const w of walls){if(e.phase>0&&w.type!='edge')continue;const x=clamp(e.x,w.x,w.x+w.w),y=clamp(e.y,w.y,w.y+w.h),dx=e.x-x,dy=e.y-y,d=Math.hypot(dx,dy);if(d>=r)continue;if(d>0){e.x+=dx/d*(r-d);e.y+=dy/d*(r-d)}else{const o=[[e.x-w.x+r,-1,0],[w.x+w.w-e.x+r,1,0],[e.y-w.y+r,0,-1],[w.y+w.h-e.y+r,0,1]].sort((a,b)=>a[0]-b[0])[0];e.x+=o[1]*o[0];e.y+=o[2]*o[0]}}}
function move(e,dx,dy){const n=Math.ceil(Math.hypot(dx,dy)/6)||1;for(let i=0;i<n;i++){e.x+=dx/n;e.y+=dy/n;collide(e)}}
function ray(x,y,a,max){const dx=Math.cos(a)||1e-6,dy=Math.sin(a)||1e-6;let best=max;for(const w of near){const x1=(w.x-x)/dx,x2=(w.x+w.w-x)/dx,y1=(w.y-y)/dy,y2=(w.y+w.h-y)/dy,t0=Math.max(Math.min(x1,x2),Math.min(y1,y2)),t1=Math.min(Math.max(x1,x2),Math.max(y1,y2));if(t1>=t0&&t0>0&&t0<best)best=t0}return best}
let near=[];
function los(a,b){near=walls.filter(w=>!w.low);const d=D(a,b);return ray(a.x,a.y,Math.atan2(b.y-a.y,b.x-a.x),d)>=d-1}

/* match */
let S,state='lobby',keys={},stick={x:0,y:0},held={},touch=matchMedia('(pointer:coarse)').matches;
const actor=(p,o)=>({x:p.x,y:p.y,a:0,cd:[0,0],stun:0,root:0,phase:0,boost:0,confuse:0,path:p,think:0,st:100,cloak:0,shield:0,clock:0,...o});
function start(map){audio();buildMap(map);const reach=reachable(),spot=(from,min)=>{let p;for(let i=0;i<200;i++){p=center(pickOne(reach));if(from.every(o=>D(o,p)>min))break}return p};
const isK=save.force||Math.random()*100<save.chance;save.chance=isK?10:Math.min(100,save.chance+15);store();
const gens=[];for(let i=0;i<5;i++)gens.push({...spot(gens,560),p:0});
const gates=[30,WW-30].map(x=>{const c=reach.map(center).reduce((a,b)=>Math.hypot(b.x-x,b.y-WH/2)<Math.hypot(a.x-x,a.y-WH/2)?b:a);return{...c,p:0,open:false}});
const home=spot(gens,100),surv=[];
for(let i=0;i<5;i++){const me=!isK&&i==0,type=me?save.s:pickOne([0,1,2,3,4]);surv.push(actor(spot([],0),{me,type,hp:2,st:100,bleed:0,help:0,out:false,dead:false,ab:me?save.load:[],name:me?'You':SURV[type][0]}));const s=surv[i];s.x=home.x+R(30,-30);s.y=home.y+R(30,-30);collide(s)}
const kt=isK?save.k:pickOne([0,1,2]),k=actor(spot([home],800),{me:isK,type:kt,atk:0,wind:0,sense:0,unstop:0,blind:0,lunge:0});
S={surv,k,me:isK?k:surv[0],gens,gates,t:300,blood:[],traps:[],fx:[],shots:[],auras:[],decoys:[],fakes:[],pops:[],beat:0,music:0,stuns:0,smoke:0,shake:0};
keys={};held={};stick={x:0,y:0};state='play';$('ui').hidden=true;labels();$('pad').hidden=false;yaw=Math.atan2(WH/2-S.me.y,WW/2-S.me.x);build3D();pop(S.me,isK?'You are the KILLER':'Survive. Repair 4 generators',true)}
const pop=(p,text,big)=>S.pops.push({x:p.x,y:p.y-24,text,t:big?3:1.6,big});
function stun(sec,by){const k=S.k;if(k.unstop>0)return pop(k,'Unstoppable');k.stun=sec;k.phase=0;k.wind=0;tone(900,100,.4,.2,0,'square');if(by.me){save.coins+=25;S.stuns++;store();pop(k,'+25 Coins! Stun Bonus',true)}}
function hurt(s){if(s.hp<=0||s.out||s.dead||s.shield>0)return;s.hp--;s.boost=s.ab.includes('wind')?3:1.2;hiss(.3,.25);tone(500,120,.35,.15,0,'sawtooth');if(s.hp==0){s.bleed=s.ab.includes('tough')?70:45;s.help=0;pop(s,s.name+' is down',true)}}
const myKey=()=>S.me==S.k?'k'+S.k.type:'s'+S.me.type,level=key=>save.lv[key]||(save.lv[key]=[1,0]),need=L=>10+(L-1)*2;
function gain(key,xp){const l=level(key),old=l[0];l[1]+=xp;while(l[1]>=need(l[0])){l[1]-=need(l[0]);l[0]++}return l[0]>old?(Math.floor(l[0]/25)>Math.floor(old/25)&&l[0]<=100?'Level '+l[0]+'! Milestone skin unlocked':'Level '+l[0]+'!'):''}
function reward(){save.coins+=10;S.moves=(S.moves||0)+1;const up=gain(myKey(),5);pop(S.me,'+10 Coins | +5 XP');if(up)pop(S.me,up,true);store()}
function ability(i){const m=S.me,k=S.k;if(m.cd[i]>0||m.stun>0||m.root>0||m.vault)return;
if(m==k){if(m.blind>0)return;killerPower(i);return reward()}
if(m.hp<=0||m.out)return;const id=m.ab[i];m.cd[i]=AB[id][3];reward();const cx=Math.cos(m.a),cy=Math.sin(m.a);
if(id=='dash'){spark(m,'#4df',30);move(m,cx*110,cy*110);tone(300,1200,.2)}
if(id=='decoy'){S.decoys.push(actor(m,{t:7,a:m.a,hp:1,type:m.type,decoy:true}));tone(700,300,.3)}
if(id=='beacon')S.auras.push({x:m.x,y:m.y,t:12});
if(id=='syringe'){m.boost=3.5;m.shield=2.5;tone(200,900,.4)}
if(id=='slam'){spark(m,'#fa4',60);hiss(.4,.3);if(D(m,k)<85)stun(3,m)}
if(id=='grapple'){near=walls.filter(w=>!w.low);const d=ray(m.x,m.y,m.a,320)-20;m.pull={x:m.x+cx*d,y:m.y+cy*d,t:.6};hiss(.2,.15)}
if(id=='emp')S.traps.push({x:m.x,y:m.y,by:m,kind:'emp'});
if(id=='mine')S.traps.push({x:m.x,y:m.y,by:m,kind:'mine'});
if(id=='clock'){m.clock=8;tone(300,900,.6,.1,0,'square')}
if(id=='cloak'){m.cloak=5;tone(900,200,.6)}}
function killerPower(i){const k=S.k,type=k.type;k.cd[i]=KILL[type][3+i][1];
if(type==0){if(i==0){k.lunge=.28;k.wind=.28;hiss(.3,.2)}else{k.sense=4;tone(100,300,.8,.2)}}
if(type==1){if(i==0){spark(k,'#636',50);for(let d=240;d>0;d-=20){const p={x:k.x+Math.cos(k.a)*d,y:k.y+Math.sin(k.a)*d};if(p.x>15&&p.y>15&&p.x<WW-15&&p.y<WH-15&&!walls.some(w=>p.x>w.x-13&&p.x<w.x+w.w+13&&p.y>w.y-13&&p.y<w.y+w.h+13)){k.x=p.x;k.y=p.y;k.think=0;break}}spark(k,'#636',50);tone(600,100,.5)}else{tone(1500,300,.9,.2,0,'sawtooth');for(const t of S.surv)if(!t.out&&!t.dead&&D(t,k)<400){S.fakes.push({x:t.x+R(70,-70),y:t.y+R(70,-70),a:R(TAU),t:5});t.confuse=1.5}}}
if(type==2){if(i==0){S.traps.push({x:k.x,y:k.y,kind:'bear'});tone(200,90,.15,.15,0,'square')}else{k.unstop=6;k.stun=0;tone(80,200,.7,.3,0,'sawtooth')}}}
function swing(){const k=S.k;if(k.atk>0||k.stun>0||k.blind>0)return;if(k.phase>0){k.phase=0;collide(k);k.atk=.6;return}k.atk=1.6;k.wind=.3;hiss(.12,.15)}
function strike(wide){const k=S.k;for(const s of S.surv){const a=Math.atan2(s.y-k.y,s.x-k.x)-k.a;if(s.hp>0&&!s.out&&D(s,k)<(wide?60:52)&&Math.cos(a)>(wide?-.1:.4)&&los(k,s)){hurt(s);k.atk=2;return true}}}
function go(e,target,speed,dt){e.think-=dt;if(e.think<=0||D(e,e.path)<8){e.path=bfs(e,target);e.think=.3}const t=D(e,target)<60&&los(e,target)?target:e.path,d=D(e,t);if(d<4)return;e.a=Math.atan2(t.y-e.y,t.x-e.x);const v=Math.min(speed*dt,d);move(e,Math.cos(e.a)*v,Math.sin(e.a)*v)}

/* survivor work shared by player and bots */
function work(s,dt){const rate=s.clock>0?2.2:1;
const ally=S.surv.find(o=>o!=s&&!o.dead&&!o.out&&o.hp<4&&D(o,s)<40);
if(ally){ally.help+=dt*(s.type==1?1.6:1)*(ally.defib>0?2:1)/(ally.hp?7:4);if(ally.help>=1){const was=ally.hp;ally.hp=was?was+1:2;ally.help=0;if(!was)ally.iframe=ally.defib>0?3:1.2;pop(ally,was?'Healed +1':'Revived')}return ally.help}
const gen=S.gens.find(o=>o.p<1&&D(o,s)<48);
if(gen&&done()<4){const n=gen.prevN||1;gen.n=(gen.n||0)+1;gen.p=Math.min(1,gen.p+dt/26*rate*(s.me?1:.7)*(n>2?2.1:n>1?1.65:1)/n);if(Math.random()<dt*5)tone(90,60,.08,s.me&&!(s.quiet>0)?.05:0);if(gen.p>=1){pop(gen,'Generator repaired '+done()+'/4',true);tone(220,880,.8,.15);if(done()>=4)pop(S.me,'Exit gates powered!',true)}return gen.p}
const gate=S.gates.find(o=>!o.open&&D(o,s)<55);
if(gate&&done()>=4){gate.p+=dt/4;if(gate.p>=1){gate.open=true;tone(150,600,1,.2)}return gate.p}
return null}
function vaultSpot(m){for(const w of walls){if(!w.low||Math.hypot(m.x-clamp(m.x,w.x,w.x+w.w),m.y-clamp(m.y,w.y,w.y+w.h))>22)continue;const wide=w.w>w.h,p=wide?{x:clamp(m.x,w.x+10,w.x+w.w-10),y:m.y<w.y+w.h/2?w.y+w.h+16:w.y-16}:{x:m.x<w.x+w.w/2?w.x+w.w+16:w.x-16,y:clamp(m.y,w.y+10,w.y+w.h-10)};if(wide?(m.x<w.x||m.x>w.x+w.w):(m.y<w.y||m.y>w.y+w.h))continue;const q={...p,phase:0};collide(q);if(Math.hypot(q.x-p.x,q.y-p.y)<1)return p}return null}
const done=()=>S.gens.filter(o=>o.p>=1).length;

function update(dt){const k=S.k,m=S.me;S.t-=dt;S.smoke-=dt;S.shake-=dt;
for(const e of[k,...S.surv]){e.cd[0]-=dt;e.cd[1]-=dt;e.stun-=dt;e.root-=dt;e.boost-=dt;e.confuse-=dt;e.cloak-=dt;e.shield-=dt;e.clock-=dt;if(e.phase>0){e.phase-=dt;if(e.phase<=0)collide(e)}}
k.atk-=dt;if(!k.me)k.st=Math.min(100,k.st+dt*9);k.sense-=dt;k.unstop-=dt;k.blind-=dt;
let ix=(keys.KeyD?1:0)-(keys.KeyA?1:0)+stick.x,iy=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+stick.y;if(keys.ArrowLeft)yaw-=dt*2.4;if(keys.ArrowRight)yaw+=dt*2.4;const il=Math.max(1,Math.hypot(ix,iy));ix/=il;iy/=il;if(m.confuse>0){ix=-ix;iy=-iy}
const act=keys.Space||held.act,run=keys.ShiftLeft||keys.ShiftRight||held.run,moving=Math.hypot(ix,iy)>.1;
{const c=Math.cos(yaw),n=Math.sin(yaw),fw=-iy,rt=ix;ix=c*fw-n*rt;iy=n*fw+c*rt}
const sprint=run&&moving&&m.st>1&&m.hp!==0;m.st=clamp(m.st+(sprint?-22:(m==k?14:12))*dt,0,100);
if(m.vault){const v=m.vault;v.t=Math.min(1,v.t+dt/.55);m.x=v.sx+(v.x-v.sx)*v.t;m.y=v.sy+(v.y-v.sy)*v.t;if(v.t>=1)m.vault=null}
else if(m.pull){const q=m.pull;q.t-=dt;m.a=Math.atan2(q.y-m.y,q.x-m.x);const d=Math.min(D(m,q),520*dt);move(m,Math.cos(m.a)*d,Math.sin(m.a)*d);if(q.t<=0||D(m,q)<6)m.pull=null}
else if(!m.out&&!m.dead&&m.stun<=0&&m.root<=0&&!(m==k&&k.lunge>0)){if(moving)m.a=Math.atan2(iy,ix);let v;
if(m==k){v=KILL[k.type][2]*(sprint?1.25:1)*(k.slow>0?.55:1)*(k.rush>0?1.35:1);if(act){if(!moving)m.a=yaw;swing()}}
else v=m.hp<=0?28:(sprint?178:115)*(m.boost>0?1.35:1)*(m.slow>0?.55:1);
move(m,ix*v*dt,iy*v*dt);
if(m!=k&&act&&m.hp>0){const spot=vaultSpot(m);if(spot){m.vault={sx:m.x,sy:m.y,...spot,t:0};m.a=Math.atan2(spot.y-m.y,spot.x-m.x);hiss(.15,.1)}}}
S.bar=null;if(m!=k&&m.hp>0&&act&&!moving&&!m.out)S.bar=work(m,dt);
/* survivor bots */
for(const s of S.surv){if(s.out||s.dead)continue;
if(s.hp<=0){s.bleed-=dt;if(s.bleed<=0){s.dead=true;playDefeatSfx();pop(s,s.name+' was lost',true);continue}}
else if(s.hp<4&&!(s.cloak>0)&&moving&&Math.random()<dt*3)S.blood.push({x:s.x+R(8,-8),y:s.y+R(8,-8),t:9});
if(!window.SANDBOX&&S.gates.some(o=>o.open&&D(o,s)<45)&&s.hp>0){s.out=true;pop(s,s.name+' escaped',true);continue}
if(s.me||s.dummy||s.hp<=0||s.root>0)continue;
const spd=(s.confuse>0?60:105)*(s.boost>0?1.35:1)*(s.slow>0?.55:1);
if(D(s,k)<190&&k.blind<=0&&(los(s,k)||D(s,k)<90)){if(!s.flee||D(s,s.flee)<50||D(s.flee,k)<200){let best=null,score=-1e9;for(let i=0;i<14;i++){const c=Math.random()*grid.length|0;if(grid[c])continue;const p=center(c),v=D(p,k)-D(p,s)*.8;if(v>score){score=v;best=p}}s.flee=best;s.think=0}go(s,s.flee||k,D(s,k)<130?spd*1.3:spd,dt);continue}
s.flee=null;const fallen=S.surv.find(o=>o!=s&&o.hp<=0&&!o.dead&&D(o,k)>160);let t=fallen;
if(!t)t=done()<4?pickGen(s):S.gates.find(o=>o.open)||[...S.gates].sort((a,b)=>D(a,s)-D(b,s))[0];
if(S.gens.includes(t))atGen(s,t,spd,dt);else if(D(t,s)>34)go(s,t,spd,dt);else work(s,dt)}
/* killer bot */
if(!k.me&&!k.dummy&&k.stun<=0&&k.lunge<=0){const seen=k.blind>0?[]:[...S.surv,...S.decoys].filter(s=>s.hp>0&&!s.out&&!s.dead&&D(s,k)<330&&!((s.cloak>0||inCloud(s))&&D(s,k)>30)&&los(k,s)).sort((a,b)=>D(a,k)-D(b,k));
if(seen[0]){k.goal={x:seen[0].x,y:seen[0].y};const d=D(k,seen[0]);go(k,seen[0],KILL[k.type][2]*(k.st>10?(k.st-=dt*15,1.04):.88)*(k.slow>0?.55:1)*(k.rush>0?1.35:1),dt);if(d<46){k.a=Math.atan2(seen[0].y-k.y,seen[0].x-k.x);swing()}
if(k.type==0&&d>60&&d<130&&k.cd[0]<=0&&k.atk<=0)killerPower(0);if(k.type==1&&d<200&&k.cd[1]<=0)killerPower(1);if(k.type==2&&d<150&&k.cd[1]<=0)killerPower(1)}
else{if(!k.goal||D(k,k.goal)<50){const alive=S.surv.filter(s=>s.hp>0&&!s.out&&!s.dead);k.goal=Math.random()<.45&&alive.length?{...center(cellOf(pickOne(alive)))}:{...pickOne(S.gens)};if(k.type==2&&k.cd[0]<=0)killerPower(0)}go(k,k.goal,KILL[k.type][2]*(S.lms?1:.8)*(k.slow>0?.55:1)*(k.rush>0?1.35:1),dt);if(k.type==1&&k.cd[0]<=0&&Math.random()<dt*.2)killerPower(0);if(k.type==0&&k.cd[1]<=0)killerPower(1)}}
if(k.lunge>0){k.lunge-=dt;move(k,Math.cos(k.a)*360*dt,Math.sin(k.a)*360*dt);if(strike(true)){k.lunge=0;k.wind=0}}
if(k.wind>0){k.wind-=dt;if(k.wind<=0&&k.lunge<=0)strike(k.type==0)}
S.traps=S.traps.filter(t=>{if(t.kind=='bear'){const v=S.surv.find(v=>v.hp>0&&!v.out&&D(v,t)<20);if(v){v.root=2.5;hurt(v);tone(150,50,.3,.3,0,'square');return false}}else if(D(k,t)<(t.kind=='emp'?110:30)&&los(k,t)){stun(t.kind=='emp'?2.5:3,t.by);if(t.kind=='mine')k.blind=3;spark(t,'#8ef',60);return false}return true});
for(const d of S.decoys){d.t-=dt;move(d,Math.cos(d.a)*150*dt,Math.sin(d.a)*150*dt);if(D(d,k)<40)d.t=0}
S.decoys=S.decoys.filter(d=>d.t>0);S.fakes=S.fakes.filter(o=>(o.t-=dt)>0);
for(const p of S.shots){p.t-=dt;p.x+=Math.cos(p.a)*380*dt;p.y+=Math.sin(p.a)*380*dt;if(p.t<=0||D(p,k)<30||walls.some(w=>!w.low&&p.x>w.x&&p.x<w.x+w.w&&p.y>w.y&&p.y<w.y+w.h)){p.t=0;S.fx.push({x:p.x,y:p.y,t:.4,r:100,col:'255,255,220'});hiss(.4,.3);if(D(p,k)<90){stun(3,p.by);k.blind=3}}}
for(const a of S.auras){a.t-=dt;for(const s of S.surv)if(s.hp>0&&s.hp<4&&!s.dead&&D(s,a)<70){s.help+=dt/5;if(s.help>=1){s.hp++;s.help=0;pop(s,'Healed')}}}
for(const l of['shots','auras','fx','blood','pops']){for(const o of S[l])if(l=='blood'||l=='fx'||l=='pops')o.t-=dt;S[l]=S[l].filter(o=>o.t>0)}
/* tension */
const dist=m==k||k.dummy?999:D(m,k);if(dist<420&&!m.dead&&!m.out){S.beat-=dt;if(S.beat<=0){S.beat=.3+dist/500;tone(70,35,.14,.35);tone(60,30,.14,.25,.14)}}
if(dist<230||m==k&&S.surv.some(s=>s.hp>0&&!s.out&&D(s,k)<230)){S.music-=dt;if(S.music<=0){S.music=.22;S.n=(S.n||0)+1;const f0=[55,55,65,55,73,55,65,52][S.n%8];tone(f0,f0,.2,.07,0,'sawtooth');if(S.n%4==0)tone(f0*8,f0*7.5,.3,.025,0,'square')}}
if(m.out)return finish('surv');
const left=S.surv.filter(s=>!s.out&&!s.dead),escaped=S.surv.filter(s=>s.out).length;
if(!left.some(s=>s.hp>0))finish(escaped?'surv':'killer');else if(S.t<=0)finish(escaped?'surv':'draw')}
function finish(win){state='end';$('pad').hidden=true;const won=S.me==S.k?win=='killer':win=='surv';if(won){save.coins+=100;gain(myKey(),50)}store();tone(won?300:200,won?900:50,1.2,.15);
screen(`<h1>${won?'Victory':win=='draw'?'Time is up':'Defeat'}</h1><p>${win=='killer'?'The killer caught everyone.':win=='surv'?'Survivors escaped through the gate.':'Nobody won this one.'}</p><p>Win bonus: +${won?100:0} coins<br>Win XP: +${won?50:0}<br>Move rewards: ${S.moves||0} × (+10 coins, +5 XP)<br>Level: ${level(myKey())[0]}<br>Stun bonuses: ${S.stuns} × 25 = +${S.stuns*25} coins<br>Killer chance next round: ${save.force?'forced':save.chance+'%'}</p><button data-a="tab:play" class="on">Back to lobby</button>`)}

/* lobby */
let tab='play',votes=null,prev=null;
function screen(h){$('ui').innerHTML=h;$('ui').hidden=false}
const eq=key=>save.eq[key]||0,owned=key=>save.skins[key]||[0],unlocked=(key,n)=>n==0||(n<6?owned(key).includes(n):level(key)[0]>=(n-5)*25);
function lobby(){state='lobby';const btn=(a,t,on,off)=>`<button data-a="${a}" class="${on?'on':''}" ${off?'disabled':''}>${t}</button>`;prev=prev||{key:'s'+save.s,skin:eq('s'+save.s)};
const key=prev.key,isS=key[0]=='s',i=+key[1],list=isS?SURV:KILL,have=save[isS?'surv':'kill'].includes(i),[L,xp]=level(key);
let h=`<div><b>${list[i][0]}</b> · Level ${L} · XP ${xp}/${need(L)} <progress value="${xp}" max="${need(L)}"></progress></div><div>`+['play','load','shop'].map((t,n)=>btn('tab:'+t,['Play / Vote','Loadout & Skins','Shop'][n],tab==t)).join('')+'</div>';
if(tab=='play')h+=`<p>Killer chance: <b>${save.chance}%</b></p><div class="row">${MAPS.map((m,n)=>btn('vote:'+n,`<b>${m[0]}</b><br>${m[1]}${votes?'<br>Votes: '+votes[n]:''}`)).join('')}</div>${btn('force','Test as Killer: '+(save.force?'on':'off'),save.force)}${btn('touch','Touch: '+(touch?'on':'off'),touch)}<p>WASD move, drag or arrows for camera, Shift sprint, Space vault or interact, 1, 2 and 3 abilities. Each ability use pays 10 coins and 5 XP.</p>`;
if(tab=='load')h+='<p>Survivor '+save.surv.map(n=>btn('s:'+n,SURV[n][0],save.s==n)).join('')+'<br>Killer '+save.kill.map(n=>btn('k:'+n,KILL[n][0],save.k==n)).join('')+`</p><p>${SURV[save.s][0]} kit: all three are equipped (keys 1, 2, 3)</p>`+Object.keys(AB).filter(a=>AB[a][2]==save.s).map(a=>btn('ab:'+a,`<b>${AB[a][0]}</b><br>${AB[a][1]}`,1)).join('')+`<p>Skins for ${list[i][0]}</p>`+[0,1,2,3,4,5,6,7,8,9].map(n=>{const ok=unlocked(key,n);return btn('wear:'+n,skinName(key,n)+(ok?'':n<6?' (shop)':' (Lv '+(n-5)*25+')'),eq(key)==n,!ok)}).join('');
if(tab=='shop'){h+='<p>'+SURV.map((c,n)=>btn('see:s'+n,c[0],key=='s'+n)).join('')+KILL.map((c,n)=>btn('see:k'+n,c[0],key=='k'+n)).join('')+'</p>';
if(!have)h+=btn('buy',`Unlock ${list[i][0]}: ${list[i][1]} coins`,0,save.coins<list[i][1]);
h+='<p>Skins (tap to preview)</p>'+[0,1,2,3,4,5,6,7,8,9].map(n=>btn('skin:'+n,skinName(key,n)+(n>0&&n<6&&!unlocked(key,n)?': '+PRICE[n]:''),prev.skin==n)).join('');
if(have)h+='<p>'+(unlocked(key,prev.skin)?btn('equip','Equip skin',0,eq(key)==prev.skin):prev.skin<6?btn('getskin',`Buy for ${PRICE[prev.skin]} coins`,0,save.coins<PRICE[prev.skin]):`Unlocks free at level ${(prev.skin-5)*25}`)+'</p>'}
screen(h);showHero()}
$('ui').onclick=e=>{const b=e.target.closest('button');if(!b||state=='voting')return;audio();const[a,x]=b.dataset.a.split(':'),see=k=>prev={key:k,skin:eq(k)};
if(a=='tab'){tab=x;votes=null}if(a=='force')save.force=!save.force;if(a=='touch')touch=!touch;if(a=='s'){save.s=+x;see('s'+x)}if(a=='k'){save.k=+x;see('k'+x)}
if(a=='ab'&&!save.load.includes(x))save.load=[save.load[1],x];
if(a=='see')see(x);if(a=='skin')prev.skin=+x;if(a=='wear'&&unlocked(prev.key,+x))save.eq[prev.key]=prev.skin=+x;if(a=='equip')save.eq[prev.key]=prev.skin;
if(a=='getskin'){const c=PRICE[prev.skin];if(save.coins>=c){save.coins-=c;save.skins[prev.key]=[...owned(prev.key),prev.skin];save.eq[prev.key]=prev.skin;tone(988,1319,.3)}}
if(a=='buy'){const t=prev.key[0]=='s',i=+prev.key[1],c=(t?SURV:KILL)[i][1],l=save[t?'surv':'kill'];if(save.coins>=c&&!l.includes(i)){save.coins-=c;l.push(i);tone(988,1319,.3)}}
if(a=='vote'){votes=MAPS.map(()=>0);votes[x]++;for(let i=0;i<5;i++)votes[Math.random()*MAPS.length|0]++;lobby();state='voting';const top=Math.max(...votes),win=pickOne([...MAPS.keys()].filter(i=>votes[i]==top));$('ui').insertAdjacentHTML('afterbegin',`<h1>${MAPS[win][0]}</h1>`);$('ui').scrollTop=0;setTimeout(()=>{votes=null;prev=null;start(win)},1800);return}
store();lobby()};
/* input */
for(const[id,r,b]of[['act',14,24],['run',96,14],['a1',14,108],['a2',96,98]]){const e=document.createElement('button');e.id=id;e.style.cssText=`right:${r}px;bottom:calc(${b}px + env(safe-area-inset-bottom,0px))`;
e.onpointerdown=v=>{v.preventDefault();audio();e.setPointerCapture(v.pointerId);if(state!='play')return;if(id=='a1')ability(0);else if(id=='a2')ability(1);else held[id]=true};
e.onpointerup=e.onpointercancel=()=>held[id]=false;$('pad').appendChild(e)}
function labels(){const k=S.me==S.k;$('run').textContent='Sprint';$('act').textContent=k?'Attack':'Interact';[0,1].forEach(i=>$('a'+(i+1)).textContent=k?KILL[S.k.type][3+i][0]:AB[S.me.ab[i]][0])}
let joy=null,look=null,yaw=0;
C.addEventListener('pointerdown',e=>{C.setPointerCapture(e.pointerId);if(touch&&!joy&&e.clientX<innerWidth/2)joy={id:e.pointerId,x:e.clientX,y:e.clientY};else look={id:e.pointerId,x:e.clientX}});
C.addEventListener('pointermove',e=>{if(look&&look.id==e.pointerId){yaw+=(e.clientX-look.x)*.008;look.x=e.clientX}if(!joy||joy.id!=e.pointerId)return;const x=(e.clientX-joy.x)/50,y=(e.clientY-joy.y)/50,l=Math.max(1,Math.hypot(x,y));stick={x:x/l,y:y/l}});
for(const n of['pointerup','pointercancel'])C.addEventListener(n,e=>{if(look&&look.id==e.pointerId)look=null;if(joy&&joy.id==e.pointerId){joy=null;stick={x:0,y:0}}});
for(const n of['contextmenu','gesturestart','dblclick'])document.addEventListener(n,e=>e.preventDefault());
addEventListener('keydown',e=>{if(state!='play')return;e.preventDefault();audio();keys[e.code]=true;if(!e.repeat){if(e.code=='Digit1')ability(0);if(e.code=='Digit2')ability(1)}});
addEventListener('keyup',e=>keys[e.code]=false);addEventListener('blur',()=>{keys={};held={};joy=null;stick={x:0,y:0}});

/* 3D */
const T3=THREE,ren=new T3.WebGLRenderer({canvas:$('gl'),antialias:true}),scene=new T3.Scene(),cam=new T3.PerspectiveCamera(65,1,.1,120),K=1/20,V=new T3.Vector3;
ren.shadowMap.enabled=true;ren.shadowMap.type=T3.PCFSoftShadowMap;scene.fog=new T3.FogExp2(0x101820,.035);scene.background=scene.fog.color;
function resize(){const d=Math.min(devicePixelRatio||1,2);ren.setPixelRatio(d);ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();C.width=innerWidth*d;C.height=innerHeight*d;g.setTransform(d,0,0,d,0,0)}
addEventListener('resize',resize);resize();
const mats={},M=(c,o)=>mats[c+JSON.stringify(o||0)]||(mats[c+JSON.stringify(o||0)]=new T3.MeshStandardMaterial({color:c,roughness:.75,metalness:.1,...o}));
const BOX=new T3.BoxGeometry(1,1,1),CYL=new T3.CylinderGeometry(.5,.5,1,12),CONE=new T3.ConeGeometry(.5,1,10),BALL=new T3.SphereGeometry(.5,14,10),RING=new T3.TorusGeometry(.5,.08,6,20);
function P(parent,geo,mat,x,y,z,sx,sy,sz){const o=new T3.Mesh(geo,mat);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=o.receiveShadow=true;parent.add(o);return o}
/* rigs face +x; one builder per character */
const DEF={s0:['#1c6f8c','#4df3ff'],s1:['#e8eef2','#22d3ee'],s2:['#8a4b1c','#ffb347'],s3:['#8c7d1e','#ffe14d'],s4:['#2a1f3d','#b58cff'],k0:['#3a2a22','#ff2a1a'],k1:['#2a2350','#59f3ff'],k2:['#3b332c','#ff8a1e']};
function rig(key,skin){const killer=key[0]=='k',id=+key[1],shop=skin>0&&skin<6?SHOP[key][skin-1]:0,tier=skin>5?skin-5:0,base=shop?shop[1]:DEF[key][0],acc=shop?shop[2]:DEF[key][1],
body=M(base,{roughness:.75,metalness:.15}),armor=M(base,{roughness:.35,metalness:.75}),dk=M('#15141a'),steel=M('#c8d0d8',{metalness:.9,roughness:.25}),skinM=M('#d9a878'),bone=M('#e8e2d2',{roughness:.5}),
glowM=M(acc,{emissive:acc,emissiveIntensity:.8}),prestige=M(id%2?'#241040':'#e8b838',{metalness:.95,roughness:.22,emissive:id%2?'#3a1470':'#3a2800'});
const g=new T3.Group,hips=new T3.Group;g.add(hips);const u={anim:[],ult:[],hips,legs:[],arms:[],flow:[],tend:[],killer,lean:0,float:0,drone:null,always:false,rate:.25,trail:skin?acc:null,gait:0,smoothA:0};
const B=(m,x,y,z,a,b,c,par=hips)=>P(par,BOX,m,x,y,z,a,b,c),C3=(m,x,y,z,a,b,c,par=hips)=>P(par,CYL,m,x,y,z,a,b,c),S3=(m,x,y,z,a,b,c,par=hips)=>P(par,BALL,m,x,y,z,a,b,c),N=(m,x,y,z,a,b,c,par=hips)=>P(par,CONE,m,x,y,z,a,b,c);
const limb=(x,y,z,m,len,w,end,ew)=>{const l=new T3.Group;l.position.set(x,y,z);C3(m,0,-len*.25,0,w,len*.5,w,l);C3(m,0,-len*.73,0,w*.85,len*.46,w*.85,l);S3(armor,0,-len*.5,0,w,w,w,l);B(end,.04,-len,0,ew,ew*.7,ew*.85,l);hips.add(l);return l};
const wide=[.46,.54,.82,.54,.48,.56,.5,.86][killer?5+id:id],tall=killer&&id!=1?1.12:1,end=killer?(id==1?bone:dk):skinM;
if(!(killer&&id==1))u.legs=[-1,1].map(n=>limb(0,.95,n*wide*.3,dk,.9,wide*.36,id==2?armor:dk,!killer&&id==2?.38:.28));
u.arms=[-1,1].map(n=>limb(0,1.75*tall,n*(wide*.5+.14),body,.84*tall,id==2?.27:.17,end,.2));
C3(body,0,1.42*tall,0,.42,.76*tall,wide);B(armor,.07,1.55*tall,0,.34,.4,wide*.82);C3(dk,0,1.02,0,.44,.14,wide*1.02);
const hy=2.14*tall;S3(killer?dk:skinM,.02,hy,0,.44,.48,.42);
const eyes=(y,w,h)=>[-.09,.09].forEach(z=>B(glowM,.23,y,z,.03,h,w));
if(key=='s0'){B(glowM,.22,hy+.03,0,.06,.11,.4);S3(body,-.05,hy+.1,0,.5,.36,.48);for(const n of[-.14,.14]){const t=new T3.Group;t.position.set(-.2,1.82,n);B(glowM,-.35,0,0,.7,.04,.12,t);hips.add(t);u.flow.push(t)}for(const l of u.legs){B(steel,-.02,-.78,0,.26,.22,.24,l);N(glowM,-.18,-.86,0,.12,.22,.12,l).rotation.z=1.9}P(u.arms[1],RING,glowM,0,-.68,0,.34,.34,.3).rotation.x=1.57}
if(key=='s1'){B(M('#f4f7f8'),-.36,1.48,0,.32,.68,.56);B(glowM,-.54,1.48,0,.03,.4,.12);B(glowM,-.54,1.48,0,.03,.12,.4);for(const a of u.arms){S3(M('#f4f7f8'),0,0,0,.36,.24,.36,a);B(glowM,0,.12,0,.2,.03,.06,a);B(glowM,0,.12,0,.06,.03,.2,a)}B(glowM,.22,hy+.04,0,.05,.08,.34);B(M('#f4f7f8'),.2,hy-.1,0,.08,.18,.3);S3(M('#f4f7f8'),0,hy+.14,0,.48,.3,.46);u.drone=new T3.Group;S3(steel,0,0,0,.24,.16,.24,u.drone);S3(glowM,.11,0,0,.07,.07,.07,u.drone);B(dk,0,.1,0,.42,.02,.05,u.drone);g.add(u.drone)}
if(key=='s2'){for(const n of[-1,1]){S3(armor,0,1.86,n*.55,.54,.38,.46);N(steel,0,2.1,n*.55,.14,.26,.14)}for(const a of u.arms){C3(armor,0,-.66,0,.38,.44,.38,a);B(steel,.1,-.86,0,.34,.26,.34,a);B(glowM,.28,-.86,0,.03,.06,.26,a)}for(let n=0;n<9;n++){const a=n*.7;N(steel,Math.cos(a)*.28,1.02,Math.sin(a)*.46,.09,.18,.09).rotation.set(Math.sin(a)*1.57,0,-Math.cos(a)*1.57)}for(let n=0;n<4;n++)B(M('#3a1a0a'),-.14+n*.1,hy+.3,0,.09,.18-n*.02,.07)}
if(key=='s3'){for(const n of[-.17,.17]){B(M('#4a3018'),.25,1.5,n,.04,.66,.07);P(hips,RING,steel,.22,hy+.18,n*.65,.2,.2,.3).rotation.y=1.57;S3(glowM,.23,hy+.18,n*.65,.04,.13,.13)}S3(M('#e8c020',{metalness:.4}),-.02,hy+.2,0,.5,.3,.5);B(armor,-.36,1.45,0,.3,.6,.52);for(const n of[-.2,.2]){C3(steel,-.42,2.1,n,.04,.8,.04);S3(glowM,-.42,2.52,n,.09,.09,.09)}C3(steel,-.54,1.4,0,.12,.55,.12);B(dk,.02,-.62,.11,.26,.3,.06,u.arms[0]);B(glowM,.02,-.62,.145,.2,.22,.01,u.arms[0])}
if(key=='s4'){N(body,-.05,hy+.16,0,.72,.7,.68);S3(dk,.08,hy,0,.4,.42,.38);eyes(hy+.03,.1,.025);for(let n=0;n<6;n++){const t=new T3.Group;t.position.set(-.22,1.82,-.3+n*.12);B(body,-.05,-.55-(n%2)*.14,0,.04,1.1+(n%2)*.28,.12,t);hips.add(t);u.flow.push(t)}for(const n of[-.3,0,.3])B(M('#3a2a1a'),.2,.98,n,.14,.18,.16);u.trail=u.trail||'#3a2a55';u.always=true}
if(key=='k0'){u.lean=-.32;S3(bone,.14,hy,0,.3,.46,.36);eyes(hy+.05,.08,.06);B(dk,.3,hy+.1,.04,.01,.3,.015).rotation.x=.4;for(let n=0;n<4;n++)B(dk,.29,hy-.13,-.09+n*.06,.02,.09,.015);for(let n=0;n<11;n++){const t=new T3.Group;t.position.set(n<7?-.22:.2,1.3,n<7?-.3+n*.1:(n<9?-.3:.3)+(n%2)*.08);B(body,0,-.45,0,.05,.9+(n%3)*.16,.1,t);hips.add(t);u.flow.push(t)}for(const n of[-1,1])N(body,-.06,2.12,n*.24,.2,.4,.2);const a=u.wpn=new T3.Group;u.arms[1].add(a);C3(dk,.08,-.98,0,.09,.3,.09,a).rotation.z=1.57;B(steel,.76,-.98,0,1.2,.22,.05,a);for(let n=0;n<6;n++)N(steel,.35+n*.18,-.82,0,.1,.16,.05,a);u.trail=u.trail||'#2a0508';u.always=true}
if(key=='k1'){u.float=.45;N(body,-.04,hy+.18,0,.8,.8,.74);eyes(hy,.09,.05);N(body,0,1.15,0,.75,.9,.75).rotation.x=Math.PI;S3(glowM,.2,1.55,0,.16,.3,.26);for(let n=0;n<8;n++){const t=new T3.Group,a=n*.785;t.position.set(Math.cos(a)*.2,1,Math.sin(a)*.2);N(M(base,{transparent:true,opacity:.75}),0,-.55,0,.17,1.2+(n%3)*.2,.17,t).rotation.x=Math.PI;hips.add(t);u.tend.push(t)}for(const a of u.arms)for(const n of[-.09,0,.09])N(bone,.12,-1.08,n,.05,.34,.05,a).rotation.z=2.4;u.trail=acc;u.always=true}
if(key=='k2'){const iron=M('#3a3a40',{metalness:.9,roughness:.45});for(let n=0;n<10;n++){const a=n*.628;C3(iron,Math.cos(a)*.3,hy,Math.sin(a)*.3,.035,.68,.035)}for(const y of[-.34,.34])P(hips,RING,iron,0,hy+y,0,.62,.62,.7).rotation.x=1.57;eyes(hy,.1,.05);for(const n of[-1,1]){B(armor,0,2.08,n*.58,.62,.3,.46);for(let c=0;c<4;c++)P(hips,RING,iron,.24,1.9-c*.14,n*(.5-c*.11),.16,.16,.3).rotation.y=c%2*1.57}for(let n=0;n<3;n++)B(M('#ff7a10',{emissive:'#ff5500'}),.25,1.62-n*.13,0,.03,.06,.44);const a=u.wpn=new T3.Group;u.arms[1].add(a);C3(dk,.55,-.94,0,.1,1.5,.1,a).rotation.z=1.57;B(iron,1.3,-.94,0,.5,.6,.55,a);for(const[x,y,z,rx,rz]of[[1.3,-.54,0,0,0],[1.3,-1.34,0,0,3.14],[1.65,-.94,0,0,-1.57],[1.3,-.94,.37,1.57,0],[1.3,-.94,-.37,-1.57,0]])N(steel,x,y,z,.18,.3,.18,a).rotation.set(rx,0,rz)}
dress3d({key,skin,tier,u,g,hips,B,C3,S3,N,hy,tall,wide,acc,body,armor,dk,steel,bone,glowM,prestige});
if(killer)g.scale.setScalar(id==2?1.32:1.18);g.userData=u;return g}

/* Smooth 60/120fps interpolated pose animation */
const lerp=(a,b,t)=>a+(b-a)*t;
function pose(o,t,move,e,dt=.016){
  o.userData.anim.forEach(f=>f(t*(o.userData.boost||1)));
  const u=o.userData,blend=1-Math.exp(-16*Math.min(.05,dt||.016));
  const targetGait=move?1:0;
  u.gait=lerp(u.gait||0,targetGait,blend);
  const w=u.gait,s=Math.sin(t*11)*.78*w;
  u.legs.forEach((l,n)=>{
    const tgt=n?-s:s;
    l.rotation.z=lerp(l.rotation.z,tgt,blend);
  });
  let arm0Tgt=-s*.7+u.lean*-.6,arm1Tgt=s*.7+(u.killer?.35:0);
  if(e){
    if(e.wind>0)arm1Tgt=2.7;
    else if(e.atk>1.1)arm1Tgt=.15;
    if(e.help>0||(S.bar!=null&&e==S.me))arm0Tgt=arm1Tgt=1.2+Math.sin(t*14)*.2;
    if(e.cast>0){arm0Tgt=e.pose[0];arm1Tgt=e.pose[1]}
  }
  u.arms[0].rotation.z=lerp(u.arms[0].rotation.z,arm0Tgt,blend);
  u.arms[1].rotation.z=lerp(u.arms[1].rotation.z,arm1Tgt,blend);
  const bobY=Math.abs(s)*.09+(u.float?u.float*.5+Math.sin(t*2.4)*.12:Math.sin(t*2.4)*.015);
  u.hips.position.y=lerp(u.hips.position.y,bobY,blend);
  u.hips.scale.y=1+Math.sin(t*2.4)*.012;
  u.hips.rotation.z=lerp(u.hips.rotation.z,u.lean-w*.14,blend);
  u.flow.forEach((f,n)=>{
    const ft=-(w*.85+.08)-Math.sin(t*(w>.3?9:2.2)+n)*.12;
    f.rotation.z=lerp(f.rotation.z,ft,blend);
  });
  u.tend.forEach((f,n)=>{
    f.rotation.z=lerp(f.rotation.z,-(w*.5)+Math.sin(t*3+n)*.3,blend);
    f.rotation.x=lerp(f.rotation.x,Math.cos(t*2.3+n)*.3,blend);
  });
  if(u.drone){
    u.drone.position.set(-.1+Math.sin(t*1.7)*.15,2.55+Math.sin(t*3)*.1,.65);
    u.drone.rotation.y=t;
  }
}
const bits=[...Array(160)].map(()=>{const o=P(scene,BOX,M('#ffffff'),0,-9,0,.09,.09,.09);o.castShadow=false;return{o,l:0,vx:0,vy:0,vz:0}});let bi=0;
const glow={},G=c=>glow[c]||(glow[c]=new T3.MeshBasicMaterial({color:c}));
function spark(e,c,n,y=1){while(n--){const b=bits[bi=(bi+1)%160];b.o.material=G(c);b.o.position.set(e.x*K+R(.4,-.4),y+R(.5),e.y*K+R(.4,-.4));b.vx=R(2,-2);b.vy=R(2.5);b.vz=R(2,-2);b.l=R(.9,.3)}}
const hemi=new T3.HemisphereLight(0x8899cc,0x221a14,.55),moon=new T3.DirectionalLight(0xaabbee,.55),torch=new T3.SpotLight(0xfff0cc,1.6,26,.5,.5),pl=[...Array(6)].map(()=>new T3.PointLight(0xffaa66,0,14));
moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-25,right:25,top:25,bottom:-25,far:90});moon.shadow.bias=-.001;scene.add(hemi,moon,moon.target,torch,torch.target,...pl);
let world=new T3.Group,dyn=new Map,fixed=[],camPos=new T3.Vector3,camLook=new T3.Vector3,camInit=false;scene.add(world);
function clear(){scene.remove(world);for(const o of dyn.values())scene.remove(o);dyn=new Map;world=new T3.Group;scene.add(world);fixed=[];heroObj=null;camInit=false}
function floorTex(col,tile){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=col;x.fillRect(0,0,64,64);for(let i=0;i<500;i++){x.fillStyle=i%2?'#ffffff14':'#00000022';x.fillRect(R(64),R(64),2,2)}x.strokeStyle='#0006';if(tile==1)x.strokeRect(0,0,64,64);if(tile==2)for(let y=0;y<64;y+=16)x.strokeRect(-1,y,66,16);const t=new T3.CanvasTexture(c);t.wrapS=t.wrapT=T3.RepeatWrapping;t.repeat.set(24,18);return t}
const WC={cabin:'#6b4527',log:'#6a4a2a',ward:'#8a949a',bed:'#c8d0d8',warehouse:'#56606a',box0:'#8a382c',box1:'#2c5a88',box2:'#5c7030',crate:'#8a6a3a',edge:'#14181a',core:'#18342c',reactor:'#3c4650',pipe:'#8a6a20',pillar:'#8d9aa6',ruin:'#66727e',ice:'#a8d8ee'};
function build3D(){clear();const map=MAPS[mapId];scene.fog.color.set(['#101c18','#14151c','#1a2630','#07140f','#27384a'][mapId]);scene.fog.density=[.045,.035,.042,.032,.045][mapId];
const fm=new T3.MeshStandardMaterial({map:floorTex(['#24361f','#4a4d52','#4a3a2a','#262b30','#8ea3b5'][mapId],mapId),roughness:.95});P(world,BOX,fm,WW*K/2,-.25,WH*K/2,WW*K,.5,WH*K).castShadow=false;
for(const w of walls){const x=(w.x+w.w/2)*K,z=(w.y+w.h/2)*K,sx=w.w*K,sz=w.h*K;
if(w.type=='pillar'){P(world,CYL,M(WC.pillar),x,2.2,z,sx,4.4,sz);P(world,BOX,M('#eef6ff'),x,4.5,z,sx*1.3,.3,sz*1.3);continue}
if(w.type=='tree'){P(world,CYL,M('#4a3020'),x,1.2,z,.6,2.4,.6);for(let n=0;n<3;n++)P(world,CONE,M(n%2?'#1f4a2a':'#173a22'),x,2.6+n*.95,z,2.8-n*.6,1.8,2.8-n*.6);continue}
const h=w.low?.9:w.type=='edge'?2.5:3.2;P(world,BOX,M(WC[w.type]),x,h/2,z,sx,h,sz);
if(w.low){const wide=w.w>w.h;for(const n of[-.5,.5])P(world,BOX,M('#e8c040',{emissive:'#554400'}),x+(wide?n*sx:0),.85,z+(wide?0:n*sz),.14,1.7,.14);if(w.type=='bed')P(world,BOX,M('#eeeeee'),x-sx*.36,1,z,sx*.2,.14,sz*.8)}
else if(w.type.startsWith('box')){const wide=w.w>w.h,n=Math.floor((wide?sx:sz)/.55);for(let k=1;k<n;k++){const d=k*.55-(wide?sx:sz)/2;P(world,BOX,M(WC[w.type],{metalness:.5}),x+(wide?d:0),h/2,z+(wide?0:d),wide?.14:sx+.12,h-.2,wide?sz+.12:.14)}}
else if(w.type=='cabin')P(world,BOX,M('#2a1a10'),x,h+.15,z,sx+.3,.3,sz+.3)}
if(mapId==2)for(const[x,z]of[[10,8],[70,50]]){P(world,BOX,M('#d0a020'),x,6,z,.6,12,.6);P(world,BOX,M('#d0a020'),x+3,12,z,8,.5,.5);P(world,CYL,M('#222222'),x+6,9.5,z,.08,5,.08)}
for(const l of lights){const x=l.x*K,z=l.y*K;if(l.fire){for(let n=0;n<4;n++)P(world,CYL,M('#4a2a18'),x,.15,z,.2,1.4,.2).rotation.set(1.57,n*.8,0);fixed.push(P(world,CONE,G('#ff8822'),x,.7,z,.8,1.2,.8))}else{if(mapId==2)P(world,CYL,M('#222222'),x,2,z,.15,4,.15);P(world,BOX,G('#ddeeff'),x,mapId==2?4:3.3,z,.9,.12,.3)}}}
function sync(key,x,y,make){let o=dyn.get(key);if(!o){o=make();dyn.set(key,o);scene.add(o)}o.position.x=x*K;o.position.z=y*K;o.visible=true;return o}
const group=fn=>()=>{const q=new T3.Group;fn(q);return q};
let heroObj=null,heroKey='';
function showHero(){const key=prev?prev.key:'s'+save.s,skin=prev?prev.skin:eq(key);if(heroKey!==key+skin||!heroObj||!heroObj.parent){if(state!='lobby')return;clear();scene.fog.color.set('#0c0a12');scene.fog.density=.05;
P(world,CYL,M('#3a2c20'),0,-.3,0,14,.3,14);P(world,CYL,M('#55505a',{metalness:.5}),0,0,0,2.2,.3,2.2);P(world,RING,G('#aa2233'),0,.17,0,4.4,4.4,1).rotation.x=1.57;
for(let n=0;n<9;n++){const a=n*.7+2.6,x=Math.cos(a)*7,z=Math.sin(a)*7;if(z>2)continue;P(world,CYL,M('#3a2418'),x,1,z,.5,2,.5);P(world,CONE,M('#163422'),x,3.4,z,2.6,4,2.6)}
for(let n=0;n<4;n++)P(world,CYL,M('#4a2a18'),2.8,0,-1,.2,1.3,.2).rotation.set(1.57,n*.8,0);fixed.push(P(world,CONE,G('#ff8822'),2.8,.4,-1,.6,1,.6));
heroObj=rig(key,skin);heroObj.position.y=.15;world.add(heroObj);heroKey=key+skin}}
const text=(t,x,y,size=14,col='#fff')=>{g.font=`700 ${size}px system-ui`;g.textAlign='center';g.lineWidth=3;g.strokeStyle='#000b';g.strokeText(t,x,y);g.fillStyle=col;g.fillText(t,x,y)};
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
function project(x,y,h){V.set(x*K,h,y*K).project(cam);return V.z<1&&{x:(V.x+1)*innerWidth/2,y:(1-V.y)*innerHeight/2}}
function draw(t,dt){const W=innerWidth,H=innerHeight;g.clearRect(0,0,W,H);
for(const b of bits)if(b.l>0){b.l-=dt;b.vy-=3*dt;b.o.position.x+=b.vx*dt;b.o.position.y+=b.vy*dt;b.o.position.z+=b.vz*dt;if(b.l<=0)b.o.position.y=-9}
for(const f of fixed)f.scale.y=1+Math.sin(t*14)*.25;
if(state=='lobby'||state=='voting'){heroObj.rotation.y=-1.57+Math.sin(t*.5)*1.2;pose(heroObj,t,false,null,dt);if(heroObj.userData.trail&&Math.random()<heroObj.userData.rate)spark({x:0,y:0},heroObj.userData.trail,1,R(2));
cam.position.set(0,2.6,cam.aspect<1?8:6);cam.lookAt(0,cam.aspect<1?-.8:-.2,0);pl[0].position.set(2.8,1.5,-1);pl[0].color.set('#ff8833');pl[0].intensity=2;pl[1].position.set(-3,3,3);pl[1].color.set('#6688ff');pl[1].intensity=1;for(let i=2;i<6;i++)pl[i].intensity=0;torch.intensity=.8;torch.position.set(0,6,3);torch.target.position.set(0,0,0);moon.position.set(5,15,8);moon.target.position.set(0,0,0);ren.render(scene,cam);return}
const me=S.me,m=(me.out||me.dead)&&S.surv.find(v=>!v.out&&!v.dead)||me,k=S.k;for(const o of dyn.values())o.visible=false;
/* Smooth shortest-angle rotation + frame-rate-independent movement detection */
const actors=(e,key,skin,moving)=>{const o=sync(e,e.x,e.y,()=>rig(key,skin)),u=o.userData;
let da=(-e.a-o.rotation.y+Math.PI)%TAU-Math.PI;if(da<-Math.PI)da+=TAU;
o.rotation.y+=da*(1-Math.exp(-18*Math.min(.05,dt||.016)));
o.position.y=e.vault?Math.sin(e.vault.t*Math.PI)*1.3:0;pose(o,t,moving,e,dt);if((moving||u.always)&&u.trail&&!(e.cloak>0)&&Math.random()<u.rate*.6)spark(e,u.trail,1,R(1.8));return o};
const moved=e=>{const spd=e.last?D(e,e.last)/Math.max(.004,dt):0;e.last={x:e.x,y:e.y};return spd>18};
for(const e of S.surv){if(e.out||e.dead)continue;const o=actors(e,'s'+e.type,e.me?eq('s'+e.type):0,moved(e));o.rotation.x=e.hp<=0?1.45:0;if(e.hp<=0)o.position.y=.35;
const hide=e.cloak>0;if(hide!=!!o.userData.hidden){o.userData.hidden=hide;o.traverse(c=>{if(c.isMesh){c.userData.m=c.userData.m||c.material;c.material=hide?G('#557799'):c.userData.m;if(hide)c.material.wireframe=true}})}if(hide&&k.me)o.visible=false;
if(e.hp>0&&e.hp<4&&Math.random()<dt*(4-e.hp))spark(e,'#aa0011',1,.3)}
const ko=actors(k,'k'+k.type,k.me?eq('k'+k.type):0,moved(k));if(k.unstop>0)spark(k,'#ff5511',3);
for(const d of S.decoys)actors(d,'s'+d.type,d.skin||0,true);for(const f of S.fakes)actors(f,'k'+k.type,f.skin||0,false);
for(const q of S.gens){const o=sync(q,q.x,q.y,group(p=>{P(p,BOX,M('#4a4e50',{metalness:.7}),0,.5,0,1.5,1,1);P(p,CYL,M('#8a8a90',{metalness:.8}),-.4,1.3,0,.35,.8,.35);p.userData.bulb=P(p,BALL,G('#882222'),.4,1.25,0,.4,.4,.4)}));o.userData.bulb.material=G(q.p>=1?'#ffee66':'#882222');if(q.p>0&&q.p<1&&Math.random()<dt*8)spark(q,'#ffcc44',1,1)}
for(const q of S.gates){const o=sync(q,q.x,q.y,group(p=>{for(const z of[-1.3,1.3])P(p,BOX,M('#333333',{metalness:.6}),0,1.8,z,.4,3.6,.4);P(p,BOX,M('#c9a227'),0,3.7,0,.4,.3,3);p.userData.door=P(p,BOX,M('#555a60',{metalness:.7}),0,1.6,0,.2,3.2,2.2)}));o.userData.door.visible=!q.open;if(q.open)spark(q,'#ccddff',1,R(2))}
for(const q of S.traps){const o=sync(q,q.x,q.y,group(p=>{if(q.kind=='bear')for(let n=0;n<8;n++)P(p,CONE,M('#99a0a8',{metalness:.9}),Math.cos(n*.785)*.5,.18,Math.sin(n*.785)*.5,.16,.36,.16);else if(q.kind=='emp'){P(p,CYL,M('#33404a',{metalness:.8}),0,.45,0,.3,.9,.3);P(p,BALL,G('#44eeff'),0,1,0,.4,.4,.4)}else{P(p,CYL,M('#222222'),0,.08,0,.8,.16,.8);P(p,BALL,G('#ffffaa'),0,.2,0,.2,.2,.2)}}));o.visible=q.kind!='bear'||!!k.me||D(q,m)<90}
for(const q of S.auras){const o=sync(q,q.x,q.y,group(p=>{P(p,BALL,M('#eeeeee'),0,0,0,.6,.3,.6);P(p,BOX,G('#44ff88'),0,.2,0,.3,.06,.08);P(p,BOX,G('#44ff88'),0,.2,0,.08,.06,.3);P(p,RING,G('#44ff88'),0,-1.9,0,7,7,.4).rotation.x=1.57}));o.position.y=2+Math.sin(t*3)*.2}
for(const e of S.surv){if(!k.me||k.sense<=0||e.out||e.dead)continue;const o=sync('x'+e.type+S.surv.indexOf(e),e.x,e.y,()=>{const q=new T3.Mesh(CYL,new T3.MeshBasicMaterial({color:'#ff1122',transparent:true,opacity:.55,depthTest:false}));q.scale.set(.6,1.8,.6);q.renderOrder=9;return q});o.position.y=1}
/* Smooth camera with wall collision */
near=walls.filter(w=>!w.low&&w.type!='edge');const want=170,back=Math.max(25,Math.min(want,ray(m.x,m.y,yaw+Math.PI,want)-12)),bx=m.x-Math.cos(yaw)*back,by=m.y-Math.sin(yaw)*back;
const tgtPos=new T3.Vector3(bx*K,3.3+back/want*1.8,by*K),tgtLook=new T3.Vector3(m.x*K+Math.cos(yaw)*2,1.6,m.y*K+Math.sin(yaw)*2);
if(!camInit){camPos.copy(tgtPos);camLook.copy(tgtLook);camInit=true}else{const cf=1-Math.exp(-22*Math.min(.05,dt||.016));camPos.lerp(tgtPos,cf);camLook.lerp(tgtLook,cf)}
cam.position.copy(camPos);if(m.confuse>0)cam.position.x+=Math.sin(t*20)*.25;cam.lookAt(camLook);
const lit=[...lights].sort((a,b)=>D(a,m)-D(b,m));pl.forEach((l,i)=>{const q=lit[i];if(!q)return l.intensity=0;l.position.set(q.x*K,q.fire?1.5:3,q.y*K);l.color.set(`rgb(${q.col})`);l.intensity=q.flick&&Math.sin(t*23+q.x)*Math.sin(t*7+q.y)>.5?.2:1.5});
torch.intensity=1.5;torch.position.set(m.x*K,2.4,m.y*K);torch.target.position.set(m.x*K+Math.cos(m.a)*8,.5,m.y*K+Math.sin(m.a)*8);
moon.position.set(m.x*K+12,28,m.y*K+8);moon.target.position.set(m.x*K,0,m.y*K);
ren.render(scene,cam);
/* HUD */
if(m.blind>0&&k.me)rect(0,0,W,H,'#fff8');
const dist=k.me||k.dummy?999:D(m,k);if(dist<300){const q=g.createRadialGradient(W/2,H/2,Math.min(W,H)*.25,W/2,H/2,Math.max(W,H)*.65);q.addColorStop(0,'#a000');q.addColorStop(1,`rgba(170,0,10,${(1-dist/300)*(.7+Math.sin(t*9)*.15)})`);g.fillStyle=q;g.fillRect(0,0,W,H)}
for(const e of S.surv){if(e==me||e.out||e.dead||k.me)continue;const p=project(e.x,e.y,2.9);if(p&&(D(e,m)<250||e.hp<=0))text(e.name+(e.hp<=0?' '+Math.ceil(e.bleed)+'s':e.hp<4?' '+e.hp+'/4':''),p.x,p.y,12,e.hp<=0?'#f66':'#fff')}
if(k.stun>0){const p=project(k.x,k.y,3.4);if(p)text('STUNNED',p.x,p.y,15,'#ff6')}
const goals=done()<4?S.gens.filter(q=>q.p<1):S.gates;for(const q of goals){const a=Math.atan2(q.y-m.y,q.x-m.x)-yaw,x=W/2+clamp(Math.atan2(Math.sin(a),Math.cos(a))/Math.PI,-1,1)*(W/2-16);text('◆',x,82,12,'#fc3')}
for(const q of S.pops){const p=project(q.x,q.y,2.5),big=q.big;text(q.text,big||!p?W/2:p.x,big||!p?H*.3+S.pops.indexOf(q)*20:p.y,big?17:13,q.text[0]=='+'?'#ffd257':'#fff')}
const time=Math.max(0,S.t|0);text(`${time/60|0}:${String(time%60).padStart(2,'0')}   Generators ${done()}/4`,W/2,60,15);
rect(10,92,110,8,'#000a');rect(10,92,me.st*1.1,8,'#5cf');text(k.me?'Killer':me.dead?'Spectating':me.hp?me.hp+'/4 HP':'DOWNED'+(me.downs?' (Last Chance)':''),65,118);
if(0)[0,1].forEach(i=>text(`${i+1}: ${k.me?KILL[k.type][3+i][0]:AB[me.ab[i]][0]}${me.cd[i]>0?' '+Math.ceil(me.cd[i]):''}`,W/2+(i*2-1)*90,H-16));
else{[0,1].forEach(i=>$('a'+(i+1)).style.opacity=me.cd[i]>0?.4:1);if(joy){for(const[x,y,r,c]of[[joy.x,joy.y,50,'#fff2'],[joy.x+stick.x*50,joy.y+stick.y*50,20,'#fff6']]){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}}}
if(S.bar!=null){rect(W/2-70,H*.66,140,10,'#000b');rect(W/2-70,H*.66,140*Math.min(1,S.bar),10,'#fc3')}}
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(state=='play')update(dt);draw(now/1000,dt);requestAnimationFrame(loop)}
/* ===== Update 2.01 ===== */
const KIT=[['dash','surge','decoy'],['beacon','stim','defib'],['slam','grapple','guard'],['emp','overclock','tripwire'],['cloak','shadowstep','smokebomb']];
for(const k in AB)delete AB[k];
[['Phase Dash','Smooth forward dash',12],['Adrenaline Surge','Full stamina and 4s burst',16],['Decoy Hologram','Runner clone baits the killer',18],['Healing Beacon','Drone heals nearby, slows bleed-out',18],['Nano-Stim Dart','Fired heal +1 HP and speed',11],['Defibrillator','Downed ally revives twice as fast',20],['Shockwave Slam','Stun and knockback',18],['Grapple Hook','Tether pull to an anchor',13],['Iron Guard','1.5s parry stuns the killer',15],['EMP Turret','Zaps and slows the killer',16],['Overclock Wrench','+18% on nearest generator',18],['Arc Tripwire','Slows and reveals the killer',14],['Cloak Veil','Near-invisible 5s',16],['Shadow Step','Blink through thin obstacles',14],['Eclipse Smoke','Dark cloud hides survivors',17]].forEach((a,i)=>AB[KIT[i/3|0][i%3]]=[a[0],a[1],i/3|0,a[2]]);
const DEFEAT_AUDIO_URI = ""; /* paste your data:audio/mpeg;base64,... string between these quotes */
function playDefeatSfx(){const groan=()=>{if(!A)return;const o=A.createOscillator(),f=A.createBiquadFilter(),v=A.createGain(),t=A.currentTime;o.type='sawtooth';o.frequency.setValueAtTime(260,t);o.frequency.exponentialRampToValueAtTime(95,t+1.1);f.type='bandpass';f.frequency.value=550;f.Q.value=4;v.gain.setValueAtTime(.6,t);v.gain.exponentialRampToValueAtTime(.001,t+1.2);o.connect(f);f.connect(v);v.connect(A.destination);o.start(t);o.stop(t+1.2)};
if(!DEFEAT_AUDIO_URI)return groan();try{const p=new Audio(DEFEAT_AUDIO_URI).play();if(p)p.catch(groan)}catch(e){groan()}}
const inCloud=s=>S.clouds&&S.clouds.some(c=>D(c,s)<c.r);
hurt=s=>{const k=S.k;if(s.hp<=0||s.out||s.dead||s.shield>0||s.iframe>0)return;
if(s.guard>0&&D(s,k)<90){s.guard=0;s.iframe=1;pop(s,'Countered!',true);stun(2.5,s);return}
s.hp--;s.iframe=1.2;s.boost=1.2;S.shake=.3;hiss(.3,.25);tone(500,120,.35,.15,0,'sawtooth');
if(s.hp==0){if(s.downs>0){s.dead=true;pop(s,s.name+': Eliminated (2nd Down)',true);playDefeatSfx()}else{s.downs=1;s.bleed=45;s.help=0;pop(s,s.name+' is down',true)}}};
const stun0=stun;stun=(t,by)=>{S.shake=.4;stun0(t,by)};
function blink(e,x,y){e.blink={sx:e.x,sy:e.y,x,y,t:0}}
const free=(x,y)=>x>15&&y>15&&x<WW-15&&y<WH-15&&!walls.some(w=>x>w.x-13&&x<w.x+w.w+13&&y>w.y-13&&y<w.y+w.h+13);
function cast(u,i){const id=u.ab[i],k=S.k,cx=Math.cos(u.a),cy=Math.sin(u.a);u.cd[i]=AB[id][3];u.cast=.45;u.pose=[1.2,1.2];
if(id=='dash'){u.dashT=.18;tone(300,1200,.2)}
if(id=='surge'){u.st=100;u.boost=u.ribbon=4;tone(200,900,.4)}
if(id=='decoy'){const a=Math.atan2(u.y-k.y,u.x-k.x);S.decoys.push(actor(u,{t:7,a,hp:1,type:u.type,decoy:true}))}
if(id=='beacon')S.auras.push({x:u.x,y:u.y,t:12});
if(id=='stim'){u.pose=[0,1.6];S.darts.push({x:u.x,y:u.y,a:u.a,t:.8,by:u});tone(900,1400,.12)}
if(id=='defib'){u.pose=[1.6,1.6];for(const o of S.surv)if(o!=u&&o.hp<=0&&!o.dead&&D(o,u)<130){o.defib=8;spark(o,'#8ef',30)}tone(80,900,.5,.15,0,'square')}
if(id=='slam'){u.pose=[2.8,2.8];spark(u,'#fa4',60);hiss(.4,.3);if(D(u,k)<95){const a=Math.atan2(k.y-u.y,k.x-u.x);stun(3,u);if(k.unstop<=0)move(k,Math.cos(a)*60,Math.sin(a)*60)}}
if(id=='grapple'){u.pose=[0,1.6];near=walls.filter(w=>!w.low);const d=Math.max(0,ray(u.x,u.y,u.a,320)-20);u.pull={x:u.x+cx*d,y:u.y+cy*d,t:.6};hiss(.2,.15)}
if(id=='guard'){u.guard=u.cast=1.5;u.pose=[1.9,1.5];tone(160,120,.3,.1,0,'square')}
if(id=='emp'||id=='tripwire'){S.gadgets.push({x:u.x,y:u.y,by:u,kind:id,r:id=='emp'?110:34});tone(600,200,.2)}
if(id=='overclock'){const q=S.gens.filter(o=>o.p<1).sort((a,b)=>D(a,u)-D(b,u))[0];if(q&&D(q,u)<260){q.p=Math.min(1,q.p+.18);u.quiet=8;spark(q,'#fd4',40)}else{u.cd[i]=0;return false}}
if(id=='cloak'){u.cloak=5;tone(900,200,.6)}
if(id=='shadowstep'){for(let d=140;d>0;d-=10)if(free(u.x+cx*d,u.y+cy*d)){spark(u,'#526',30);blink(u,u.x+cx*d,u.y+cy*d);break}}
if(id=='smokebomb'){S.clouds.push({x:u.x,y:u.y,r:100,t:6});hiss(1,.15)}
return true}
ability=i=>{const m=S.me;if(i>2||!(m.cd[i]<=0)||m.stun>0||m.root>0||m.vault)return;
if(m==S.k){if(m.blind>0)return;const x=m.x,y=m.y;killerPower(i);if(m.type==1&&i==0){const nx=m.x,ny=m.y;m.x=x;m.y=y;blink(m,nx,ny)}return reward()}
if(m.hp>0&&!m.out&&cast(m,i))reward()};
function botUse(u){const k=S.k,d=D(u,k),away=Math.atan2(u.y-k.y,u.x-k.x),hurtBy=S.surv.find(o=>o!=u&&!o.dead&&!o.out&&o.hp>0&&o.hp<4&&D(o,u)<200);
u.ab.forEach((id,i)=>{if(u.cd[i]>0||u.cast>0)return;const flee=['dash','surge','decoy','shadowstep','grapple'].includes(id);
const want=flee?d<150:id=='cloak'||id=='smokebomb'?d<130:id=='slam'?d<90:id=='guard'?d<60:id=='emp'||id=='tripwire'?d<240:id=='beacon'?!!hurtBy||u.hp<3:id=='stim'?hurtBy&&los(u,hurtBy):id=='defib'?S.surv.some(o=>o!=u&&o.hp<=0&&!o.dead&&D(o,u)<120):S.gens.some(q=>q.p<1&&D(q,u)<60);
if(!want)return;if(flee)u.a=away;if(id=='stim')u.a=Math.atan2(hurtBy.y-u.y,hurtBy.x-u.x);cast(u,i)})}
/* persistent effects */
const stain=new T3.SpotLight(0xff1111,0,13,.45,.6),rim=new T3.DirectionalLight(0x5588ff,.5);scene.add(stain,stain.target,rim,rim.target);
const aura=c=>{const o=new T3.Mesh(CYL,new T3.MeshBasicMaterial({color:c,transparent:true,opacity:.45,depthTest:false}));o.scale.set(.8,2.2,.8);o.renderOrder=9;o.visible=false;scene.add(o);return o},auraK=aura('#ff1133'),auraS=aura('#44eeff');
const tether=new T3.Mesh(CYL,G('#ffcc55'));scene.add(tether);let extra=[],flash=0,prompt='';const requestPose=[];
const third=document.createElement('button');third.id='a3';third.style.cssText='right:178px;bottom:calc(60px + env(safe-area-inset-bottom,0px))';third.onpointerdown=e=>{e.preventDefault();audio();if(state=='play')ability(2)};$('pad').appendChild(third);
addEventListener('keydown',e=>{if(state=='play'&&e.code=='Digit3'&&!e.repeat)ability(2)});
labels=()=>{};
const start0=start;start=map=>{for(const o of extra)scene.remove(o);extra=[];start0(map);
for(const u of S.surv){u.hp=4;u.downs=0;u.ab=KIT[u.type];u.cd=[0,0,0]}
Object.assign(S,{darts:[],gadgets:[],clouds:[],lms:false,lmsBanner:0,made:0});flash=0;
for(const q of S.gens){const h=new T3.Group;h.position.set(q.x*K,1.6,q.y*K);for(let n=0;n<4;n++)P(h,BOX,M('#b0a060',{metalness:.8}),0,0,0,.9,.1,.14).rotation.y=n*.785;const pist=P(h,CYL,M('#aaaaaa',{metalness:.9}),.45,0,0,.18,.5,.18);q.fx={h,pist,a:0};scene.add(h);extra.push(h)}};
const update0=update;update=dt=>{const k=S.k,m=S.me;
for(const q of S.gens){q.prevN=q.n;q.n=0}
for(const u of[k,...S.surv]){for(const n of['iframe','guard','cast','quiet','defib','slow','reveal','ribbon'])u[n]=(u[n]||0)-dt;u.cd[2]-=dt;
if(u.dashT>0){u.dashT-=dt;move(u,Math.cos(u.a)*620*dt,Math.sin(u.a)*620*dt);spark(u,'#4df',3)}
if(u.blink){const b=u.blink;b.t=Math.min(1,b.t+dt/.18);u.x=b.x*b.t+b.sx*(1-b.t);u.y=b.y*b.t+b.sy*(1-b.t);spark(u,'#647',2);if(b.t>=1)u.blink=null}
if(u.ribbon>0)spark(u,'#ff5',1,R(1.5))}
const active=S.surv.filter(u=>!u.out&&!u.dead);
if(!S.lms&&active.length==1&&S.surv.some(u=>u.out||u.dead)&&active[0].hp>0){S.lms=true;S.lmsBanner=2.8;S.t=75;[55,82,110].forEach(f=>tone(f,f*.97,2.2,.18,0,'sawtooth'))}
S.lmsBanner-=dt;flash-=dt;const last=active[0];
if(S.lms){if(last&&!k.me)k.goal={x:last.x,y:last.y};S.music-=dt}
for(const u of S.surv)if(!u.me&&!u.dummy&&!u.out&&!u.dead&&u.hp>0&&u.stun<=0)botUse(u);
for(const d of S.darts){d.t-=dt;d.x+=Math.cos(d.a)*420*dt;d.y+=Math.sin(d.a)*420*dt;spark(d,'#4f8',1,1.2);const o=S.surv.find(o=>o!=d.by&&o.hp>0&&o.hp<4&&!o.dead&&!o.out&&D(o,d)<24);if(o){o.hp++;o.boost=2;d.t=0;pop(o,'Healed +1')}else if(!free(d.x,d.y))d.t=0}
S.darts=S.darts.filter(d=>d.t>0);
S.gadgets=S.gadgets.filter(t=>{spark(t,t.kind=='emp'?'#4ef':'#f4f',Math.random()<.2?1:0,.4);if(D(k,t)>=t.r||!los(k,t))return true;if(k.unstop<=0){k.slow=3.5;if(t.kind=='tripwire')k.reveal=5;if(t.by.me){save.coins+=25;S.stuns++;pop(k,'+25 Coins! Stun Bonus',true);store()}}spark(t,'#8ef',60);tone(1200,80,.4,.2,0,'square');S.shake=.3;return false});
for(const c of S.clouds){c.t-=dt;spark({x:c.x+R(c.r,-c.r)*.7,y:c.y+R(c.r,-c.r)*.7},'#181522',3,R(1.8))}
S.clouds=S.clouds.filter(c=>c.t>0);
for(const a of S.auras)for(const u of S.surv)if(u.hp<=0&&D(u,a)<70)u.bleed+=dt*.5;
update0(dt);
const made=done();if(made>S.made){if(!S.lms){S.t=Math.max(10,S.t-15*(made-S.made));flash=2;tone(1000,200,.5,.15)}S.made=made}
for(const q of S.gens){const f=q.fx,v=q.p>=1?14:q.p*10+(q.n?3:0);f.a+=v*dt;f.h.rotation.y=f.a;f.pist.position.y=Math.sin(f.a*2)*.2}
auraK.visible=S.lms&&k.me!==true||k.reveal>0;if(S.lms&&k.me)auraK.visible=false;auraK.position.set(k.x*K,1.2,k.y*K);
auraS.visible=S.lms&&!!last&&!!k.me;if(last)auraS.position.set(last.x*K,1.2,last.y*K);
stain.intensity=!k.me&&!inCloud(k)?3:0;stain.position.set(k.x*K,2.6,k.y*K);stain.target.position.set(k.x*K+Math.cos(k.a)*5,0,k.y*K+Math.sin(k.a)*5);
rim.position.set(m.x*K+Math.cos(yaw)*8,6,m.y*K+Math.sin(yaw)*8);rim.target.position.set(m.x*K,1,m.y*K);
tether.visible=!!m.pull;if(m.pull){const a=V.set(m.x*K,1.4,m.y*K).clone(),b=V.set(m.pull.x*K,1.8,m.pull.y*K),d=b.clone().sub(a);tether.position.copy(a).addScaledVector(d,.5);tether.scale.set(.07,d.length()||.01,.07);tether.quaternion.setFromUnitVectors(new T3.Vector3(0,1,0),d.normalize())}
prompt='';if(m!=k&&m.hp>0&&!m.out){const o=S.surv.find(o=>o!=m&&!o.dead&&!o.out&&o.hp<4&&D(o,m)<40);prompt=vaultSpot(m)?'Vault':o?(o.hp?'Heal Ally':'Rescue'):done()<4&&S.gens.some(q=>q.p<1&&D(q,m)<48)?'Repair':done()>=4&&S.gates.some(q=>!q.open&&D(q,m)<55)?'Open Gate':''}
if(state!='play')return;
$('pad').classList.toggle('desk',!touch);$('act').textContent=m==k?'Attack':prompt||'Interact';$('run').textContent='Sprint';
['a1','a2','a3'].forEach((id,i)=>{const b=$(id),mine=true;b.style.display=mine?'':'none';if(!mine)return;const name=m==k?KILL[k.type][i<2?3+i:6][0]:AB[m.ab[i]][0],max=m==k?KILL[k.type][i<2?3+i:6][1]:AB[m.ab[i]][3],c=m.cd[i];b.textContent=(touch?'':i+1+': ')+name+(c>0?' '+Math.ceil(c)+'s':'');b.style.opacity=1;b.style.background=c>0?`conic-gradient(#000d ${c/max}turn,#3a2a33cc 0)`:'#000a'})};
const draw0=draw;draw=(t,dt)=>{const play=state=='play',gl=$('gl');
if(play){const m=S.me,fov=m.dashT>0||m.boost>0||keys.ShiftLeft||held.run?73:65;cam.fov+=(fov-cam.fov)*.1;cam.updateProjectionMatrix()}
gl.style.transform=play&&S.shake>0?`translate(${R(8,-8)}px,${R(8,-8)}px) scale(1.03)`:'';
draw0(t,dt);if(!play){tether.visible=auraK.visible=auraS.visible=false;stain.intensity=0;return}
const W=innerWidth,H=innerHeight,m=S.me;
if(m!=S.k)for(let i=0;i<4;i++)rect(10+i*23,126,19,9,i<m.hp?'#e8394a':'#fff2');
if(prompt)text((touch?'':'[SPACE] ')+prompt,W/2,H*.72,15,'#ffe9a0');
if(S.bar!=null&&S.gens.some(q=>q.prevN>1&&D(q,m)<48))text('CO-OP BOOST',W/2,H*.66-8,12,'#6f8');
if(flash>0)text('-15s',W/2+(touch?0:110),88+flash*8,24,'#ff5566');
if(S.lms){const sec=Math.max(0,Math.ceil(S.t));text(`${sec/60|0}:${String(sec%60).padStart(2,'0')}`,W/2,40,22,'#ff2233')}
if(S.lmsBanner>0){g.globalAlpha=Math.min(1,S.lmsBanner);g.strokeStyle='#a0001a';g.lineWidth=18;g.strokeRect(0,0,W,H);rect(0,H*.34,W,90,'#12000acc');text('LAST MAN STANDING',W/2,H*.34+40,Math.min(34,W/13),'#ff4455');text(S.k.me?'Hunt the Final Survivor.':'1:15 — Auras Revealed. Survive the Hunt.',W/2,H*.34+68,Math.min(14,W/28));g.globalAlpha=1}};
/* ===== cosmetic geometry ===== */
function dress3d(c){const{key,skin,tier,u,hips,g,B,C3,S3,N,hy,tall,wide,acc,body,armor,dk,steel,bone,glowM,prestige}=c,
col=h=>M(h,{metalness:.35,roughness:.5}),lit=h=>M(h,{emissive:h,emissiveIntensity:.8}),see=h=>M(h,{emissive:h,transparent:true,opacity:.4}),gold=M('#e8b838',{metalness:.95,roughness:.25}),
T=(m,x,y,z,d,flat=true,par=hips)=>{const o=P(par,RING,m,x,y,z,d,d,d*.6);if(flat)o.rotation.x=1.57;else o.rotation.y=1.57;return o},
grp=(x,y,z,par=hips)=>{const q=new T3.Group;q.position.set(x,y,z);par.add(q);return q},
orbit=(n,rad,y,make,sp=1.4,par=hips)=>{const q=grp(0,y,0,par);for(let i=0;i<n;i++){const h=grp(Math.cos(i*6.283/n)*rad,0,Math.sin(i*6.283/n)*rad,q);make(h,i)}u.anim.push(t=>q.rotation.y=t*sp);return q},
both=f=>[-1,1].forEach(f),pads=f=>u.arms.forEach(f),boots=f=>u.legs.forEach(f),
trail=(h,rate=.35)=>{u.trail=h;u.always=true;u.rate=rate},
weapon=(),
blade=(m,len,w,h=dk)=>{const a=weapon();C3(h,.12,-.96*tall,0,.09,.35,.09,a).rotation.z=1.57;B(m,.3+len/2,-.96*tall,0,len,w,.06,a);return a},
pole=(len)=>{const a=weapon();C3(dk,len/2-.2,-.94*tall,0,.1,len,.1,a).rotation.z=1.57;return[a,len-.2,-.94*tall]},
crown=(m,n,h,y=hy+.34)=>{for(let i=0;i<n;i++)N(m,Math.cos(i*6.283/n)*.22,y,Math.sin(i*6.283/n)*.22,.1,h,.1)},
horns=(m,h)=>both(n=>{N(m,0,hy+.36,n*.22,.14,h,.14).rotation.x=n*.6}),
cape=(m,n=5,len=1.2,deco)=>{for(let i=0;i<n;i++){const q=grp(-.3,1.82*tall,-.28+i*.14);B(m,-.04,-len/2,0,.03,len,.13,q);if(deco)S3(deco,-.07,-.2-((i*7)%5)*.18,0,.04,.04,.04,q);u.flow.push(q)}},
tubes=(m,h=.6,z=.17)=>both(n=>C3(m,-.45,1.5,n*z,.2,h,.2));
const SKIN={
s0:[()=>{B(lit(acc),.25,hy+.03,0,.05,.16,.46);boots(l=>B(lit(acc),-.17,-.6,0,.16,.45,.04,l))},
()=>{T(col('#4f8a3a'),0,hy+.24,0,.52);for(let i=0;i<7;i++)S3(lit(i%2?'#ff9ecb':'#fff0f6'),Math.cos(i*.9)*.26,hy+.27,Math.sin(i*.9)*.26,.1,.08,.1);T(col('#2f6a2a'),0,1.86,0,.56);cape(col('#4f8a3a'),2,.8,lit('#ff9ecb'));trail('#ff9ecb')},
()=>{N(see(acc),-.04,hy+.14,0,.72,.62,.68);orbit(5,.7,1.5,(h,i)=>S3(see(acc),0,Math.sin(i*2)*.4,0,.14,.22,.14,h));trail(acc)},
()=>{S3(gold,-.03,hy+.1,0,.54,.34,.54);B(gold,.24,hy+.14,0,.22,.04,.46);for(let i=-2;i<3;i++)N(gold,-.1,hy+.42,i*.11,.07,.28,.07);boots(l=>N(gold,-.2,-.8,0,.1,.4,.06,l).rotation.z=1.2);trail('#ffb020',.4)},
()=>{S3(col('#1c1e22'),-.01,hy+.04,0,.6,.58,.6);B(M('#0af0ff',{metalness:.9,roughness:.1}),.27,hy+.04,0,.06,.18,.42);B(dk,-.42,1.6,0,.2,.34,.4);B(col('#1c1e22'),-.62,1.86,0,.24,.05,.86);both(n=>B(lit(acc),-.54,1.72,n*.22,.05,.3,.05));trail('#22e5ff',.5)}],
s1:[()=>{both(n=>{C3(dk,.3,hy+.09,n*.1,.13,.2,.13).rotation.z=1.57;S3(lit('#39ff6a'),.41,hy+.09,n*.1,.1,.1,.1)});C3(dk,-.05,2,.5,.12,.2,.12);const b=S3(lit('#39ff6a'),-.05,2.14,.5,.14,.14,.14);u.anim.push(t=>b.scale.setScalar(.12+Math.abs(Math.sin(t*4))*.08))},
()=>{S3(dk,.16,hy-.08,0,.3,.26,.34);both(n=>{C3(col('#555555'),.3,hy-.13,n*.14,.15,.12,.15).rotation.z=1.57;C3(lit('#b6ff00'),-.58,1.5,n*.18,.18,.62,.18)});trail('#8fd400',.2)},
()=>{S3(col('#7a1018'),-.02,hy+.16,0,.56,.38,.56);B(bone,.27,hy+.22,0,.02,.16,.05);B(bone,.27,hy+.22,0,.02,.05,.16);if(u.drone){S3(lit('#ff2233'),0,0,0,.3,.2,.3,u.drone);B(bone,.17,0,0,.02,.14,.04,u.drone);B(bone,.17,0,0,.02,.04,.14,u.drone)}},
()=>{S3(bone,-.03,hy+.13,0,.52,.32,.52);both(n=>{for(let i=0;i<3;i++)B(gold,-.06-i*.07,hy+.2+i*.1,n*(.29+i*.02),.14,.3-i*.05,.03).rotation.z=.6});T(lit('#ffd75a'),0,hy+.58,0,.54);B(gold,-.57,1.48,0,.04,.44,.1);B(gold,-.57,1.56,0,.04,.1,.34)},
()=>{const brass=col('#b08430');S3(brass,.01,hy,0,.66,.66,.66);T(gold,.32,hy,0,.32,false);S3(see('#8fe8ff'),.31,hy,0,.08,.26,.26);T(brass,0,hy-.3,0,.62);tubes(brass,.8,.2);trail('#cdf6ff',.3)}],
s2:[()=>pads(a=>{B(steel,.08,-.82,0,.44,.4,.44,a);for(const z of[-.16,.16])C3(steel,-.05,-.5,z,.09,.4,.09,a);for(const y of[-.7,-.94])S3(dk,.31,y,0,.07,.07,.07,a)}),
()=>{both(n=>{for(let i=0;i<4;i++)N(see('#bff4ff'),-.2+i*.13,2.16+(i%2)*.1,n*(.56+i%2*.08),.13,.5+(i%2)*.2,.13).rotation.x=n*.4});trail('#eaffff',.45)},
()=>{B(M('#141012',{roughness:.3}),.25,1.55,0,.14,.56,.72);for(let i=0;i<5;i++)B(lit('#ff6a00'),.33,1.36+i*.11,(i%2-.5)*.22,.02,.04,.26).rotation.x=i%2?.6:-.6;pads(a=>T(lit('#ff6a00'),0,-.5,0,.34,true,a));trail('#ff7a10',.45)},
()=>{B(col('#d8a800'),.24,1.56,0,.14,.54,.74);for(let i=-1;i<2;i++)B(dk,.32,1.56,i*.22,.02,.6,.07).rotation.x=.6;both(n=>{B(col('#d8a800'),0,2.02,n*.58,.5,.26,.44);C3(steel,-.22,2.24,n*.5,.1,.45,.1);C3(dk,-.22,2.46,n*.5,.14,.08,.14)});boots(l=>B(col('#d8a800'),.08,-.66,0,.34,.42,.34,l))},
()=>{const gr=col('#7a756f');B(gr,.2,1.6,0,.2,.6,.8);both(n=>B(gr,0,2,n*.56,.55,.36,.5).rotation.y=n*.3);pads(a=>B(gr,.03,-.72,0,.42,.42,.42,a));S3(lit('#55ffd0'),.34,1.58,0,.08,.24,.2);orbit(5,.85,1.3,(h,i)=>B(gr,0,Math.sin(i)*.4,0,.13,.11,.12,h),1)}],
s3:[()=>{B(dk,.2,hy+.08,0,.16,.14,.44);for(const z of[-.14,0,.14])S3(lit('#66ff88'),.32,hy+(z?.06:.13),z,.09,.09,.09);B(M('#101214',{roughness:.9}),.2,1.5,0,.14,.6,.54)},
()=>{S3(col('#ffcc00'),0,hy+.2,0,.62,.36,.62);for(let i=-1;i<2;i++)B(dk,0,hy+.38,i*.14,.5,.03,.05);C3(steel,-.56,1.5,0,.08,.9,.08).rotation.x=.6;T(steel,-.56,1.9,-.27,.2,false);const b=S3(lit('#ff8800'),0,hy+.46,0,.13,.13,.13);u.anim.push(t=>b.visible=Math.sin(t*7)>-.2)},
()=>{S3(M('#7ab8ff',{wireframe:true,emissive:'#3a78ff'}),.02,hy,0,.56,.58,.56);const q=grp(.55,1.55,.6);B(see('#5aa0ff'),0,0,0,.03,.4,.55,q);for(const y of[-.1,0,.1])B(lit('#cfe4ff'),.02,y,0,.01,.015,.4,q);u.anim.push(t=>q.position.y=1.55+Math.sin(t*2)*.1)},
()=>{T(lit('#ff2bd6'),.29,hy+.05,.11,.19,false);B(see('#ff2bd6'),.29,hy+.05,.11,.02,.13,.13);both(n=>{C3(steel,-.42,2.2,n*.24,.05,1,.05).rotation.x=n*.3;S3(lit('#ff2bd6'),-.42,2.7,n*.39,.14,.14,.14)})},
()=>{const br=col('#b08430');C3(br,0,hy+.26,0,.66,.05,.66);C3(dk,0,hy+.48,0,.4,.44,.4);C3(br,0,hy+.33,0,.42,.08,.42);both(n=>T(br,.25,hy+.05,n*.11,.19,false));both(n=>{const q=grp(-.58,1.55+n*.18,n*.16);T(br,0,0,0,.38,false,q);for(let i=0;i<4;i++)B(br,0,0,0,.05,.48,.06,q).rotation.x=i*.785;u.anim.push(t=>q.rotation.x=t*n*2)})},
s4:[()=>{T(lit('#a855f7'),0,hy+.65,0,.7);orbit(4,.36,hy+.65,h=>S3(M('#050008'),0,0,0,.1,.1,.1,h));cape(M('#0c0716'),6,1.35,lit('#ffffff'))},
()=>{for(let i=0;i<9;i++){const a=-1.6+i*.4;S3(lit('#ff2244'),-.05,hy+.45+Math.sin(a)*.3,Math.cos(a)*.3*(a>0?1:.9),.07,.09-Math.abs(i-4)*.012,.09)}trail('#aa0022',.45)},
()=>{N(col('#eef4f8'),-.05,hy+.2,0,.78,.72,.74);T(M('#ffffff',{roughness:1}),.1,hy+.02,0,.55,false);for(const z of[-.32,-.14,.14,.32])N(see('#bff4ff'),.24,.82,z,.07,.36,.07).rotation.x=3.14},
()=>{N(col('#a8843c'),0,hy+.34,0,1.15,.32,1.15);B(col('#a01020'),.22,hy-.12,0,.08,.18,.34);both(n=>{const q=grp(-.4,1.75,0);q.rotation.x=n*.6;C3(dk,0,0,0,.07,1.3,.07,q);C3(col('#8a1018'),0,.72,0,.09,.3,.09,q);C3(gold,0,.55,0,.15,.03,.15,q)})},
()=>{cape(M('#14104a'),6,1.35,lit('#c8b6ff'));crown(lit('#e8e0ff'),6,.22,hy+.55);orbit(3,.85,1.9,(h,i)=>S3(lit(['#c8b6ff','#ffd9a0','#9be8ff'][i]),0,Math.sin(i*2)*.25,0,.2,.2,.2,h),.9)}],
k0:[()=>{N(col('#3c0509'),-.06,hy+.2,0,.72,.66,.7);const[a,x,y]=pole(2);for(let i=0;i<5;i++)B(M('#c01020',{metalness:.9}),x-i*.06-.02*i*i,y+.14+i*.17,0,.16-i*.02,.22,.05,a).rotation.z=.25*i},
()=>{B(col('#d8d4c0'),.26,1.15,0,.06,1,.6);for(let i=0;i<6;i++)T(steel,.32,1.75-Math.abs(i-2.5)*.06,-.25+i*.1,.11,i%2);blade(lit('#39ff14'),.8,.5)},
()=>{S3(col('#cfe8f4'),.14,hy,0,.34,.5,.4);for(let i=0;i<5;i++)N(see('#bff4ff'),.26,hy-.3,-.14+i*.07,.06,.2+(i%2)*.12,.06).rotation.x=3.14;const a=blade(see('#bff4ff'),1.3,.24);for(let i=0;i<5;i++)N(see('#bff4ff'),.5+i*.24,-.96*tall+.18,0,.1,.24,.08,a)},
()=>{S3(col('#a88a52'),.04,hy,0,.56,.6,.54);for(const z of[-.1,.1])S3(dk,.3,hy+.06,z,.04,.09,.09);for(let i=0;i<5;i++)B(dk,.31,hy-.14,-.12+i*.06,.02,.1,.012).rotation.x=i%2?.5:-.5;both(n=>{for(let i=0;i<6;i++)N(col('#d8b450'),-.12+i*.05,2.12,n*(.55+i%2*.06),.05,.4,.05).rotation.x=n*(.7+i*.1)});const a=weapon();C3(col('#5a3a1c'),.25,-.96*tall,0,.09,.5,.09,a).rotation.z=1.57;for(let i=0;i<6;i++){const q=i*.45;B(steel,.55+Math.sin(q)*.42,-.96*tall+.42-Math.cos(q)*.42,0,.22,.09,.04,a).rotation.z=q}},
()=>{B(dk,.2,hy+.06,0,.24,.2,.48);B(lit('#ff1030'),.33,hy+.06,0,.03,.06,.42);B(col('#8a0818'),-.04,hy+.4,0,.34,.24,.05);const a=blade(col('#222228'),1.7,.4);for(const d of[-.22,.22])B(lit('#ff1030'),1.15,-.96*tall+d,0,1.7,.05,.07,a)}],
k1:[()=>{orbit(7,.42,hy+.5,(h,i)=>N(see('#bff4ff'),0,i%2*.1,0,.11,.38,.11,h),.8);trail('#dffcff',.45)},
()=>{N(col('#2a0e06'),-.05,hy+.22,0,.9,.86,.84);T(lit('#ff7a18'),.02,hy-.12,0,.66);trail('#6a5a52',.5);orbit(6,.5,.9,(h,i)=>S3(lit('#ff7a18'),0,i%3*.3,0,.06,.06,.06,h))},
()=>{S3(M('#c8ff9a',{emissive:'#305a10'}),.13,hy,0,.36,.44,.38);for(const z of[-.08,.08])S3(dk,.31,hy+.04,z,.05,.1,.1);for(let i=0;i<3;i++)B(dk,.3,hy-.15,-.06+i*.06,.02,.09,.02);u.tend.forEach((q,i)=>S3(lit('#8cff3a'),0,-1.15-(i%3)*.2,0,.12,.16,.12,q))},
()=>{T(steel,0,hy+.33,0,.46);crown(steel,7,.3,hy+.48);S3(lit('#cfe4ff'),.23,hy+.42,0,.09,.11,.09);cape(see('#dbe8ff'),6,1.4);orbit(3,.9,1.7,h=>{S3(see('#e6f0ff'),0,0,0,.24,.28,.24,h);for(const z of[-.05,.05])S3(dk,.11,.02,z,.04,.06,.05,h)},1.1)},
()=>{const q=grp(.02,hy,0);B(M('#ff3df2',{wireframe:true,emissive:'#ff3df2'}),0,0,0,.62,.62,.62,q);B(M('#05000a'),0,0,0,.4,.4,.4,q);u.anim.push(t=>{q.rotation.y=t;q.position.z=Math.sin(t*23)>.93?.12:0});orbit(9,.8,1.5,(h,i)=>B(lit(i%2?'#ff3df2':'#3df0ff'),0,Math.sin(i*5)*.6,0,.11,.11,.11,h),.7)}],
k2:[()=>{for(let i=0;i<10;i++)C3(gold,Math.cos(i*.628)*.34,hy,Math.sin(i*.628)*.34,.05,.74,.05);for(const y of[-.34,.34])T(gold,0,hy+y,0,.7);const[a,x,y]=pole(1.6);B(gold,x,y,0,.55,.66,.6,a)},
()=>{S3(col('#2a2a20'),.02,hy+.02,0,.6,.6,.58);N(col('#cbbf9a'),.55,hy-.08,0,.22,.66,.2).rotation.z=-1.75;for(const z of[-.13,.13])S3(lit('#c6ff33'),.3,hy+.1,z,.1,.1,.1);C3(dk,0,hy+.3,0,.86,.04,.86);const[a,x,y]=pole(1.5);C3(col('#7a3a1a'),x,y,0,.34,.6,.34,a).rotation.z=1.57},
(()=>{const cor=col('#ff7a6a');B(col('#1c4a52'),.24,1.6*tall,0,.16,.7,.92);both(n=>{for(let i=0;i<5;i++)N(cor,-.15+i*.1,2.2+(i%2)*.14,n*(.55+i%3*.07),.09,.34,.09).rotation.x=n*(i-2)*.3});const[a,x,y]=pole(1.7);C3(steel,x,y,0,.12,.9,.12,a);for(const n of[-1,1]){B(steel,x-.14,y+n*.5,0,.45,.14,.14,a).rotation.z=-n*.5;N(steel,x-.4,y+n*.4,0,.18,.3,.14,a).rotation.z=1.9*n}T(steel,.02,y,0,.26,false,a)},
()=>{const br=col('#b08430');S3(br,.12,hy,0,.46,.56,.5);for(let i=-2;i<3;i++)B(lit('#ffb000'),.36,hy-.14,i*.07,.02,.14,.03);const q=grp(-.62,1.75,0);C3(br,.14,0,0,.09,.3,.09,q).rotation.z=1.57;both(n=>T(br,-.05,n*.24,0,.36,false,q));u.anim.push(t=>q.rotation.x=t*2);const[a,x,y]=pole(1.5),w=grp(x,y,0,a);C3(br,0,0,0,.6,.24,.6,w).rotation.x=1.57;for(let i=0;i<8;i++)B(br,Math.cos(i*.785)*.36,Math.sin(i*.785)*.36,0,.16,.16,.22,w).rotation.z=i*.785;u.anim.push(t=>w.rotation.z=t)},
()=>{const ice=see('#bff4ff');crown(ice,7,.8,hy+.6);B(M('#6aa8d0',{metalness:.6,roughness:.15}),.26,1.6*tall,0,.14,.66,.9);both(n=>{for(let i=0;i<3;i++)N(ice,0,2.4+i*.05,n*(.5+i*.13),.2,.8-i*.14,.2).rotation.x=n*i*.3});const[a,x,y]=pole(1.6);B(ice,x,y,0,.42,1.1,.42,a);for(const n of[-1,1])N(ice,x,y+n*.72,0,.4,.4,.4,a).rotation.z=n<0?3.14:0;trail('#dffcff',.3)}]};
if(skin>0&&skin<6)SKIN[key][skin-1]();
if(!tier)return;
const flame=(x,y,z,h,par=hips)=>{const f=N(lit(h),x,y,z,.18,.36,.18,par);u.anim.push(t=>f.scale.y=.36+Math.sin(t*13+z*9)*.12)},
ult=()=>{const q=grp(0,0,0);u.ult.push(q);return q},
chains=(par,y,rad,n=10)=>orbit(n,rad,y,(h,i)=>T(steel,0,Math.sin(i*1.7)*.12,0,.15,i%2,h),.8,par);
const MS={
s0:[()=>boots(l=>{C3(steel,-.14,-.78,0,.12,.2,.12,l);S3(lit(acc),-.14,-.92,0,.1,.12,.1,l)}),
()=>both(n=>{C3(steel,-.46,1.62,n*.2,.2,.62,.2);flame(-.46,1.14,n*.2,'#3ab8ff')}),
()=>{S3(armor,-.02,hy+.1,0,.56,.4,.56);B(lit(acc),.27,hy+.04,0,.05,.13,.46);cape(see(acc),4,1.3)},
()=>{const q=ult();for(const[d,sp]of[[1.5,2],[1.8,-1.5]]){const h=grp(0,1.4,0,q),o=T(lit('#ffd75a'),0,0,0,d,true,h);o.scale.z=.2;u.anim.push(t=>{h.rotation.x=Math.sin(t*sp)*.5;h.rotation.z=Math.cos(t*sp)*.5})}both(n=>{B(prestige,-.55,1.75,n*.48,.08,.14,.6).rotation.x=-n*.4;flame(-.55,1.62,n*.75,'#3ab8ff')})}],
s1:[()=>{pads(a=>{B(lit('#8ff6ff'),.05,-.84,0,.25,.2,.25,a)});B(bone,.26,hy+.04,0,.02,.18,.05);B(bone,.26,hy+.04,0,.02,.05,.18)},
()=>both(n=>{C3(see('#55ffc8'),-.5,1.55,n*.36,.18,.55,.18);C3(steel,-.5,1.86,n*.36,.2,.08,.2)}),
()=>{orbit(2,.9,2,h=>{S3(steel,0,0,0,.2,.13,.2,h);S3(lit(acc),.1,0,0,.07,.07,.07,h)},2);C3(see('#55e8ff'),.22,-.6,0,.62,.03,.62,u.arms[0]).rotation.z=1.57},
()=>{const q=ult(),h=grp(0,hy+.7,0,q);T(lit('#ffe08a'),0,0,0,.9,true,h);for(let i=0;i<4;i++){const a=i*1.571;B(lit('#ffffff'),Math.cos(a)*.45,0,Math.sin(a)*.45,.14,.04,.14,h)}u.anim.push(t=>h.rotation.y=t);B(prestige,.26,1.56,0,.08,.5,.56);both(n=>B(M('#ffffff'),0,2,n*.5,.4,.14,.36));boots(l=>B(prestige,.1,-.6,0,.14,.5,.22,l))}],
s2:[()=>{pads(a=>{for(const z of[-.1,0,.1])N(steel,.26,-.86,z,.08,.2,.08,a).rotation.z=-1.57});boots(l=>B(steel,.12,-.45,0,.14,.24,.24,l))},
()=>both(n=>{S3(col('#8a6a3a'),0,2,n*.58,.62,.4,.55);for(let i=0;i<4;i++)T(steel,.3,1.86-i*.1,n*(.46-i*.11),.12,i%2)}),
()=>{S3(armor,0,hy+.1,0,.58,.44,.56);horns(bone,.5);pads(a=>{B(lit('#ff5a10'),.1,-.86,0,.36,.28,.36,a)})},
()=>{const q=ult();both(n=>{C3(dk,-.45,2.3,n*.42,.22,.8,.22,q);T(gold,-.45,2.7,n*.42,.26,true,q);flame(-.45,2.9,n*.42,'#ff8a20',q)});B(gold,.27,1.55,0,.1,.55,.7);boots(l=>B(gold,.1,-.62,0,.2,.45,.3,l));T(gold,0,1.04,0,.95)}],
s3:[()=>{C3(steel,.26,hy+.2,.12,.12,.22,.12).rotation.z=1.57;S3(lit('#ff4040'),.38,hy+.2,.12,.07,.07,.07);for(const z of[-.3,0,.3])B(col('#6a4a20'),.2,.98,z,.14,.2,.18)},
()=>both(n=>{C3(steel,0,2.2,n*.5,.07,.5,.07);for(let i=0;i<3;i++)T(col('#c87830'),0,2.08+i*.13,n*.5,.22-i*.04);const z=S3(lit('#7adfff'),0,2.52,n*.5,.16,.16,.16);u.anim.push(t=>z.scale.setScalar(.14+Math.random()*.06))}),
()=>{B(steel,-.55,2,.1,.09,.9,.09).rotation.x=-.3;B(steel,-.55,2.55,.3,.08,.08,.4);const q=grp(-.55,2.68,.5);C3(col('#aaaaaa'),0,0,0,.45,.07,.45,q).rotation.z=1.1;S3(lit('#66ff88'),.12,.06,0,.08,.08,.08,q);u.anim.push(t=>q.rotation.y=t*2.5)},
()=>{const q=ult();orbit(6,.55,hy+.62,(h,i)=>B(M(i%2?'#4df3ff':'#ffd75a',{wireframe:true,emissive:i%2?'#4df3ff':'#ffd75a'}),0,0,0,.17,.17,.17,h),1.5,q);T(gold,.3,1.52,0,.4,false);S3(lit('#4df3ff'),.3,1.52,0,.1,.22,.22);both(n=>B(gold,.02,2,n*.45,.4,.12,.3))}],
s4:[()=>both(n=>{const q=grp(.05,.95,n*.36);q.rotation.x=-n*.25;C3(dk,0,.08,0,.06,.2,.06,q);N(see('#b58cff'),0,-.24,0,.1,.44,.06,q).rotation.x=3.14}),
()=>{T(body,0,1.88,0,.62);cape(body,2,1.1);horns(dk,.34)},
()=>orbit(4,.75,1.7,(h,i)=>{N(see('#b58cff'),0,.1,0,.1,.7,.05,h).rotation.x=3.14;B(dk,0,.5,0,.05,.14,.05,h)},1.6),
()=>{const q=ult();for(let i=0;i<10;i++){const h=grp(-.3,1.8,-.45+i*.1,q);N(see(i%2?'#1a0828':'#4a2080'),-.1,-.7,0,.16,1.4+(i%3)*.2,.16,h).rotation.x=3.14;u.anim.push(t=>{h.rotation.z=-.35+Math.sin(t*2.5+i)*.25;h.rotation.x=Math.cos(t*2+i)*.18})}both(n=>{N(lit('#8a3aff'),0,hy+.55,n*.3,.14,.75,.14).rotation.x=n*.8})}],
k0:[()=>{const a=blade(steel,.95,.4);for(let i=0;i<5;i++)N(steel,.45+i*.17,-.96*tall+.26,0,.09,.14,.05,a);pads(x=>{for(const y of[-.55,-.68])T(dk,0,y,0,.28,true,x)})},
()=>{S3(col('#a81820'),.16,hy,0,.34,.52,.5);horns(bone,.45);B(dk,.34,hy+.06,.05,.01,.42,.02).rotation.x=.45;for(const z of[-.09,.09])S3(lit('#ffd030'),.33,hy+.07,z,.04,.07,.09);for(const z of[-.08,.08])N(bone,.34,hy-.14,z,.05,.14,.05)},
()=>{B(armor,-.05,2.02*tall,0,.5,.18,1);cape(col('#2a0408'),6,1.4);chains(hips,1.3,.8)},
()=>{const q=ult();for(let i=0;i<4;i++)both(n=>B(lit('#ff2a10'),.27,1.3+i*.17,n*.16,.04,.05,.28,q).rotation.x=n*.35);const a=blade(col('#1a0604'),1.9,.46);B(lit('#ff5a00'),1.25,-.96*tall,0,1.8,.11,.09,a);for(let i=0;i<6;i++)flame(.5+i*.3,-.96*tall+.36,0,'#ff5a00',a)}],
k1:[()=>{pads(a=>{for(const z of[-.12,0,.12])N(see(acc),.18,-1.3,z,.07,.55,.07,a).rotation.z=-2.4});T(lit(acc),.08,hy+.02,0,.62,false)},
()=>orbit(3,.95,1.4,h=>{S3(see('#9bffea'),0,0,0,.26,.3,.26,h);for(const y of[-.17,.17])T(dk,0,y,0,.22,true,h)},1.2),
()=>{crown(dk,6,.55,hy+.55);for(let i=-2;i<3;i++)S3(lit('#ff3adf'),.24,hy+.28-Math.abs(i)*.03,i*.09,.06,.08,.06)},
()=>{const q=ult();orbit(9,.75,hy+.55,(h,i)=>N(M('#0a0614',{metalness:.9,roughness:.15}),0,Math.sin(i*3)*.14,0,.13,.5,.1,h),.6,q);S3(lit('#e8dcff'),.22,1.55,0,.22,.34,.34,q);T(lit('#b58cff'),.22,1.55,0,.55,false,q)}],
k2:[()=>{T(dk,0,1.92*tall,0,.7);for(let i=0;i<8;i++)N(steel,Math.cos(i*.785)*.36,2.02*tall,Math.sin(i*.785)*.36,.09,.24,.09);if(u.wpn)for(const y of[-.34,.34])T(gold,1.1,-.94,0,.5,false,u.wpn)},
()=>both(n=>{C3(dk,-.1,2.28,n*.62,.36,.18,.36);flame(-.1,2.55,n*.62,'#ff7a10')}),
()=>{for(let i=0;i<8;i++){N(col('#2a2a30'),Math.cos(i*.785)*.3,hy+.55,Math.sin(i*.785)*.3,.11,.62,.11)}T(dk,0,hy+.3,0,.72)},
()=>{const q=ult(),ob=M('#141018',{metalness:.95,roughness:.2});B(ob,.27,1.6*tall,0,.18,.72,.98,q);for(const z of[-.3,0,.3])B(gold,.38,1.6*tall,z,.02,.72,.05,q);both(n=>B(ob,0,2.14,n*.62,.62,.3,.5,q));const a=weapon();C3(dk,.55,-.94*tall,0,.11,1.7,.11,a).rotation.z=1.57;B(ob,1.4,-.94*tall,0,.6,.72,.66,a);B(lit('#ff8a10'),1.4,-.94*tall,0,.64,.22,.7,a)}]};
for(let i=0;i<tier;i++)MS[key][i]();
if(tier>=3)trail(acc,tier>3?.8:.45)}
/* save migration: milestone indices moved from 4-7 to 6-9 */
if(!save.v2){for(const k in save.eq)if(save.eq[k]>=4&&save.eq[k]<=7)save.eq[k]+=2;save.v2=1}
/* victory spotlight */
let cut=null;
const finish0=finish;finish=win=>{if(state!='play')return;const w=win=='killer'?S.k:win=='surv'?(S.me!=S.k&&S.me.out?S.me:S.surv.find(u=>u.out)):null;if(!w)return finish0(win);
const killer=w==S.k,key=(killer?'k':'s')+w.type,skin=w.me?eq(key):0,q={x:clamp(w.x,140,WW-140),y:clamp(w.y,140,WH-140),phase:0};collide(q,40);
const stage=new T3.Group,hero=rig(key,skin),fx=(geo,m)=>{const o=P(stage,geo,m,0,-9,0,1,1,1);o.visible=false;return o};stage.position.set(q.x*K,0,q.y*K);stage.add(hero);scene.add(stage);
hero.userData.boost=skin==9?4:1;state='cut';S.winCutscene=3.2;$('pad').hidden=true;$('gl').style.transform='';
cut={win,key,killer,id:w.type,ult:skin==9,hero,stage,q,name:(w.me=='You'?killer?KILL[w.type][0]:SURV[w.type][0]:w.name),
ring:fx(RING,G(killer?'#ff5533':'#66ffcc')),beam:fx(CYL,new T3.MeshBasicMaterial({color:'#cbb8ff',transparent:true,opacity:.3,blending:T3.AdditiveBlending,depthWrite:false})),
prop:fx(BOX,M('#ffd75a',{emissive:'#aa7700'})),chains:[...Array(8)].map(()=>fx(RING,M('#888890',{metalness:9}))};tone(220,440,1.2,.12,0,'sawtooth');tone(330,660,1.4,.08,.2,'triangle')};
function victory(t,dt){S.winCutscene-=dt;const{hero:o,id,killer,ult,q,stage}=cut,u=o.userData,p=3.2-S.winCutscene,e=Math.min(1,p),A0=u.arms[0].rotation,A1=()=>u.arms[1].rotation;
for(const d of dyn.values())d.visible=false;tether.visible=auraK.visible=auraS.visible=false;stain.intensity=0;
o.position.set(0,0,0);o.rotation.set(0,0,0);o.visible=true;pose(o,t,false,null,dt);
const burst=(n,c,rad,y)=>{const a=R(TAU);spark({x:q.x+Math.cos(a)*rad*20,y:q.y+Math.sin(a)*rad*20},c,n,y)};
if(killer&&id==0){A1().z=2.9*e;u.hips.rotation.x=Math.sin(p*1.6)*.14;if(ult){burst(4,'#ff2a10',1.6,.2);if(u.wpn)u.wpn.rotation.z=p<2.2?p*13:0;if(p>2.2){A1().z=.5;u.hips.rotation.z=-.45}}}
if(killer&&id==1){o.position.y=e*(ult?2:1.1);A0.set(1.5*e,0,.4);A1().set(-1.5*e,0,.4);burst(2,ult?'#b58cff':'#59f3ff',1.1,1+o.position.y);if(ult){cut.beam.visible=true;cut.beam.position.set(0,6,0);cut.beam.scale.set(1.4+Math.sin(t*9)*.15,14,1.4+Math.sin(t*9)*.15)}}
if(killer&&id==2){const hit=ult?2.6:1.3;A1().z=p<hit?2.9*Math.min(1,p/.9):.25;if(p>hit){const c=cut.ring,d=1+(p-hit)*9;c.visible=true;c.position.set(0,.1,0);c.rotation.x=1.57;c.scale.set(d,d,.6);S.shake=1}
if(ult){burst(3,'#ffb020',.7,2.8);cut.chains.forEach((c,i)=>{c.visible=true;const a=i*.785;c.position.set(Math.cos(a)*1.7,Math.min(2.6,p*1.2+(i%3)*.3)-.2,Math.sin(a)*1.7);c.scale.set(.4,.6,.4);c.rotation.y=a+(i%2)*1.57})}}
if(!killer){if(ult){burst(3,SHOP[cut.key][0][2],1,R(2.5));const d=1+Math.min(.45,p*.3);u.ult.forEach(x=>x.scale.set(d,1,d))}
if(id==0){const a=p*3.2;o.position.set(Math.cos(a)*1.3,0,Math.sin(a)*1.3);o.rotation.y=-a-1.57;pose(o,t,true,null,dt);A0.z=A1().z=2.7;if(ult)burst(5,'#ffd75a',1.3,1)}
if(id==1){A1().z=2.5*e;A0.z=.9*e;const c=cut.prop;c.visible=true;c.material=G('#44ff88');c.position.set(0,3.1,0);c.scale.set(.18,.18,.8*e);c.rotation.y=t*2;const h=cut.chains[0];h.visible=true;h.position.set(0,3.1,0);h.scale.set(1.3*e,1.3*e,.5);h.rotation.y=t*2+1.57}
if(id==2){const pump=Math.max(0,Math.sin(p*7));A0.set(.7,0,1.9);A1().set(-.7,0,1.9+pump*1);u.hips.position.y=pump*.12;if(ult)burst(3,'#ff8a20',.5,2.7)}
if(id==3){A1().z=p<.6?p*4:2.4;const c=cut.prop,f=Math.max(0,p-.5)%1.3/1.3;c.visible=true;c.position.set(.5,1.9+Math.sin(f*Math.PI)*2,.55);c.scale.set(.12,.7,.12);c.rotation.z=t*11}
if(id==4){o.visible=p>1.1;if(p<1.7)burst(8,'#2a1845',.6,R(2));u.hips.rotation.z=-Math.min(.8,Math.max(0,p-1.8));A0.z=A1().z=-.6;if(ult)u.flow.forEach((f,i)=>f.rotation.x=Math.sin(t*5+i)*.6)}}
if(u.trail&&Math.random()<.6)burst(1,u.trail,.5,R(2));
for(const b of bits)if(b.l>0){b.l-=dt;b.vy-=3*dt;b.o.position.x+=b.vx*dt;b.o.position.y+=b.vy*dt;b.o.position.z+=b.vz*dt;if(b.l<=0)b.o.position.y=-9}
const a=-.9+p*.55,d=6.6-e*1.6+(killer&&id==1?1:0),x=q.x*K,z=q.y*K;cam.fov=60;cam.updateProjectionMatrix();cam.position.set(x+Math.cos(a)*d,3.4,z+Math.sin(a)*d);cam.lookAt(x,1.6+(killer&&id==1?e:0),z);
o.rotation.y+=killer||id!=0?-a:0;
pl[0].position.set(x+Math.cos(a)*2,3.5,z+Math.sin(a)*2);pl[0].color.set(killer?'#ff2233':'#ffe0a0');pl[0].intensity=2+Math.sin(t*6);
ren.render(scene,cam);g.clearRect(0,0,innerWidth,innerHeight);text(`${cut.name} ${cut.name=='You'?'win':'wins'}${ult?' · Level 100':''}`,innerWidth/2,innerHeight*.14,24,killer?'#ff5566':'#ffd257');
if(S.winCutscene<=0){const w=cut.win;scene.remove(stage);cut=null;state='play';finish0(w)}}
const draw1=draw;draw=(t,dt)=>state=='cut'?victory(t,dt):draw1(t,dt);
/* ===== Update 2.02: bigger maps, new maps, skill checks ===== */
MAPS.push(['Abyssal Reactor','Catwalks, pipes, coolant pools'],['Frostbound Ruins','Stone pillars, broken walls, snow']);
let hazards=[];
const buildMap0=buildMap;buildMap=id=>{buildMap0(id);hazards=[];
const OX=(WW-1600)/2,OY=(WH-1200)/2;
if(id<3){walls=walls.filter(w=>w.type=='edge'||(w.x+=OX,w.y+=OY,w.x+w.w<WW-60&&w.y+w.h<WH-60));for(const l of lights){l.x+=OX;l.y+=OY}}
const fits=(x,y,w,h,gap=55)=>x>130&&y>130&&x+w<WW-130&&y+h<WH-130&&!walls.some(o=>x<o.x+o.w+gap&&x+w>o.x-gap&&y<o.y+o.h+gap&&y+h>o.y-gap);
const add=(x,y,w,h,type,low)=>{if(fits(x,y,w,h))wall(x,y,w,h,type,low)};
const scatter=(n,w,h,type,low,outer)=>{for(let i=0,k=0;i<n&&k<600;k++){const x=R(WW-260,130)|0,y=R(WH-260,130)|0,v=Math.random()<.5&&w!=h,a=v?h:w,b=v?w:h;if(outer&&x>OX+100&&x<WW-OX-100&&y>OY+100&&y<WH-OY-100)continue;if(fits(x,y,a,b)){wall(x,y,a,b,type,low);i++}}};
if(id==0){scatter(60,28,28,'tree',false,true);scatter(10,110,18,'log',true)}
if(id==1){scatter(10,160,18,'ward',false,true);scatter(12,56,26,'bed',true)}
if(id==2){scatter(12,130,60,'box1',false,true);scatter(12,90,20,'crate',true)}
if(id==3){const cx=WW/2,cy=WH/2;add(cx-110,cy-110,220,220,'core');
for(const s of[-1,1]){for(const o of[-430,-90,250]){add(cx+o,cy+s*330,180,26,'reactor');add(cx+s*560,cy+o*.8,26,160,'reactor')}}
scatter(18,150,24,'reactor');scatter(14,110,20,'pipe',true);scatter(10,60,60,'reactor');
for(const[x,y]of[[-330,-170],[330,170],[-330,190],[330,-190],[0,-520],[0,520],[-760,0],[760,0]])hazards.push({x:cx+x,y:cy+y,r:62});
for(const h of hazards)lights.push({x:h.x,y:h.y,r:120,col:'60,255,140'});lights.push({x:cx,y:cy-150,r:200,col:'80,220,255'},{x:cx,y:cy+150,r:200,col:'80,220,255'})}
if(id==4){for(let x=300;x<WW-300;x+=300)for(let y=270;y<WH-270;y+=330)add(x+R(40,-40),y+R(40,-40),54,54,'pillar');
scatter(14,170,22,'ruin');scatter(10,22,150,'ruin');scatter(14,100,20,'ruin',true);scatter(8,44,44,'ice');
for(const[x,y]of[[400,380],[1680,380],[1040,780],[400,1180],[1680,1180],[1040,250],[1040,1310]])lights.push({x,y,r:140,col:'120,190,255',fire:0})}
grid=[...Array(COLS*ROWS)].map((_,i)=>{const x=i%COLS*CS+20,y=(i/COLS|0)*CS+20;return walls.some(w=>x>w.x-12&&x<w.x+w.w+12&&y>w.y-12&&y<w.y+w.h+12)?1:0})};
/* map scenery */
let snow=null,pools=[];
const build0=build3D;build3D=()=>{build0();snow=null;pools=[];const W2=WW*K,H2=WH*K;
if(mapId==3){for(const h of hazards){const o=P(world,CYL,M('#1aff7a',{emissive:'#10cc55',transparent:true,opacity:.75}),h.x*K,.04,h.y*K,h.r*K*2,.06,h.r*K*2);o.castShadow=false;pools.push(o);P(world,RING,M('#d0b020'),h.x*K,.1,h.y*K,h.r*K*2,h.r*K*2,1).rotation.x=1.57}
for(const z of[H2*.22,H2*.78]){P(world,BOX,M('#4a545c',{metalness:.8}),W2/2,5.6,z,W2*.9,.2,1.6);for(const d of[-.75,.75])P(world,BOX,M('#c8a020'),W2/2,6.1,z+d,W2*.9,.08,.08)}
for(let n=0;n<4;n++)P(world,RING,G('#33ffcc'),W2/2,3.6+n*.7,H2/2,12-n,12-n,1).rotation.x=1.57}
if(mapId==4){for(const[x,y]of[[520,520],[1560,1040]]){for(let n=0;n<3;n++)P(world,CYL,M('#788694'),x*K,.03+n*.03,y*K,9-n*2.2,.06,9-n*2.2).castShadow=false;}
const geo=new T3.BufferGeometry,a=new Float32Array(1500);for(let i=0;i<1500;i+=3){a[i]=R(20,-20);a[i+1]=R(9);a[i+2]=R(20,-20)}geo.setAttribute('position',new T3.BufferAttribute(a,3));snow=new T3.Points(geo,new T3.PointsMaterial({color:'#ffffff',size:.09}));snow.frustumCulled=false;world.add(snow)}};
/* skill checks */
const hit=document.createElement('button');hit.style.cssText='position:fixed;z-index:4;left:50%;top:58%;transform:translateX(-50%);display:none;border:2px solid #ffd257;background:#000c;font-weight:700';document.body.appendChild(hit);
let chk=null,next=3;
function resolve(ok){if(!chk)return;const q=chk.gen,m=S.me;chk=null;hit.style.display='none';next=R(5,2.5);
if(ok){q.p=Math.min(.995,q.p+.04);tone(700,1400,.15,.12);pop(q,'Great! +4%');spark(q,'#66ff88',20)}
else if(q.p<1){q.p=Math.max(0,q.p-.07);spark(q,'#ffaa22',50);spark(q,'#222222',20,1.4);tone(1100,180,.45,.3,0,'square');tone(150,60,.4,.25,0,'sawtooth');pop(q,'Missed! -7%',true);S.shake=.3;if(!(m.quiet>0)&&!S.lms)S.k.goal={x:q.x,y:q.y}}}
function press(){if(state=='play'&&chk&&chk.t>.15){const f=chk.t/chk.dur;resolve(f>=chk.a&&f<=chk.a+.17)}}
hit.onpointerdown=e=>{e.preventDefault();audio();press()};$('act').addEventListener('pointerdown',press);
addEventListener('keydown',e=>{if(!e.repeat&&(e.code=='KeyE'||e.code=='Space'))press()});
const start1=start;start=map=>{chk=null;next=3;hit.style.display='none';start1(map)};
const update3=update;update=dt=>{for(const u of[S.k,...S.surv])if(hazards.some(h=>D(h,u)<h.r))u.slow=Math.max(u.slow||0,.15);
update3(dt);if(state!='play'){chk=null;hit.style.display='none';return}
const m=S.me,q=m!=S.k&&m.hp>0&&!m.out&&!m.dead&&S.bar!=null&&done()<4&&S.gens.find(g=>g.p<1&&D(g,m)<48);
if(chk){chk.t+=dt;if(m.hp<=0||D(m,chk.gen)>60||chk.t>=chk.dur)resolve(false)}
else if(q&&q.p<.95&&(next-=dt)<=0){chk={gen:q,t:0,dur:1.4,a:R(.7,.42)};tone(1200,1200,.09,.15);tone(1600,1600,.09,.15,.12)}
for(const g of S.gens)if(g.p>.6&&g.p<1&&Math.random()<dt*(g.p-.6)*25){spark(g,'#ffcc33',2,1.2);spark({x:g.x+R(12,-12),y:g.y},'#555560',1,1.8)}};
const draw2=draw;draw=(t,dt)=>{draw2(t,dt);
if(state=='play'){for(const o of pools)o.material.emissiveIntensity=.7+Math.sin(t*3)*.3;
if(snow){snow.position.set(S.me.x*K,-((t*1.2)%3),S.me.y*K)}}
if(state!='play'||!chk){hit.style.display='none';return}
const W=innerWidth,y=innerHeight*.5,w=Math.min(280,W-40),x=W/2-w/2;rect(x-4,y-4,w+8,26,'#000d');rect(x,y,w,18,'#333');rect(x+w*chk.a,y,w*.17,18,'#3ddc6a');rect(x+w*Math.min(1,chk.t/chk.dur)-3,y-7,6,32,'#fff');
text('SKILL CHECK',W/2,y-14,15,'#ffd257');hit.style.display='';hit.textContent=touch?'HIT':'HIT (E or Space)'};
/* ===== Update 2.03: new rules, map preview, punch, dizzy killer ===== */
[['Dread Howl',20],['Wraith Rush',18],['Ground Quake',22]].forEach((a,i)=>KILL[i][6]=a);
const power0=killerPower;killerPower=i=>{if(i<2)return power0(i);const k=S.k;k.cd[2]=KILL[k.type][6][1];
if(k.type==1){k.rush=3;tone(200,900,.6,.2,0,'sawtooth');spark(k,'#7df9ff',50);return}
const quake=k.type==2,range=quake?180:220;for(const u of S.surv)if(!u.out&&!u.dead&&D(u,k)<range)u.slow=quake?2.5:3;
if(quake){for(const q of S.gens)if(q.p<1&&D(q,k)<250)q.p=Math.max(0,q.p-.1);S.shake=.5}
tone(quake?70:400,quake?30:80,1,.3,0,'sawtooth');S.fx.push({x:k.x,y:k.y,t:.8,r:range,col:'255,60,60'});for(let n=0;n<40;n++)spark({x:k.x+Math.cos(n*.157)*range*.6,y:k.y+Math.sin(n*.157)*range*.6},quake?'#ffaa33':'#ff2233',1,.3)};
const start3=start;start=map=>{start3(map);S.t=210;S.deadN=0;S.k.cd=[0,0,0];S.k.rush=0};
const update4=update;update=dt=>{const k=S.k;k.rush=(k.rush||0)-dt;for(const u of S.surv)u.punch=(u.punch||0)-dt;
update4(dt);if(state!='play')return;
const n=S.surv.filter(u=>u.dead).length;if(n>S.deadN){if(!S.lms){S.t+=30*(n-S.deadN);pop(S.me,'+30s elimination',true)}S.deadN=n}
if(!k.me&&!k.dummy&&k.stun<=0&&k.blind<=0&&k.cd[2]<=0&&S.surv.some(u=>u.hp>0&&!u.out&&!u.dead&&D(u,k)<170&&los(k,u)))killerPower(2)};
/* Brawler punch */
const ring=new T3.Mesh(RING,new T3.MeshBasicMaterial({color:'#ffd257',transparent:true,depthWrite:false}));ring.visible=false;scene.add(ring);
const stun1=stun;stun=(t,by)=>{stun1(t,by);if(by&&by.type==2&&S.k.stun>0){by.punch=.65;by.a=Math.atan2(S.k.y-by.y,S.k.x-by.x);by.hit=false}};
const pose0=pose;pose=(o,t,move,e,dt)=>{const u=o.userData;if(e){u.hips.rotation.x=u.hips.rotation.y=0}pose0(o,t,move,e,dt);if(!e)return;const arm=u.arms[1].rotation,off=u.arms[0].rotation;
if(e.punch>0){const p=1-e.punch/.65,ease=(a,b,f)=>a+(b-a)*Math.min(1,Math.max(0,f));
if(p<.4){const f=p/.4;u.hips.rotation.y=ease(0,-.9,f);arm.z=ease(arm.z,-1,f);off.z=ease(off.z,1.2,f);u.hips.position.y-=.12*f}
else if(p<.65){const f=(p-.4)/.12;u.hips.rotation.y=ease(-.9,.8,f);arm.z=ease(-1,2.1,f);off.z=-.4;u.hips.position.y+=ease(-.12,.16,f);
if(!e.hit&&f>=1){e.hit=true;ring.position.set((e.x+Math.cos(e.a)*22)*K,1.9,(e.y+Math.sin(e.a)*22)*K);ring.rotation.y=Math.PI/2-e.a;ring.userData.t=.35;spark({x:e.x+Math.cos(e.a)*22,y:e.y+Math.sin(e.a)*22},'#ffcc33',35,1.8);hiss(.2,.4);S.shake=.35}}
else{const f=(p-.65)/.35;u.hips.rotation.y=ease(.8,0,f);arm.z=ease(2.1,arm.z,f)}}
if(e==S.k&&e.stun>0){u.hips.rotation.x=Math.sin(t*6)*.3;u.hips.rotation.z=u.lean+Math.cos(t*4.5)*.25;o.rotation.y+=Math.sin(t*3)*.35;arm.z=.5+Math.sin(t*8)*.5;arm.x=-.7;off.z=.5+Math.cos(t*7)*.5;off.x=.7}
else if(e==S.k){arm.x=off.x=0}};
/* cartoon stars and spiral */
const dizzy=new T3.Group,gold=new T3.MeshBasicMaterial({color:'#ffe033'}),stars=[0,1,2,3,4].map(i=>{const q=new T3.Group;for(let n=0;n<5;n++){const a=n*1.2566,c=new T3.Mesh(CONE,gold);c.scale.set(.13,.24,.06);c.position.set(Math.sin(a)*.15,Math.cos(a)*.15,0);c.rotation.z=-a;q.add(c)}const mid=new T3.Mesh(BALL,gold);mid.scale.set(.2,.2,.08);q.add(mid);q.position.set(Math.cos(i*1.2566)*.75,0,Math.sin(i*1.2566)*.75);dizzy.add(q);return q});
const swirl=new T3.Group;for(let i=0;i<26;i++){const d=new T3.Mesh(BALL,G('#ffffff')),a=i*.55;d.scale.setScalar(.04+i*.0025);d.position.set(Math.cos(a)*i*.018,0,Math.sin(a)*i*.018);swirl.add(d)}swirl.position.y=.28;dizzy.add(swirl);dizzy.visible=false;scene.add(dizzy);
const draw3=draw;draw=(t,dt)=>{const on=state=='play'&&S.k.stun>0;dizzy.visible=on;
if(on){const k=S.k;dizzy.position.set(k.x*K,k.type==2?3.75:3.35,k.y*K);dizzy.rotation.y=t*4;swirl.rotation.y=t*6;stars.forEach((q,i)=>{q.position.y=Math.sin(t*7+i*2)*.13;q.rotation.y=-t*4;q.rotation.z=t*3+i})}
const life=ring.userData.t-=dt;ring.visible=state=='play'&&life>0;if(ring.visible){const d=.4+(.35-life)*6;ring.scale.set(d,d,.6);ring.material.opacity=life/.35}
draw3(t,dt)};
/* map previews */
const thumbs=[];function thumb(id){if(thumbs[id])return thumbs[id];buildMap(id);const c=document.createElement('canvas');c.width=104;c.height=78;const x=c.getContext('2d'),f=104/WW;x.fillStyle=['#24361f','#4a4d52','#4a3a2a','#20262c','#8ea3b5'][id];x.fillRect(0,0,104,78);
for(const h of hazards){x.fillStyle='#1aff7a';x.beginPath();x.arc(h.x*f,h.y*f,h.r*f,0,TAU);x.fill()}
for(const w of walls){if(w.type=='edge')continue;x.fillStyle=w.low?'#ffd257':w.type=='tree'?'#0c2a14':w.type=='pillar'?'#eef6ff':WC[w.type];x.fillRect(w.x*f,w.y*f,Math.max(2,w.w*f),Math.max(2,w.h*f))}
for(const l of lights){x.fillStyle=`rgb(${l.col})`;x.beginPath();x.arc(l.x*f,l.y*f,2,0,TAU);x.fill()}return thumbs[id]=c.toDataURL()}
const card=(id,w)=>`<img src="${thumb(id)}" width="${w}" alt="${MAPS[id][0]} layout" style="vertical-align:middle;border:2px solid #d9b56a;border-radius:8px;margin-right:8px">`;
const lobby0=lobby;lobby=()=>{lobby0();if(tab!='play')return;const row=$('ui').querySelector('.row'),view=document.createElement('div');let shown=0;const show=id=>{view.innerHTML=card(id,156)+`<b>${MAPS[id][0]}</b>`};show(shown);row.before(view);
row.querySelectorAll('button').forEach((b,i)=>{b.insertAdjacentHTML('afterbegin',card(i,62));for(const n of['pointerenter','focus','pointerdown'])b.addEventListener(n,()=>show(i))})};
/* ===== Update 2.04: ability models, milestone evolutions, smarter bots ===== */
/* bot AI */
let clockT=0;
function pickGen(s){const open=S.gens.filter(o=>o.p<1),last=4-done()<=1;
const score=o=>D(o,s)+(last?0:300*S.surv.filter(b=>b!=s&&!b.me&&!b.out&&!b.dead&&b.hp>0&&!b.flee&&b.gen==o).length)-(s.gen==o?90:0);
return s.gen=open.sort((a,b)=>score(a)-score(b))[0]}
function atGen(s,q,spd,dt){const a=S.surv.indexOf(s)*1.2566,p={x:q.x+Math.cos(a)*34,y:q.y+Math.sin(a)*34},dest=free(p.x,p.y)?p:q;
if(D(s,q)>46)return go(s,dest,spd,dt);
if(dest!=q&&D(s,dest)>8&&los(s,dest)){const b=Math.atan2(dest.y-s.y,dest.x-s.x),v=Math.min(spd*.6*dt,D(s,dest));move(s,Math.cos(b)*v,Math.sin(b)*v)}work(s,dt)}
const go0=go;go=(e,target,speed,dt)=>{go0(e,target,speed,dt);if(e.me||!S.surv.includes(e))return;
let px=0,py=0;for(const o of S.surv){if(o==e||o.out||o.dead)continue;const d=D(o,e);if(d<28){const a=d>.1?Math.atan2(e.y-o.y,e.x-o.x):S.surv.indexOf(e)*1.26;px+=Math.cos(a)*(28-d)/28;py+=Math.sin(a)*(28-d)/28}}
if(px||py)move(e,px*45*dt,py*45*dt);
let k=e.stk;if(!k||clockT-k.last>.15)k=e.stk={t:0,x:e.x,y:e.y,side:1};k.last=clockT;k.t+=dt;
if(k.t>=.6){if(Math.hypot(e.x-k.x,e.y-k.y)<5&&D(e,target)>20){const a=e.a+1.5708*k.side;k.side=-k.side;move(e,Math.cos(a)*16,Math.sin(a)*16);e.path=bfs(e,target);e.think=.4}k.t=0;k.x=e.x;k.y=e.y}};
/* skins and tiers for ability objects */
const skinOf=u=>u&&u.me?eq((u==S.k?'k':'s')+u.type):0,tierOf=u=>{const n=skinOf(u);return n>5?n-5:0};
const cast0=cast;cast=(u,i)=>{const id=u.ab[i],gen=id=='overclock'&&S.gens.filter(o=>o.p<1).sort((a,b)=>D(a,u)-D(b,u))[0],n=[S.auras.length,S.gadgets.length,S.decoys.length],ok=cast0(u,i);if(!ok)return ok;
if(S.auras.length>n[0])S.auras[S.auras.length-1].by=u;if(S.gadgets.length>n[1])S.gadgets[S.gadgets.length-1].a=u.a;if(S.decoys.length>n[2])S.decoys[S.decoys.length-1].skin=skinOf(u);
if(gen)u.wrench=gen;return ok};
const power1=killerPower;killerPower=i=>{const n=S.fakes.length;power1(i);for(const f of S.fakes.slice(n))f.skin=skinOf(S.k)};
/* model helpers: everything faces +x */
const met=(c,o)=>M(c,{metalness:.85,roughness:.3,...o}),glo=c=>M(c,{emissive:c,emissiveIntensity:.9}),holo=c=>M(c,{emissive:c,transparent:true,opacity:.45});
const steel=()=>met('#c8d0d8'),dark=()=>met('#2a2e36'),gilt=()=>met('#e8b838',{emissive:'#3a2800'});
const sub=(par,x=0,y=0,z=0)=>{const q=new T3.Group;q.position.set(x,y,z);par.add(q);return q};
const bx=(g,m,x,y,z,a,b,c)=>P(g,BOX,m,x,y,z,a,b,c),cy=(g,m,x,y,z,a,b,c)=>P(g,CYL,m,x,y,z,a,b,c),sp=(g,m,x,y,z,d)=>P(g,BALL,m,x,y,z,d,d,d),cn=(g,m,x,y,z,a,b,c)=>P(g,CONE,m,x,y,z,a,b,c);
const tor=(g,m,x,y,z,d,flat)=>{const o=P(g,RING,m,x,y,z,d,d,d*.6);if(flat)o.rotation.x=1.5708;else o.rotation.y=1.5708;return o};
/* each builder returns a group with userData.anim(t,obj) */
function empModel(n){const g=new T3.Group,leg=n>=4?met('#3a2060'):n?steel():dark(),head=sub(g,0,1.02,0);
for(let i=0;i<3;i++){const q=sub(g);q.rotation.y=i*2.094;cy(q,leg,.28,.3,0,n?.14:.09,.75,n?.14:.09).rotation.z=.65;bx(q,leg,.52,.05,0,.2,.1,.2)}
cy(g,n>=4?gilt():dark(),0,.65,0,n>=4?.42:.28,.4,n>=4?.42:.28);bx(head,n>=4?met('#4a2a80'):dark(),0,0,0,.5,.3,.42);
const barrel=n>=4?gilt():n?met('#b8903a'):steel();for(const z of n>=2?[-.13,.13]:[0]){cy(head,barrel,.42,0,z,.13,.45,.13).rotation.z=1.5708;sp(head,glo('#44eeff'),.68,0,z,.1)}
const core=sp(head,glo('#44eeff'),0,.24,0,.26),coil=n>=2?sub(head,.45,0,0):null;if(coil)tor(coil,met('#c87830'),0,0,0,.5);
const sat=n>=3?sub(g,0,1.55,0):null;if(sat){sp(sat,steel(),.5,0,0,.16);bx(sat,glo('#4488ff'),.5,0,0,.04,.04,.42)}
const prism=n>=4?cn(head,holo('#c890ff'),0,.95,0,.34,.5,.34):null;
g.userData.anim=(t,q)=>{const k=S.k;head.rotation.y=D(q,k)<220?-Math.atan2(k.y-q.y,k.x-q.x):t*1.2;core.scale.setScalar(.24+Math.sin(t*7)*.05);if(coil)coil.rotation.x=t*9;if(sat)sat.rotation.y=t*2.5;if(prism)prism.rotation.y=t*3};return g}
function wireModel(n){const g=new T3.Group,L=1.7,post=n>=4?gilt():steel(),beams=[],fx=[],beam=(y,c)=>{const b=bx(g,glo(c),0,y,0,.04,.04,L*2);beams.push(b);return b};
for(const z of[-L,L]){if(n>=4){cy(g,dark(),0,.45,z,.3,.9,.3);cn(g,post,0,1.05,z,.34,.35,.34);const d=sp(g,glo('#ff44dd'),0,1.45,z,.22);d.scale.y=.34;fx.push(d)}else{cy(g,post,0,.32,z,.14,.64,.14);cn(g,dark(),0,.02,z,.24,.2,.24);if(n)for(const y of[.16,.36])cy(g,M('#e8c020'),0,y,z,.17,.08,.17)}
const lamp=sp(g,glo(n?'#ffaa00':'#ff2244'),0,n>=4?.95:.7,z,n?.19:.12);fx.push(lamp)}
beam(.45,'#ff33dd');if(n>=2)beam(.18,'#ff33dd');const braid=n>=4?[...Array(24)].map((_,i)=>sp(g,glo(i%2?'#44eeff':'#ffd75a'),0,.45,0,.09)):[],arcs=n>=3?[0,1,2].map(()=>sp(g,glo('#cfffff'),0,.45,0,.13)):[];
g.userData.anim=t=>{fx.forEach((o,i)=>{o.visible=i>1&&n<4?Math.sin(t*6+i*3)>-.3:true;if(n>=4&&o.position.y>1.3)o.rotation.y=t*4});arcs.forEach((o,i)=>o.position.set(R(.12,-.12),.45+R(.14,-.14),(i-1)*.7+R(.25,-.25)));braid.forEach((o,i)=>{const z=-L+i*L*2/23,a=z*5+t*8+(i%2)*3.14;o.position.set(Math.cos(a)*.15,.45+Math.sin(a)*.15,z)})};return g}
function wrenchOne(par,m,edge,teeth){const w=sub(par);bx(w,m,0,0,0,.14,.9,.1);for(const d of[-1,1]){const h=sub(w,0,d*.55,0);tor(h,m,0,0,0,.3).rotation.y=0;for(const x of[-.11,.11]){bx(h,m,x,d*.14,0,.1,.2,.11);if(edge)bx(h,edge,x,d*.26,0,.11,.04,.12);if(teeth)for(let i=0;i<2;i++)bx(h,edge,x*.55,d*(.1+i*.08),0,.05,.04,.06)}}return w}
function wrenchModel(n){const g=new T3.Group,m=n>=4?gilt():n?met('#eef4ff',{roughness:.12}):steel(),a=wrenchOne(g,m,n>=2?glo('#3aa8ff'):null,n>=2),b=n>=3?wrenchOne(g,m,glo('#3aa8ff'),true):null,ring=n>=4?sub(g):null;
if(n)g.scale.setScalar(1.2);if(ring){tor(ring,holo('#6ab8ff'),0,0,0,2,true);for(let i=0;i<8;i++)bx(ring,holo('#6ab8ff'),Math.cos(i*.785)*1,0,Math.sin(i*.785)*1,.18,.18,.04).rotation.y=-i*.785}
g.userData.anim=t=>{a.rotation.z=.7;a.rotation.y=t*4;if(b){b.rotation.z=-.7;b.rotation.y=-t*4}if(ring)ring.rotation.y=t};return g}
function droneModel(n,base,acc){const g=new T3.Group,hull=met(base,{metalness:.4}),light=glo(acc),spin=[],body=sp(g,hull,0,0,0,.62);body.scale.y=.34;bx(g,light,0,.2,0,.34,.06,.1);bx(g,light,0,.2,0,.1,.06,.34);sp(g,light,.3,0,0,.14);
const area=tor(g,light,0,-1.9,0,7,true);area.scale.z=.4;area.castShadow=false;
if(n){bx(g,hull,-.3,.18,0,.22,.32,.05);bx(g,light,-.3,.38,0,.16,.05,.06);for(const z of[-.45,.45]){bx(g,hull,0,0,z*.8,.1,.06,.2);cy(g,light,0,0,z,.1,.3,.1).rotation.z=1.5708}}
if(n>=2)for(let i=0;i<4;i++){const a=.785+i*1.5708,x=Math.cos(a)*.6,z=Math.sin(a)*.6;bx(g,dark(),x/2,0,z/2,.6,.05,.07).rotation.y=-a;const r=sub(g,x,.1,z);bx(r,steel(),0,0,0,.4,.015,.05);tor(g,light,x,.08,z,.4,true);spin.push(r)}
const wave=n>=2?tor(g,holo(acc),0,-1.92,0,1,true):null,esc=n>=3?sub(g):null;if(esc)for(const x of[-1.1,1.1]){const e=sp(esc,hull,x,.15,0,.24);e.scale.y=.16;sp(esc,light,x,.26,0,.1)}
if(n>=4){for(const z of[-1,1])for(let i=0;i<4;i++)bx(g,gilt(),-.1-i*.05,.1+i*.11,z*(.55+i*.14),.14,.05,.45-i*.07).rotation.x=-z*(.35+i*.12);tor(g,glo('#ffe08a'),0,.62,0,.55,true)}
g.userData.anim=t=>{spin.forEach(r=>r.rotation.y=t*25);if(esc)esc.rotation.y=t*2.2;if(wave){const f=t*.8%1,d=1+f*6;wave.scale.set(d,d,.3);wave.material.opacity=.5*(1-f)}};return g}
function dartModel(n){const g=new T3.Group,serum=glo(n?'#7dffb0':'#3ddc6a'),tip=n>=4?gilt():steel(),twist=sub(g);
if(n>=2){for(const z of[-.08,.08])cy(twist,serum,0,0,z,.11,.45,.11).rotation.z=1.5708;for(const x of[-.22,.22])cy(twist,tip,x,0,0,.3,.07,.3).rotation.z=1.5708}else{cy(g,serum,0,0,0,n?.19:.15,.45,n?.19:.15).rotation.z=1.5708;cy(g,tip,-.24,0,0,.22,.06,.22).rotation.z=1.5708}
cy(g,tip,.38,0,0,.035,.34,.035).rotation.z=1.5708;if(n>=3)cn(g,n>=4?gilt():glo('#c8ffee'),.62,0,0,.17,.3,.17).rotation.z=-1.5708;
if(n)for(let i=0;i<4;i++){const f=sub(g,-.3,0,0);f.rotation.x=i*1.5708;bx(f,tip,0,.12,0,.18,.16,.02)}
const wake=sub(g),dots=[...Array(n>=4?1:8)].map((_,i)=>n>=4?bx(wake,holo('#ffe08a'),-1.15,0,0,1.7,.16,.015):sp(wake,serum,-.4-i*.16,0,0,.11-i*.01));
g.userData.anim=t=>{twist.rotation.x=t*14;if(n==2||n==3)dots.forEach((d,i)=>{const a=t*16-i*.9;d.position.y=Math.sin(a)*(n==2?.16:R(.1,-.1));d.position.z=Math.cos(a)*(n==2?.16:R(.1,-.1))});if(n>=4)dots[0].rotation.x=Math.sin(t*10)*.4};return g}
function hookModel(n){const g=new T3.Group,m=n>=4?gilt():n?steel():dark();sp(g,m,0,0,0,n?.26:.18);
for(let i=0;i<3;i++){const q=sub(g);q.rotation.x=i*2.094;bx(q,m,.14,.14,0,.3,.06,.06).rotation.z=.6;cn(q,m,.32,.22,0,.08,.22,.08).rotation.z=-2.2}
if(n>=4)cn(g,m,.34,0,0,.16,.45,.16).rotation.z=-1.5708;const winch=n>=3?sub(g,-.15,0,0):null;if(winch){tor(winch,steel(),0,0,0,.55);for(let i=0;i<6;i++)bx(winch,steel(),0,Math.cos(i*1.047)*.3,Math.sin(i*1.047)*.3,.1,.09,.09)}
const flare=n>=4?sub(g,.15,0,0):null;if(flare)for(let i=0;i<6;i++){const q=sub(flare);q.rotation.x=i*1.047;bx(q,holo('#fff0a0'),0,.45,0,.04,.45,.04)}
g.userData.anim=t=>{if(winch)winch.rotation.x=t*12;if(flare)flare.scale.setScalar(.8+Math.abs(Math.sin(t*14))*.5)};return g}
function bearModel(n){const g=new T3.Group,m=n>=4?met('#14101a',{roughness:.2}):met('#99a0a8'),rim=n>=4?gilt():dark();tor(g,rim,0,.08,0,n>=2?1.2:1.05,true);cy(g,n>=4?glo('#ff6a10'):dark(),0,.05,0,.4,.08,.4);
for(const side of[-1,1])for(let row=0;row<(n?2:1);row++)for(let i=0;i<6;i++){const a=(i+.5)*.524+(side<0?3.14:0),d=.52-row*.17;cn(g,n>=4?(i%2?gilt():m):m,Math.cos(a)*d,.2,Math.sin(a)*d,.13-row*.03,.34-row*.1,.13-row*.03);if(n>=2&&!row)sp(g,glo('#ff7a20'),Math.cos(a)*d,.38,Math.sin(a)*d,.07)}
if(n>=2)for(let i=0;i<8;i++)cn(g,rim,Math.cos(i*.785)*.72,.1,Math.sin(i*.785)*.72,.14,.3,.14).rotation.set(Math.sin(i*.785)*1.57,0,-Math.cos(i*.785)*1.57);
if(n>=3)for(let c=0;c<3;c++){const q=sub(g);q.rotation.y=c*2.094+.4;for(let i=0;i<4;i++)tor(q,steel(),.82+i*.14,.06,0,.17,i%2==0)}return g}
/* sync models with game objects */
let fx=new Map;const put=(key,make)=>{let o=fx.get(key);if(!o){o=make();fx.set(key,o);scene.add(o)}o.userData.seen=true;return o};
const hide=()=>{for(const o of fx.values())scene.remove(o);fx=new Map};
const up=new T3.Vector3(0,1,0),stretch=(o,a,b,w)=>{const d=b.clone().sub(a),l=d.length()||.01;o.position.copy(a).addScaledVector(d,.5);o.scale.set(w,l,w);o.quaternion.setFromUnitVectors(up,d.normalize())};
const start4=start;start=map=>{hide();clockT=0;start4(map)};
const update5=update;update=dt=>{clockT+=dt;update5(dt)};
const draw4=draw;draw=(t,dt)=>{if(state!='play'){if(fx.size)hide();return draw4(t,dt)}
for(const o of fx.values())o.userData.seen=false;
const at=(o,q,y)=>{o.position.set(q.x*K,y,q.y*K);if(o.userData.anim)o.userData.anim(t,q)};
/* beacon drone and bear traps replace the plain meshes the base renderer would create */
for(const q of S.auras){if(!dyn.has(q)){const n=skinOf(q.by),sk=n>0&&n<6?SHOP.s1[n-1]:0,d=droneModel(n>5?n-5:0,sk?sk[1]:'#e8eef2',sk?sk[2]:DEF.s1[1]);dyn.set(q,d);scene.add(d)}const d=dyn.get(q);if(d.userData.anim)d.userData.anim(t,q)}
for(const q of S.traps)if(q.kind=='bear'&&!dyn.has(q)){const d=bearModel(tierOf(S.k));dyn.set(q,d);scene.add(d)}
for(const q of S.gadgets){const o=put(q,()=>q.kind=='emp'?empModel(tierOf(q.by)):wireModel(tierOf(q.by)));at(o,q,0);if(q.kind=='tripwire')o.rotation.y=-(q.a||0)}
for(const q of S.darts){const o=put(q,()=>dartModel(tierOf(q.by)));at(o,q,1.2);o.rotation.y=-q.a}
for(const u of S.surv){if(u.wrench&&u.quiet>0&&u.wrench.p<1){const o=put('w'+S.surv.indexOf(u),()=>wrenchModel(tierOf(u)));at(o,u.wrench,2.9+Math.sin(t*3)*.12)}
if(u.pull&&!u.out&&!u.dead){const n=tierOf(u),i=S.surv.indexOf(u),a=new T3.Vector3(u.x*K,1.4,u.y*K),b=new T3.Vector3(u.pull.x*K,1.8,u.pull.y*K),h=put('h'+i,()=>hookModel(n));h.position.copy(b);h.userData.anim(t);h.rotation.y=-Math.atan2(u.pull.y-u.y,u.pull.x-u.x);
if(u!=S.me)stretch(put('c'+i,()=>new T3.Mesh(CYL,G('#ffcc55'))),a,b,.07);
if(n>=2)for(let j=0;j<7;j++){const bead=put('b'+i+'_'+j,()=>new T3.Mesh(BALL,G(n>=4?'#ffe08a':'#66e8ff')));bead.position.copy(a).lerp(b,(j+(t*3%1))/7);bead.scale.setScalar(j%2?.13:.2)}}}
for(const[key,o]of fx)if(!o.userData.seen){scene.remove(o);fx.delete(key)}
draw4(t,dt)};
/* ===== Update 2.05: Testing Mode ===== */
let test=null;
const css=document.createElement('style');css.textContent='#xbtn{position:fixed;z-index:8;right:8px;top:calc(8px + env(safe-area-inset-top,0px));width:44px;height:44px;margin:0;padding:0;background:#d5101f;border:2px solid #fff;border-radius:10px;font-weight:900;font-size:20px}#cmd{position:fixed;z-index:7;right:8px;top:calc(60px + env(safe-area-inset-top,0px));width:min(290px,78vw);background:#120e18ee;border:1px solid #d9b56a;border-radius:12px;font-size:13px}#cmd>button{width:100%;margin:0;font-weight:700}#cmdb{max-height:max(170px,calc(100vh - 300px));overflow:auto;touch-action:pan-y;padding:6px}#cmd button{padding:6px 8px;margin:2px;font-size:12px}#cmd h4{margin:8px 2px 2px;color:#ffd257}';document.head.appendChild(css);
const xbtn=document.createElement('button'),panel=document.createElement('div');xbtn.id='xbtn';xbtn.textContent='X';xbtn.setAttribute('aria-label','Exit Testing Mode');panel.id='cmd';xbtn.hidden=panel.hidden=true;document.body.append(xbtn,panel);
const nearestFree=(x,y)=>reachable().map(center).reduce((a,b)=>Math.hypot(b.x-x,b.y-y)<Math.hypot(a.x-x,a.y-y)?b:a);
function dummyRig(key){const o=rig(key,0),straw=M('#c9a060'),wood=M('#6a4525');let n=0;o.traverse(c=>{if(c.isMesh)c.material=n++%4?straw:wood});if(o.userData.wpn)o.userData.wpn.visible=false;
for(let i=0;i<3;i++){const t=P(o.userData.hips,CYL,M(i%2?'#eeeeee':'#cc2222'),.27+i*.012,1.5,0,.5-i*.16,.02,.5-i*.16);t.rotation.z=1.5708}return o}
function wipe(){for(const k in['gadgets','traps','darts','auras','decoys','fakes','clouds','shots','fx','pops'])S[k]=[];for(const o of dyn.values())scene.remove(o);dyn.clear()}
function become(role,type){const at={x:S.me.x,y:S.me.y},h=test.home,me=actor(at,{me:true,type,cd:[0,0,0],hp:4,downs:0,bleed:0,help:0,out:false,dead:false,name:'You',atk:0,wind:0,sense:0,unstop:0,blind:0,lunge:0,rush:0,slow:0,ab:KIT[type]||[]});
const dm=actor(h,{me:false,dummy:true,type:role=='s'?0:2,cd:[9,9,9],hp:4,downs:0,bleed:0,help:0,out:false,dead:false,name:'Training Dummy',atk:0,wind:0,sense:0,unstop:0,blind:0,lunge:0,rush:0,ab:[]});
wipe();for(const g of S.gens)g.n=0;
if(role=='s'){S.surv=[me];S.me=me;S.k=dm;save.s=type}else{S.surv=[dm];S.me=S.k=me;save.k=type}
dyn.set(dm,dummyRig(role=='s'?'k0':'s2'));scene.add(dyn.get(dm));test.role=role;render()}
function startTest(map){audio();test={snap:JSON.stringify(save),freeze:true,nocd:true,t:210,role:'s',open:!touch,tick:0};window.SANDBOX=true;save.force=false;start(map);
test.home=nearestFree(WW/2,WH/2);const p=nearestFree(test.home.x-140,test.home.y);S.me.x=p.x;S.me.y=p.y;yaw=Math.atan2(test.home.y-p.y,test.home.x-p.x);
become('s',save.s);S.pops=[];pop(S.me,'Testing Mode: no bots, no match end',true);xbtn.hidden=panel.hidden=false}
function exitTest(){if(!test)return;const snap=JSON.parse(test.snap);for(const k in save)delete save[k];Object.assign(save,snap);test=null;window.SANDBOX=false;xbtn.hidden=panel.hidden=true;$('pad').hidden=true;hit.style.display='none';chk=null;keys={};held={};stick={x:0,y:0};joy=null;wipe();state='lobby';prev=null;store();lobby()}
xbtn.onclick=()=>{audio();exitTest()};addEventListener('keydown',e=>{if(e.code=='Escape'&&test)exitTest()});
const clock=t=>`${t/60|0}:${String(Math.ceil(t)%60).padStart(2,'0')}`;
function render(){if(!test)return;const killer=test.role=='k',key=test.role+S.me.type,row=(title,list)=>{const h=document.createElement('h4');h.textContent=title;body.appendChild(h);for(const[label,on,fn]of list){const b=document.createElement('button');b.textContent=label;if(on)b.className='on';b.onclick=()=>{b.blur();audio();fn();render()};body.appendChild(b)}};
const top=panel.querySelector('#cmdb'),scroll=top?top.scrollTop:0;panel.innerHTML='';const head=document.createElement('button');head.textContent='COMMAND PANEL '+(test.open?'▲':'▼');head.onclick=()=>{head.blur();test.open=!test.open;render()};panel.appendChild(head);
const body=document.createElement('div');body.id='cmdb';body.hidden=!test.open;panel.appendChild(body);
const time=v=>{S.t=test.t=v};
row('Clock',[['Freeze / Infinite: '+(test.freeze?'ON':'OFF'),test.freeze,()=>{test.freeze=!test.freeze;test.t=S.t}],['3:30',0,()=>time(210)],['1:00',0,()=>time(60)],['0:15',0,()=>time(15)],['+30s',0,()=>time(S.t+30)],['LMS cue',S.lms,()=>{S.lms=!S.lms;S.lmsBanner=S.lms?2.8:0;if(S.lms)[55,82,110].forEach(f=>tone(f,f*.97,2.2,.18,0,'sawtooth'))}]]);
row('Survivor',SURV.map((c,i)=>[c[0],!killer&&S.me.type==i,()=>become('s',i)]));
row('Killer',KILL.map((c,i)=>[c[0],killer&&S.me.type==i,()=>become('k',i)]));
row('Skin / Milestone',[0,1,2,3,4,5,6,7,8,9].map(n=>[skinName(key,n),eq(key)==n,()=>{save.eq[key]=n;wipe();dyn.set(killer?S.surv[0]:S.k,dummyRig(killer?'s2':'k0'));scene.add(dyn.get(killer?S.surv[0]:S.k))}]));
row('Tools',[['Zero cooldown: '+(test.nocd?'ON':'OFF'),test.nocd,()=>test.nocd=!test.nocd],['Clear Gadgets / Reset Dummy',0,()=>{const m=S.me;wipe();const d=killer?S.surv[0]:S.k;Object.assign(d,{x:test.home.x,y:test.home.y,hp:4,stun:0,slow:0,root:0});dyn.set(d,dummyRig(killer?'s2':'k0'));scene.add(dyn.get(d));Object.assign(m,{hp:4,downs:0,stun:0,root:0,slow:0,cd:[0,0,0]});for(const g of S.gens)g.p=0;S.made=0;for(const g of S.gates){g.p=0;g.open=false}}],
...(killer?[]:[['Dummy hits me',0,()=>{const m=S.me,d=S.k,x=d.x,y=d.y;d.x=m.x+30;d.y=m.y;m.iframe=0;hurt(m);d.x=x;d.y=y}]])]);
body.scrollTop=scroll}
const finish1=finish;finish=w=>{if(!test)finish1(w)};
const hurt1=hurt;hurt=u=>{if(!u.dummy)return hurt1(u);spark(u,'#ffd257',25);tone(300,90,.2,.2,0,'square');pop(u,'Hit!')};
const update6=update;update=dt=>{update6(dt);if(!test||state!='play')return;const m=S.me,d=test.role=='s'?S.k:S.surv[0];
if(test.freeze)S.t=test.t;else{S.t=Math.max(0,S.t);test.t=S.t;if(S.t<=15&&S.t>0&&(test.tick-=dt)<=0){test.tick=1;tone(880,880,.08,.15,0,'square')}}
if(test.nocd){m.cd=[0,0,0];m.st=100}
if(d.stun<=0&&d.root<=0){d.x=test.home.x;d.y=test.home.y}d.hp=4;d.dead=d.out=false;
if(test.role=='s')for(const q of S.darts)if(q.t>0&&D(q,d)<28){q.t=0;pop(d,'Dart hit');spark(d,'#4f8',30)}
for(const k of['gadgets','traps','auras'])if(S[k].length>10)S[k].splice(0,S[k].length-10)};
const draw5=draw;draw=(t,dt)=>{draw5(t,dt);if(!test||state!='play')return;const d=test.role=='s'?S.k:S.surv[0],p=project(d.x,d.y,3.1);if(p)text('Training Dummy',p.x,p.y,12,'#ffd257');stain.intensity=0;text('TESTING MODE'+(test.freeze?' · clock frozen':''),innerWidth/2,78,12,'#7df9ff')};
const lobby2=lobby;lobby=()=>{lobby2();const b=document.createElement('button');b.textContent='🧪 TESTING MODE';b.style.borderColor='#7df9ff';b.onclick=e=>{e.stopPropagation();audio();
screen('<h1>Testing Mode</h1><p>Pick a map. No bots, and nothing you try here is saved.</p><div class="row"></div>');const row=$('ui').querySelector('.row');
MAPS.forEach((m,i)=>{const c=document.createElement('button');c.innerHTML=card(i,62)+m[0];c.onclick=v=>{v.stopPropagation();startTest(i)};row.appendChild(c)});
const back=document.createElement('button');back.textContent='Back';back.onclick=v=>{v.stopPropagation();lobby()};$('ui').appendChild(back)};
const tabs=$('ui').querySelector('[data-a="tab:play"]');if(tabs)tabs.after(b)};
store();lobby();requestAnimationFrame(loop);
