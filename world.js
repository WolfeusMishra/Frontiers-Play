(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory()
  else root.FrontierWorld=factory()
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict'
  const CONTINENTS=['Asteria','Vespera','Solmere','Kharos','Nerith','Ostara','Caldrin','Myrr','Taland','Evrune','Serevan','Orinth']
  const PREFIX=['Aure','Bel','Cor','Drae','Eld','Fenn','Gar','Hel','Ily','Jor','Kel','Lun','Mor','Nym','Or','Pax','Quin','Rav','Sol','Tor']
  const SUFFIX=['a','en','is','or','un','el','ar','eth','ia','os','um','ir','on','ara','yn']
  const FIRST=['Auren','Cindral','Bastion','Dovren','Eldara','Farrow','Gilden','Hadrin','Ilyra','Jorvik']
  const COUNT=200,MAP_SIZE=20,MAPS_PER_CONTINENT=10,TOTAL_MAPS=120
  const WIDTH=4420,HEIGHT=2380,CYCLE=5000,MAX=8000
  function rng(seed){
    let s=seed>>>0
    return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}
  }
  function clamp(n,a,b){return Math.max(a,Math.min(b,n))}
  function inside(p,poly){
    let hit=false
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j]
      if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])hit=!hit
    }
    return hit
  }
  function clip(poly,nx,ny,limit){
    const out=[]
    for(let i=0;i<poly.length;i++){
      const a=poly[i],b=poly[(i+1)%poly.length]
      const da=a[0]*nx+a[1]*ny-limit,db=b[0]*nx+b[1]*ny-limit
      if(da<=1e-7)out.push(a)
      if((da<0&&db>0)||(da>0&&db<0)){
        const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])
      }
    }
    return out
  }
  function nationName(c,n){
    if(c===0&&n<FIRST.length)return FIRST[n]
    return PREFIX[(n*7+c*3)%20]+SUFFIX[(n*13+c*5)%15]+'-'+String(n+1).padStart(3,'0')
  }
  function color(id){
    if(id<0)return '#828575'
    if(id===0)return '#a8c94e'
    return 'hsl('+((id*137.508+29)%360).toFixed(1)+' 63% 53%)'
  }
  function makeWorld(){
    const continents=[],maps=[],lands=[]
    for(let c=0;c<12;c++){
      const ox=(c%4)*1140,oy=Math.floor(c/4)*840,bounds=[ox,oy,1000,700],center=[ox+500,oy+350]
      for(let round=0;round<MAPS_PER_CONTINENT;round++){
        const id=c*MAPS_PER_CONTINENT+round,random=rng(7301+c*3191+round*8179)
        const phase=random()*Math.PI*2,phase2=random()*Math.PI*2,coast=[]
        for(let k=0;k<128;k++){
          const a=k/128*Math.PI*2
          const r=.89+.095*Math.sin(3*a+phase)+.065*Math.sin(5*a+phase2)+.035*Math.sin(11*a+phase)
          coast.push([ox+500+420*r*Math.cos(a),oy+350+285*r*Math.sin(a)])
        }
        const sites=[]
        for(let tries=0;sites.length<MAP_SIZE&&tries<10000;tries++){
          const p=[ox+65+random()*870,oy+45+random()*610]
          if(!inside(p,coast)||sites.some(q=>(p[0]-q[0])**2+(p[1]-q[1])**2<92**2))continue
          sites.push(p)
        }
        if(sites.length!==MAP_SIZE)throw Error('Unable to generate map '+id)
        sites.sort((a,b)=>a[1]-b[1]||a[0]-b[0])
        const cells=sites.map((p,i)=>{
          let poly=[[ox,oy],[ox+1000,oy],[ox+1000,oy+700],[ox,oy+700]]
          sites.forEach((q,j)=>{
            if(i===j)return
            poly=clip(poly,q[0]-p[0],q[1]-p[1],(q[0]**2+q[1]**2-p[0]**2-p[1]**2)/2)
          })
          return poly
        })
        const first=id*MAP_SIZE
        sites.forEach((p,n)=>lands.push({id:first+n,continent:c,map:id,
          name:nationName(c,round*MAP_SIZE+n),p,poly:cells[n],neighbors:[]}))
        for(let i=0;i<MAP_SIZE;i++){
          const p=sites[i],poly=cells[i]
          for(let k=0;k<poly.length;k++){
            const a=poly[k],b=poly[(k+1)%poly.length],m=[(a[0]+b[0])/2,(a[1]+b[1])/2]
            if(Math.hypot(a[0]-b[0],a[1]-b[1])<3||
              ![.05,.2,.35,.5,.65,.8,.95].some(t=>inside([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],coast)))continue
            const d=(m[0]-p[0])**2+(m[1]-p[1])**2
            const j=sites.findIndex((q,j)=>j!==i&&Math.abs((m[0]-q[0])**2+(m[1]-q[1])**2-d)<.001)
            if(j>=0&&!lands[first+i].neighbors.includes(first+j))lands[first+i].neighbors.push(first+j)
          }
        }
        const hub=[ox+500,oy+680]
        const landings=sites.map((p,n)=>[first+n,Math.hypot(p[0]-hub[0],p[1]-hub[1])])
          .sort((a,b)=>a[1]-b[1]).slice(0,3).map(x=>x[0])
        maps.push({id,continent:c,round,coast,center,bounds,hub,landings})
      }
      continents.push({id:c,name:CONTINENTS[c],center,bounds,coast:maps[c*MAPS_PER_CONTINENT].coast})
    }
    return {continents,maps,lands,width:WIDTH,height:HEIGHT}
  }
  class Campaign{
    constructor(world){this.world=world;this.reset(0)}
    get map(){return this.world.maps[this.mapId]}
    mapFor(stage){return ((this.firstContinent+Math.floor(stage/MAPS_PER_CONTINENT))%12)*MAPS_PER_CONTINENT+stage%MAPS_PER_CONTINENT}
    group(){return Array.from({length:MAP_SIZE},(_,i)=>this.mapId*MAP_SIZE+i)}
    reset(start){
      if(!Number.isInteger(start)||start<0||start>=2400||start%COUNT>=MAP_SIZE)start=0
      this.player=start;this.firstContinent=Math.floor(start/COUNT);this.stage=0;this.mapId=this.mapFor(0)
      this.base=null;this.landed=true;this.phase='playing';this.stageStart=0
      this.time=0;this.nextGrowth=CYCLE;this.nextAI=1200;this.paused=true
      this.random=rng(52718+start);this.battles=[];this.events=[];this.serial=0
      this.money=Array(2400).fill(100)
      const random=rng(3008)
      this.states=this.world.lands.map(l=>{
        const neutral=l.id!==start&&random()<.23
        return {owner:neutral?-1:l.id,troops:neutral?15+Math.floor(random()*26):50,army:1,economy:1,ready:0}
      })
      this.prepareOpenings(this.world.lands[start].neighbors.slice(0,2),15000)
      this.log('chief','Supreme Commander, '+this.world.lands[start].name+' is ready.')
      this.log('captain','Falcon to Eagle One, awaiting your orders.')
      this.checkpoint=this.snapshot()
    }
    prepareOpenings(ids,delay){
      for(const id of ids)this.states[id]={owner:-1,troops:22+Math.floor(this.random()*8),
        army:1,economy:1,ready:0,reserveUntil:this.time+delay}
    }
    log(channel,text,territory=null,notice=false){
      this.events.unshift({channel,text,time:this.time,territory,notice});this.events.length=Math.min(80,this.events.length)
    }
    holdings(owner=this.player){return this.states.filter(s=>s.owner===owner).length}
    incoming(id){return this.battles.some(b=>b.to===id)}
    selectBase(id){
      if(!this.stage||this.group().includes(id)||this.states[id]?.owner!==this.player)return false
      this.base=id;return true
    }
    canSend(from,to,owner=this.player){
      if(owner<0||from===to||this.states[from]?.owner!==owner||!this.states[from].troops||
        !this.group().includes(to)||this.incoming(to))return false
      if(from===this.base&&owner===this.player)return this.map.landings.includes(to)
      return this.group().includes(from)&&this.world.lands[from].neighbors.includes(to)
    }
    send(from,to,share=.75,owner=this.player){
      if(this.phase!=='playing'||!this.canSend(from,to,owner)||!Number.isFinite(share))return false
      const s=this.states[from],n=Math.max(1,Math.min(s.troops,Math.floor(s.troops*clamp(share,.01,1))))
      s.troops-=n;s.ready=this.time+5000
      const transfer=this.states[to].owner===owner,baseTrip=from===this.base
      if(owner!==this.player&&this.states[to].owner===this.player)this.states[to].threat=this.time+10000
      const a=baseTrip?this.map.hub:this.world.lands[from].p,b=this.world.lands[to].p
      const duration=clamp(Math.hypot(a[0]-b[0],a[1]-b[1])*5,700,2600)
      this.battles.push({id:++this.serial,from,to,owner,transfer,baseTrip,sent:n,attack:n,defend:0,
        lost:0,stage:'travel',start:this.time,duration})
      if(owner===this.player||this.states[to].owner===this.player){
        this.log('chief',(transfer?'Transfer ordered. ':owner===this.player?'Advance ordered. ':'Incoming advance. ')+this.world.lands[from].name+' → '+this.world.lands[to].name+' · '+n)
        this.log('captain','Falcon to Eagle One, '+n+' troops moving toward '+this.world.lands[to].name+'.')
        if(owner!==this.player&&this.states[to].owner===this.player)
          this.log('captain','Incoming attack on '+this.world.lands[to].name+' · '+n+' troops',to,true)
      }
      return true
    }
    resolve(b){
      const target=this.states[b.to]
      if(b.attack>0&&target.troops>0){
        const n=Math.min(b.attack,target.troops);target.troops-=n;b.defend=n
        b.stage='clash';b.start=this.time;b.initial=n;return false
      }
      if(b.defend===0&&b.attack>0&&target.troops===0){
        const old=target.owner;target.owner=b.owner;target.troops=b.attack
        target.army=1;target.economy=1;target.ready=this.time+5000
        const loot=old<0?40:Math.min(100,Math.floor(this.money[old]*.2))
        if(old>=0)this.money[old]-=loot
        this.money[b.owner]+=loot
        if(b.owner===this.player)this.landed=true
        if(b.owner===this.player||old===this.player)
          this.log('chief',(b.owner===this.player?'Territory secured. ':'Territory lost. ')+this.world.lands[b.to].name+' · $'+loot+' loot',b.to,true)
      }else{
        target.troops=Math.min(MAX,target.troops+b.defend)
        if(this.states[b.from].owner===b.owner)
          this.states[b.from].troops=Math.min(MAX,this.states[b.from].troops+b.attack)
      }
      return true
    }
    updateBattles(){
      for(let i=this.battles.length-1;i>=0;i--){
        const b=this.battles[i],age=this.time-b.start
        if(b.stage==='travel'&&age>=b.duration){
          if(b.transfer){
            const target=this.states[b.to],origin=this.states[b.from]
            const n=target.owner===b.owner?Math.min(b.attack,MAX-target.troops):0
            target.troops+=n
            if(origin.owner===b.owner)origin.troops=Math.min(MAX,origin.troops+b.attack-n)
            this.battles.splice(i,1);continue
          }
          const target=this.states[b.to],n=Math.min(b.attack,target.troops)
          target.troops-=n;b.defend=n;b.initial=n;b.stage='clash';b.start=this.time
          if(!n&&this.resolve(b)){this.battles.splice(i,1);continue}
        }else if(b.stage==='clash'){
          const fraction=clamp(age/900,0,1),lost=Math.floor(b.initial*fraction)
          const diff=lost-(b.initial-b.defend)
          if(diff>0){b.attack-=diff;b.defend-=diff;b.lost+=diff}
          if(fraction===1&&this.resolve(b))this.battles.splice(i,1)
        }
      }
    }
    grow(){
      const active=new Set(this.group())
      this.states.forEach((s,i)=>{
        if(s.owner<0||(!active.has(i)&&s.owner!==this.player))return
        s.troops=Math.min(MAX,s.troops+50+10*(s.army-1))
        this.money[s.owner]+=20+15*(s.economy-1)
      })
    }
    upgrade(id,type,owner=this.player){
      const s=this.states[id],cost=this.cost(id,type)
      if(owner<0||!s||s.owner!==owner||!Number.isFinite(cost)||this.money[owner]<cost)return false
      this.money[owner]-=cost;s[type]++
      if(owner===this.player)this.log('captain',this.world.lands[id].name+' '+(type==='army'?'army production':'economy')+' upgraded.')
      return true
    }
    cost(id,type){
      const s=this.states[id]
      if(!s||!['army','economy'].includes(type)||s[type]>=12)return Infinity
      return Math.round((type==='army'?80:60)*Math.pow(1.65,s[type]-1))
    }
    ai(){
      const group=this.group()
      if(this.time-this.stageStart>=20000&&Math.floor(this.time/1400)%4===0){
        let threat=null,best=-Infinity
        for(const to of group){
          const target=this.states[to]
          if(target.owner!==this.player||target.threat>this.time)continue
          for(const from of this.world.lands[to].neighbors){
            const s=this.states[from]
            if(s.owner<0||s.owner===this.player||s.ready>this.time||
              s.troops<Math.max(20,target.troops*.85)||!this.canSend(from,to,s.owner))continue
            const score=s.troops/Math.max(1,target.troops)+this.random()
            if(score>best){best=score;threat={from,to,owner:s.owner}}
          }
        }
        if(threat)this.send(threat.from,threat.to,.8+this.random()*.2,threat.owner)
      }
      for(let attempt=0;attempt<4;attempt++){
        const id=group[Math.floor(this.random()*MAP_SIZE)],s=this.states[id]
        if(s.owner<0||s.owner===this.player||s.troops<20||s.ready>this.time)continue
        if(this.random()<.22)this.upgrade(id,this.random()<.55?'economy':'army',s.owner)
        const options=this.world.lands[id].neighbors.filter(j=>this.states[j].owner!==s.owner&&
          this.states[j].owner!==this.player&&!(this.states[j].reserveUntil>this.time)&&this.canSend(id,j,s.owner))
        let best=-Infinity,to=-1
        for(const j of options){
          const t=this.states[j],score=Math.min(4,s.troops/Math.max(1,t.troops))+this.random()*1.8+(t.owner<0?.5:0)
          if(score>best){best=score;to=j}
        }
        if(to>=0&&(s.troops>=this.states[to].troops*.65||this.random()<.12)){
          this.send(id,to,.65+this.random()*.35,s.owner);break
        }
      }
    }
    checkPhase(){
      const group=this.group(),held=group.filter(i=>this.states[i].owner===this.player).length
      if(held===MAP_SIZE&&!this.battles.length){
        this.phase=this.stage===TOTAL_MAPS-1?'won':'complete';this.paused=true
      }else if(this.landed&&!held&&!this.battles.some(b=>b.owner===this.player)){
        this.phase='lost';this.paused=true
      }
    }
    step(dt){
      if(this.paused||this.phase!=='playing')return
      this.time+=Math.max(0,dt)
      while(this.time>=this.nextGrowth){this.grow();this.nextGrowth+=CYCLE}
      this.updateBattles();this.checkPhase()
      if(this.paused)return
      if(this.time>=this.nextAI){this.ai();this.nextAI=this.time+1400}
    }
    snapshot(){
      return {states:this.states.map(s=>({...s})),money:this.money.slice(),time:this.time,
        nextGrowth:this.nextGrowth,nextAI:this.nextAI,serial:this.serial,base:this.base,landed:this.landed,stageStart:this.stageStart}
    }
    advance(){
      if(this.phase!=='complete')return false
      const previous=this.group().sort((a,b)=>this.states[b].troops-this.states[a].troops)
      this.base=previous[0];this.stage++;this.mapId=this.mapFor(this.stage)
      this.landed=false;this.phase='playing';this.paused=false
      this.nextAI=this.time+1200;this.stageStart=this.time
      this.prepareOpenings(this.map.landings.slice(0,2),15000)
      this.log('chief','Map secured. Expedition to map '+(this.stage+1)+' is ready.')
      this.checkpoint=this.snapshot();return true
    }
    retry(){
      if(this.phase!=='lost'||!this.checkpoint)return false
      const s=this.checkpoint
      this.states=s.states.map(x=>({...x}));this.money=s.money.slice()
      for(const k of ['time','nextGrowth','nextAI','serial','base','landed','stageStart'])this[k]=s[k]
      this.battles=[];this.phase='playing';this.paused=false
      this.random=rng(52718+this.player+this.stage*1009)
      this.log('chief','Map restarted. Previous conquests and treasury restored.')
      return true
    }
    save(){
      return {version:2,player:this.player,firstContinent:this.firstContinent,stage:this.stage,mapId:this.mapId,
        base:this.base,landed:this.landed,phase:this.phase,stageStart:this.stageStart,time:this.time,nextGrowth:this.nextGrowth,nextAI:this.nextAI,
        states:this.states,money:this.money,battles:this.battles,events:this.events,serial:this.serial,checkpoint:this.checkpoint}
    }
    load(s){
      if(!s||s.version!==2||s.states?.length!==2400||s.money?.length!==2400||
        !Number.isInteger(s.player)||s.player<0||s.player>=2400||!Number.isInteger(s.stage)||s.stage<0||s.stage>=TOTAL_MAPS||
        !Number.isInteger(s.firstContinent)||s.firstContinent<0||s.firstContinent>=12||!s.checkpoint)return false
      for(const k of ['player','firstContinent','stage','base','landed','phase','stageStart','time','nextGrowth','nextAI','states','money','battles','events','serial','checkpoint'])this[k]=s[k]
      this.mapId=this.mapFor(this.stage);this.paused=true;this.random=rng(52718+this.player+Math.floor(this.time));return true
    }
  }
  return {makeWorld,Campaign,CONTINENTS,COUNT,MAP_SIZE,MAPS_PER_CONTINENT,TOTAL_MAPS,WIDTH,HEIGHT,CYCLE,MAX,color,inside,clamp}
})
