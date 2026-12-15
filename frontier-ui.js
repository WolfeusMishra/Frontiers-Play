(()=>{
  'use strict'
  const {makeWorld,Campaign,CONTINENTS,COUNT,MAP_SIZE,MAPS_PER_CONTINENT,TOTAL_MAPS,WIDTH,HEIGHT,CYCLE,MAX,color,inside,clamp}=FrontierWorld
  const $=id=>document.getElementById(id)
  const world=makeWorld(),game=new Campaign(world)
  const map=$('map'),motion=$('motion'),mini=$('miniMap')
  const ctx=map.getContext('2d'),fx=motion.getContext('2d'),mc=mini.getContext('2d')
  const SAVE='frontiers-staged-v11'
  const emblems=FrontierEmblems
  const {troopActivity,previewOrder}=FrontierTactics
  let w=0,h=0,dpr=1,dirty=true,started=false,selected=0,orderFrom=0,hover=null
  let camera={x:500,y:350,z:1},gesture=null,pointers=new Map(),pinch=null
  let last=0,uiTime=0,saveTime=0,toastTimer=0,menuPause=false,menuContext=false,ended=false,saved=null
  let visibleLands=[],lastOwners='',miniScale=1,miniX=0,miniY=0,logOpen=false,baseKey=''
  let screenObstacles=[],lastNotice=null,noticeTimer=0,noticeLand=null,choosingDestination=false
  const tint=id=>color(id===game.player?0:id===0?game.player:id)
  const polygon=points=>{
    const p=new Path2D();p.moveTo(...points[0])
    for(let i=1;i<points.length;i++)p.lineTo(...points[i])
    p.closePath();return p
  }
  const coasts=world.maps.map(c=>polygon(c.coast))
  const cells=world.lands.map(l=>polygon(l.poly))
  const seaPattern=(()=>{
    const tile=document.createElement('canvas');tile.width=100;tile.height=54
    const c=tile.getContext('2d');c.strokeStyle='#a4c6ce1c';c.lineWidth=1.3
    for(const [x,y] of [[9,14],[56,39]]){
      c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(x+7,y-4,x+15,y);c.stroke()
    }
    return ctx.createPattern(tile,'repeat')
  })()
  const landColors=['#657951','#71805b','#596e4c','#79805b']
  function say(text){
    $('toast').textContent=text;$('toast').classList.add('visible')
    clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('visible'),2200)
  }
  function resize(){
    const r=map.getBoundingClientRect();w=r.width;h=r.height;dpr=Math.min(2,devicePixelRatio||1)
    for(const canvas of [map,motion]){
      canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
    }
    const mr=mini.getBoundingClientRect()
    mini.width=Math.round(mr.width*dpr);mini.height=Math.round(mr.height*dpr)
    dirty=true;drawMini()
  }
  function screen(p){return [(p[0]-camera.x)*camera.z+w/2,(p[1]-camera.y)*camera.z+h/2]}
  function point(x,y){return [(x-w/2)/camera.z+camera.x,(y-h/2)/camera.z+camera.y]}
  function bound(){
    camera.x=clamp(camera.x,0,WIDTH);camera.y=clamp(camera.y,0,HEIGHT)
    camera.z=clamp(camera.z,Math.min(w/WIDTH,h/HEIGHT)*.65,5)
    dirty=true
  }
  function focus(id){
    const l=world.lands[id],p=game.group().includes(id)?l.p:game.map.hub,center=game.map.center
    camera.z=w<700?1.25:1.85
    camera.x=p[0]+(w<700?0:105)/camera.z
    camera.y=p[1]+clamp((center[1]-p[1])*.75,-h*.22/camera.z,h*.22/camera.z)+(w<700?40:0)/camera.z
    bound()
  }
  function fitContinent(c){
    const b=world.continents[c].bounds
    camera.x=b[0]+b[2]/2;camera.y=b[1]+b[3]/2
    camera.z=Math.min(w/(b[2]+25),h/(b[3]+55))*.94;bound()
  }
  function fitWorld(){
    camera.x=WIDTH/2;camera.y=HEIGHT/2
    camera.z=Math.min(w/WIDTH,h/HEIGHT)*.95;bound()
  }
  function zoomAt(f,x=w/2,y=h/2){
    const before=point(x,y)
    camera.z=clamp(camera.z*f,Math.min(w/WIDTH,h/HEIGHT)*.65,5)
    const after=point(x,y)
    camera.x+=before[0]-after[0];camera.y+=before[1]-after[1];bound()
  }
  function hit(x,y){
    const p=point(x,y)
    if(!inside(p,game.map.coast))return null
    let best=null,dist=Infinity
    for(const i of game.group()){
      const q=world.lands[i].p,d=(p[0]-q[0])**2+(p[1]-q[1])**2
      if(d<dist){dist=d;best=i}
    }
    return best
  }
  function drawMap(){
    if(!w||!h)return
    ctx.setTransform(dpr,0,0,dpr,0,0)
    const sea=ctx.createLinearGradient(0,0,w,h)
    sea.addColorStop(0,'#214751');sea.addColorStop(.55,'#173641');sea.addColorStop(1,'#102730')
    ctx.fillStyle=sea;ctx.fillRect(0,0,w,h)
    ctx.fillStyle=seaPattern;ctx.fillRect(0,0,w,h)
    ctx.save();ctx.translate(w/2-camera.x*camera.z,h/2-camera.y*camera.z);ctx.scale(camera.z,camera.z)
    const left=point(0,0)[0],top=point(0,0)[1],right=point(w,h)[0],bottom=point(w,h)[1]
    if(game.base!==null){
      ctx.save();ctx.strokeStyle='#a0c0c06b';ctx.lineWidth=1.5;ctx.setLineDash([7,9])
      for(const j of game.map.landings){
        ctx.beginPath();ctx.moveTo(...game.map.hub);ctx.lineTo(...world.lands[j].p);ctx.stroke()
      }
      ctx.restore()
    }
    visibleLands=[]
    for(const continent of world.continents){
      const active=continent.id===game.map.continent
      const c=active?game.map:world.maps[continent.id*MAPS_PER_CONTINENT]
      const [ox,oy,cw,ch]=c.bounds
      if(ox>right+20||oy>bottom+20||ox+cw<left-20||oy+ch<top-20)continue
      ctx.strokeStyle='#467480';ctx.lineWidth=13;ctx.stroke(coasts[c.id])
      ctx.fillStyle=landColors[c.id%4];ctx.fill(coasts[c.id])
      ctx.save();ctx.clip(coasts[c.id])
      if(active)for(const i of game.group()){
        const l=world.lands[i],s=game.states[i]
        ctx.fillStyle=s.owner<0?'#777b60':tint(s.owner)
        ctx.globalAlpha=s.owner<0?.35:.38;ctx.fill(cells[i]);ctx.globalAlpha=1
        ctx.strokeStyle='#d8d0a1a6';ctx.lineWidth=1.2;ctx.stroke(cells[i])
        const [x,y]=l.p
        if(x>=left-25&&x<=right+25&&y>=top-25&&y<=bottom+25)visibleLands.push(i)
      }
      if(camera.z>.45){
        ctx.strokeStyle='#d0c58b38';ctx.lineWidth=1
        for(let n=0;n<17;n++){
          const y=oy+70+n*36
          ctx.beginPath();ctx.moveTo(ox+50,y)
          ctx.bezierCurveTo(ox+260,y-65,ox+470,y+70,ox+610,y)
          ctx.bezierCurveTo(ox+740,y-55,ox+850,y+35,ox+960,y-8);ctx.stroke()
        }
        for(let n=0;n<65;n++){
          const x=ox+90+(n*173+c.id*37)%810,y=oy+65+(n*97+c.id*23)%560
          if(n%5===0){
            ctx.fillStyle='#c7bc98';ctx.beginPath();ctx.moveTo(x-6,y+5);ctx.lineTo(x,y-8);ctx.lineTo(x+7,y+5);ctx.fill()
            ctx.fillStyle='#ece0bd';ctx.beginPath();ctx.moveTo(x-3,y-2);ctx.lineTo(x,y-8);ctx.lineTo(x+3,y-2);ctx.fill()
          }else{
            ctx.fillStyle='#36593d88'
            for(let j=0;j<3;j++){
              const tx=x+j*4,ty=y+(j%2)*4
              ctx.beginPath();ctx.moveTo(tx-2,ty+2);ctx.lineTo(tx,ty-4);ctx.lineTo(tx+3,ty+2);ctx.fill()
            }
          }
        }
      }
      ctx.restore();ctx.strokeStyle='#d5c591';ctx.lineWidth=2.5;ctx.stroke(coasts[c.id])
      if(camera.z<.53||!active){
        ctx.save();ctx.font='700 '+(13/camera.z)+'px system-ui';ctx.textAlign='center'
        const title=continent.name.toUpperCase()+(active?' · '+(c.round+1):'')
        ctx.lineWidth=4/camera.z;ctx.strokeStyle='#18342c';ctx.strokeText(title,...c.center)
        ctx.fillStyle='#f0e6c2';ctx.fillText(title,...c.center);ctx.restore()
      }
    }
    ctx.restore();dirty=false
  }
  function insignia(context,x,y,r,owner,territory,selectedMark=false){
    emblems.draw(context,x,y,r,owner<0?territory:owner,tint(owner),selectedMark)
  }
  function obstacles(){
    screenObstacles=[...document.querySelectorAll('.hud,.mapTools,.mapBadge,.command,.mini,.activity,.battleNotice')]
      .map(el=>el.getBoundingClientRect()).filter(r=>r.width&&r.height)
      .map(r=>({x:r.left-3,y:r.top-3,w:r.width+6,h:r.height+6}))
  }
  function overlaps(a,b){
    return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y
  }
  function drawTroopLabels(lands,activity){
    const occupied=[...screenObstacles]
    for(const item of lands)occupied.push({x:item.p[0]-item.r-2,y:item.p[1]-item.r-2,w:2*item.r+4,h:2*item.r+4})
    fx.font='650 11px system-ui';fx.textAlign='center';fx.textBaseline='middle'
    for(const {id,p,r,active} of lands){
      const a=activity.get(id),s=game.states[id]
      const count=s.troops+(a?.defending||0)
      const text=(active?world.lands[id].name+' · ':'')+count.toLocaleString('en-US')
      const detail=active?'↗ '+(a?.outgoing||0).toLocaleString('en-US')+'  ↘ '+(a?.incoming||0).toLocaleString('en-US'):''
      const width=Math.ceil(Math.max(fx.measureText(text).width,fx.measureText(detail).width))+12,height=active?32:18,gap=r+4
      const candidates=[
        {x:p[0]-width/2,y:p[1]+gap,w:width,h:height},
        {x:p[0]-width/2,y:p[1]-gap-height,w:width,h:height},
        {x:p[0]+gap,y:p[1]-height/2,w:width,h:height},
        {x:p[0]-gap-width,y:p[1]-height/2,w:width,h:height}
      ]
      const box=candidates.find(b=>b.x>=2&&b.y>=2&&b.x+b.w<=w-2&&b.y+b.h<=h-2&&!occupied.some(o=>overlaps(b,o)))
      if(!box)continue
      occupied.push(box)
      const threat=s.owner===game.player&&a?.hostile>0
      fx.fillStyle=threat?'#572925f2':'#142321ed'
      fx.strokeStyle=threat?'#ff9a83':active?'#d6ed91':'#64726b'
      fx.lineWidth=1;fx.beginPath()
      if(fx.roundRect)fx.roundRect(box.x,box.y,box.w,box.h,5)
      else fx.rect(box.x,box.y,box.w,box.h)
      fx.fill();fx.stroke()
      fx.fillStyle=active?'#e7f6b9':'#f2eedb'
      fx.fillText(text,box.x+box.w/2,box.y+(active?9:box.h/2))
      if(active){
        fx.fillStyle='#b3d0c8';fx.font='600 10px system-ui'
        fx.fillText(detail,box.x+box.w/2,box.y+23);fx.font='650 11px system-ui'
      }
    }
  }
  function drawMotion(){
    if(!w||!h)return
    fx.setTransform(dpr,0,0,dpr,0,0);fx.clearRect(0,0,w,h)
    const activity=troopActivity(game)
    if(camera.z>=.38){
      const lands=visibleLands.map(id=>({id,p:screen(world.lands[id].p),r:clamp(camera.z*9,5,20),active:id===selected||id===hover}))
        .sort((a,b)=>Number(b.active)-Number(a.active))
      for(const {id,p,r,active} of lands){
        const s=game.states[id],threat=s.owner===game.player&&activity.get(id)?.hostile>0
        if(threat){
          fx.save();fx.strokeStyle='#ff795f';fx.lineWidth=2
          fx.globalAlpha=.65+.3*Math.sin(game.time/130)
          fx.beginPath();fx.arc(p[0],p[1],r+5+2*Math.sin(game.time/130),0,Math.PI*2);fx.stroke();fx.restore()
        }
        insignia(fx,p[0],p[1],r,s.owner,id,active)
      }
      drawTroopLabels(lands,activity)
    }
    const route=gesture?.mode==='send'&&gesture.moved
      ?{from:gesture.id,to:hit(gesture.x,gesture.y),x:gesture.x,y:gesture.y}
      :{from:orderFrom,to:hover??selected}
    if(route.from!==null&&route.to!==null&&game.canSend(route.from,route.to)){
      const a=screen(route.from===game.base?game.map.hub:world.lands[route.from].p)
      const z=screen(world.lands[route.to].p)
      fx.save();fx.strokeStyle='#d6f18d';fx.lineWidth=3;fx.setLineDash([7,5])
      fx.beginPath();fx.moveTo(...a);fx.lineTo(...z);fx.stroke();fx.restore()
    }
    for(const b of game.battles){
      const a=screen(b.baseTrip?game.map.hub:world.lands[b.from].p),z=screen(world.lands[b.to].p)
      if((a[0]<-100&&z[0]<-100)||(a[0]>w+100&&z[0]>w+100)||(a[1]<-100&&z[1]<-100)||(a[1]>h+100&&z[1]>h+100))continue
      const p=b.stage==='travel'?clamp((game.time-b.start)/b.duration,0,1):1
      fx.save();fx.strokeStyle=tint(b.owner);fx.globalAlpha=.65;fx.lineWidth=2
      fx.setLineDash([5,5]);fx.beginPath();fx.moveTo(...a);fx.lineTo(...z);fx.stroke();fx.setLineDash([])
      const count=Math.min(65,Math.max(1,Math.ceil(b.attack/3)))
      const dx=z[0]-a[0],dy=z[1]-a[1],len=Math.hypot(dx,dy)||1,nx=-dy/len,ny=dx/len
      for(let k=0;k<count;k++){
        const f=clamp(p-(k%17)/85,0,1),lane=((k*7)%13-6)*1.15
        fx.fillStyle=tint(b.owner);fx.beginPath()
        fx.arc(a[0]+dx*f+nx*lane,a[1]+dy*f+ny*lane,2.2,0,Math.PI*2);fx.fill()
      }
      if(b.stage==='clash'&&b.defend){
        const defender=game.states[b.to].owner
        for(let k=0;k<Math.min(45,Math.ceil(b.defend/3));k++){
          const ang=k*2.4+game.time/180,rad=4+(k%7)*2
          fx.fillStyle=tint(defender);fx.beginPath()
          fx.arc(z[0]+Math.cos(ang)*rad,z[1]+Math.sin(ang)*rad,2.4,0,Math.PI*2);fx.fill()
        }
      }
      fx.globalAlpha=1
      if(b.stage==='travel'){
        const x=a[0]+dx*p,y=a[1]+dy*p
        insignia(fx,x,y,clamp(camera.z*7,5,15),b.owner,b.from)
      }
      fx.restore()
    }
    if(gesture?.mode==='send'&&gesture.moved){
      const a=screen(world.lands[gesture.id].p)
      fx.save();fx.strokeStyle='#d6f18d';fx.lineWidth=3;fx.setLineDash([7,5])
      fx.beginPath();fx.moveTo(...a);fx.lineTo(gesture.x,gesture.y);fx.stroke();fx.restore()
    }
  }
  function drawMini(){
    if(!mini.width||!mini.height)return
    const mw=mini.width/dpr,mh=mini.height/dpr
    miniScale=Math.min(mw/WIDTH,mh/HEIGHT);miniX=(mw-WIDTH*miniScale)/2;miniY=(mh-HEIGHT*miniScale)/2
    mc.setTransform(dpr,0,0,dpr,0,0);mc.fillStyle='#17343d';mc.fillRect(0,0,mw,mh)
    mc.save();mc.translate(miniX,miniY);mc.scale(miniScale,miniScale)
    for(const c of world.continents){
      const id=c.id===game.map.continent?game.mapId:c.id*MAPS_PER_CONTINENT
      mc.fillStyle='#78855b';mc.fill(coasts[id])
    }
    for(const i of game.group())if(game.states[i].owner===game.player){
      const p=world.lands[i].p;mc.fillStyle='#c2ed77';mc.fillRect(p[0]-8,p[1]-8,16,16)
    }
    const a=point(0,0),b=point(w,h)
    mc.strokeStyle='#e5edc2';mc.lineWidth=1/miniScale;mc.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);mc.restore()
  }
  function updateUI(){
    if(game.states[orderFrom]?.owner!==game.player){
      orderFrom=game.base??game.group().find(i=>game.states[i].owner===game.player)??game.player
    }
    const l=world.lands[selected],s=game.states[selected],own=s.owner===game.player
    $('mapBadge').textContent=CONTINENTS[game.map.continent]+' · Map '+(game.map.round+1)+'/10 · '+(game.stage+1)+'/'+TOTAL_MAPS
    $('baseControls').hidden=game.stage===0
    if(game.stage>0){
      const bases=game.states.map((s,i)=>s.owner===game.player&&!game.group().includes(i)?i:-1).filter(i=>i>=0)
      const key=game.stage+'|'+bases.join(',')
      if(key!==baseKey){
        baseKey=key;$('baseSelect').replaceChildren()
        for(const id of bases){
          const option=document.createElement('option');option.value=id;option.textContent=world.lands[id].name
          $('baseSelect').append(option)
        }
      }
      $('baseSelect').value=game.base
    }
    $('money').textContent='$'+Math.floor(game.money[game.player]).toLocaleString('en-US')
    $('held').textContent=game.holdings().toLocaleString('en-US')
    $('growth').textContent=game.paused?'—':Math.max(1,Math.ceil((game.nextGrowth-game.time)/1000))+'s'
    $('pause').textContent=game.paused?'▶':'Ⅱ'
    $('regionContinent').textContent=CONTINENTS[l.continent].toUpperCase()
    $('regionName').textContent=l.name
    const emblem=$('regionFlag').getContext('2d')
    emblem.clearRect(0,0,64,64);insignia(emblem,32,32,27,s.owner,selected)
    $('regionStatus').textContent=own?'Your territory':s.owner<0?'Neutral territory':'Controlled by '+world.lands[s.owner].name
    const activity=troopActivity(game).get(selected)
    $('garrison').textContent=(s.troops+(activity?.defending||0)).toLocaleString('en-US')
    $('production').textContent=s.owner<0?'Neutral':'+'+(50+10*(s.army-1))+' / 5s'
    const stats=$('activityStats')
    stats.hidden=!activity||!(activity.incoming||activity.outgoing)
    if(!stats.hidden){
      stats.textContent='↗ '+activity.outgoing.toLocaleString('en-US')+' outgoing · ↘ '+activity.incoming.toLocaleString('en-US')+' incoming'
    }
    $('upgradeDetails').hidden=!own
    for(const type of ['army','economy']){
      const cost=game.cost(selected,type)
      $(type+'Level').textContent='Level '+s[type]+'/12'+(type==='economy'?' · $'+(20+15*(s.economy-1))+' / 5s':'')
      $(type+'Upgrade').textContent=Number.isFinite(cost)?'$'+cost:'Max'
      $(type+'Upgrade').disabled=!own||game.money[game.player]<cost||game.paused
    }
    const can=selected!==orderFrom&&game.canSend(orderFrom,selected)
    $('orderControls').hidden=game.states[orderFrom]?.owner!==game.player
    for(const button of document.querySelectorAll('[data-share]')){
      const chosen=button.dataset.share===$('share').value
      button.setAttribute('aria-pressed',String(chosen))
    }
    const dragging=gesture?.mode==='send'&&gesture.moved
    const preview=dragging
      ?previewOrder(game,gesture.id,hit(gesture.x,gesture.y),+$('share').value/100)
      :can?previewOrder(game,orderFrom,selected,+$('share').value/100):null
    $('orderPreview').hidden=!preview
    if(preview){
      $('orderPreview').textContent=preview.friendly
        ?'Transfer '+preview.sent.toLocaleString('en-US')+' · '+preview.home.toLocaleString('en-US')+' stay home'
        :'Send '+preview.sent.toLocaleString('en-US')+' · '+preview.home.toLocaleString('en-US')+' stay home · '+
          (preview.captures?preview.survivors.toLocaleString('en-US')+' estimated survivors':'Target holds')
    }
    $('useSource').hidden=!own
    $('useSource').textContent=selected===orderFrom
      ?choosingDestination?'Cancel destination':'Choose destination':'Use as source'
    $('useSource').disabled=game.paused
    $('send').hidden=!can;$('send').disabled=game.paused
    $('send').textContent='Send from '+world.lands[orderFrom].name
    $('hint').textContent=can?'Send troops from your selected base.':
      selected===game.base?'Choose a marked landing site, then send troops.':
      choosingDestination?'Tap a neighboring destination.':
      own?'Drag to a neighbor or choose a destination.':'Select a neighboring friendly insignia to send troops.'
    if(logOpen){
      const list=$('logList');list.replaceChildren()
      for(const e of game.events.slice(0,20)){
        const row=document.createElement('div'),tag=document.createElement('b')
        row.className='logEntry';tag.textContent=e.channel==='chief'?'Army Chief · ':'Captain · '
        row.append(tag,document.createTextNode(e.text));list.append(row)
      }
    }
    obstacles()
  }
  function select(id){
    if(id===null)return
    selected=id;dirty=true
    if(game.states[id].owner===game.player&&!(choosingDestination&&game.canSend(orderFrom,id)))orderFrom=id
    choosingDestination=false
    updateUI()
  }
  function dispatch(from,to){
    if(to===null||game.paused)return
    if(game.send(from,to,+$('share').value/100)){
      selected=from;orderFrom=from;choosingDestination=false
      say((game.states[to].owner===game.player?'Transfer sent to ':'Advance sent to ')+world.lands[to].name)
    }else say('Choose a neighboring rival or neutral territory.')
    updateUI()
  }
  map.addEventListener('pointerdown',e=>{
    map.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])
    if(pointers.size===2){
      const [a,b]=[...pointers.values()]
      pinch={distance:Math.hypot(a[0]-b[0],a[1]-b[1]),x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}
      gesture=null;return
    }
    const id=hit(e.clientX,e.clientY),own=started&&!game.paused&&id!==null&&game.states[id].owner===game.player&&camera.z>=.53
    gesture={mode:own?'send':'pan',id,x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,moved:false}
  })
  map.addEventListener('pointermove',e=>{
    if(pointers.has(e.pointerId))pointers.set(e.pointerId,[e.clientX,e.clientY])
    if(pinch&&pointers.size===2){
      const [a,b]=[...pointers.values()],distance=Math.hypot(a[0]-b[0],a[1]-b[1])
      const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2
      if(pinch.distance>0)zoomAt(distance/pinch.distance,x,y)
      camera.x-=(x-pinch.x)/camera.z;camera.y-=(y-pinch.y)/camera.z;bound()
      pinch={distance,x,y};return
    }
    if(!gesture){hover=hit(e.clientX,e.clientY);return}
    const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
    if(Math.hypot(e.clientX-gesture.startX,e.clientY-gesture.startY)>6)gesture.moved=true
    if(gesture.mode==='pan'&&gesture.moved){
      camera.x-=dx/camera.z;camera.y-=dy/camera.z;bound()
    }
    gesture.x=e.clientX;gesture.y=e.clientY
  })
  function endPointer(e,cancel=false){
    pointers.delete(e.pointerId)
    if(pinch){if(pointers.size<2)pinch=null;gesture=null;return}
    if(!gesture)return
    const g=gesture;gesture=null
    if(cancel)return
    const id=hit(e.clientX,e.clientY)
    if(g.mode==='send'&&g.moved){dispatch(g.id,id);return}
    if(!g.moved&&id!==null){
      if(camera.z<.53){
        if(camera.z<.2)fitContinent(world.lands[id].continent)
        else{select(id);focus(id)}
        return
      }
      select(id)
    }
  }
  map.addEventListener('pointerup',e=>endPointer(e))
  map.addEventListener('pointercancel',e=>endPointer(e,true))
  map.addEventListener('pointerleave',()=>{hover=null})
  map.addEventListener('wheel',e=>{e.preventDefault();zoomAt(Math.exp(-e.deltaY*.0015),e.clientX,e.clientY)},{passive:false})
  $('zoomIn').onclick=()=>zoomAt(1.45)
  $('zoomOut').onclick=()=>zoomAt(1/1.45)
  $('continentView').onclick=()=>fitContinent(game.map.continent)
  $('worldView').onclick=fitWorld
  $('homeView').onclick=()=>focus(orderFrom)
  $('baseSelect').onchange=()=>{
    const id=+$('baseSelect').value
    if(game.selectBase(id)){selected=id;orderFrom=id;dirty=true;updateUI()}
  }
  mini.addEventListener('pointerdown',e=>{
    const r=mini.getBoundingClientRect()
    camera.x=(e.clientX-r.left-miniX)/miniScale;camera.y=(e.clientY-r.top-miniY)/miniScale
    bound()
  })
  for(const type of ['army','economy'])$(type+'Upgrade').onclick=()=>{
    if(game.upgrade(selected,type)){dirty=true;say('Upgrade complete.');updateUI();save()}
  }
  function updateShare(){
    $('shareValue').textContent=$('share').value+'%'
    updateUI()
  }
  $('share').oninput=updateShare
  for(const button of document.querySelectorAll('[data-share]'))button.onclick=()=>{
    $('share').value=button.dataset.share;updateShare()
  }
  $('useSource').onclick=()=>{
    if(game.states[selected]?.owner===game.player){
      if(selected===orderFrom)choosingDestination=!choosingDestination
      else{orderFrom=selected;choosingDestination=false}
      updateUI()
    }
  }
  $('send').onclick=()=>dispatch(orderFrom,selected)
  function dismissNotice(){
    clearTimeout(noticeTimer);$('battleNotice').hidden=true;noticeLand=null;obstacles()
  }
  function checkNotice(){
    const event=game.events.find(e=>e.notice)
    if(!event||event===lastNotice)return
    lastNotice=event
    if(!game.group().includes(event.territory))return
    noticeLand=event.territory
    $('noticeFocus').textContent=event.text+' · View'
    $('battleNotice').hidden=false
    clearTimeout(noticeTimer);noticeTimer=setTimeout(dismissNotice,9000)
  }
  $('noticeDismiss').onclick=dismissNotice
  $('noticeFocus').onclick=()=>{
    if(noticeLand!==null&&game.group().includes(noticeLand)){
      const id=noticeLand
      if(game.states[id].owner===game.player)orderFrom=id
      selected=id;focus(id);updateUI()
    }
    dismissNotice()
  }
  $('logToggle').onclick=()=>{
    logOpen=!logOpen;$('logList').hidden=!logOpen;$('logToggle').setAttribute('aria-expanded',String(logOpen));updateUI()
  }
  function save(){
    if(!started)return
    saved=game.save()
    try{localStorage.setItem(SAVE,JSON.stringify(saved))}catch{}
  }
  function pause(){
    if(!started)return
    game.paused=!game.paused;updateUI();save()
  }
  $('pause').onclick=pause
  function updateMenu(){
    $('menuPrimary').textContent=menuContext?'Return to game':saved?'Resume saved campaign':'Start campaign'
    $('menuNew').hidden=!started&&!saved
  }
  function openMenu(inGame=false){
    menuContext=inGame
    if(inGame){menuPause=game.paused;game.paused=true;updateUI();save()}
    updateMenu();$('mainMenu').showModal()
  }
  $('menu').onclick=()=>{if(started)openMenu(true)}
  $('menuPrimary').onclick=()=>{
    if(menuContext){
      $('mainMenu').close()
      if(game.phase!=='playing')showEnd()
      else{game.paused=menuPause;updateUI()}
    }else if(saved)enter(0,true)
    else openChooser()
  }
  $('mainMenu').addEventListener('cancel',e=>{
    e.preventDefault();if(menuContext)$('menuPrimary').click()
  })
  for(let i=0;i<CONTINENTS.length;i++){
    const o=document.createElement('option');o.value=i;o.textContent=CONTINENTS[i];$('startContinent').append(o)
  }
  function fillCountries(c){
    const list=$('startCountry');list.replaceChildren()
    for(let i=c*COUNT;i<c*COUNT+MAP_SIZE;i++){
      const o=document.createElement('option');o.value=i;o.textContent=world.lands[i].name;list.append(o)
    }
  }
  $('startContinent').onchange=()=>fillCountries(+$('startContinent').value)
  function openChooser(){
    $('mainMenu').close()
    const id=started?game.player:0
    $('startContinent').value=world.lands[id].continent;fillCountries(+$('startContinent').value)
    $('startCountry').value=id
    $('startDialog').showModal()
  }
  $('menuNew').onclick=openChooser
  function backToMenu(){$('startDialog').close();updateMenu();$('mainMenu').showModal()}
  $('backToMenu').onclick=backToMenu
  function enter(id,load=false){
    if(load){if(!saved||!game.load(saved))return;id=game.player}
    else game.reset(id)
    started=true;menuContext=false;ended=false;choosingDestination=false
    lastNotice=game.events.find(e=>e.notice)||null;dismissNotice()
    game.paused=game.phase!=='playing'
    selected=game.base??game.group().find(i=>game.states[i].owner===game.player)??id
    orderFrom=selected;baseKey=''
    if($('startDialog').open)$('startDialog').close()
    if($('mainMenu').open)$('mainMenu').close()
    if(game.stage)fitContinent(game.map.continent)
    else focus(selected)
    dirty=true;updateUI();save()
    if(game.phase!=='playing')showEnd()
  }
  $('start').onclick=()=>enter(+$('startCountry').value)
  try{saved=JSON.parse(localStorage.getItem(SAVE))}catch{}
  $('startDialog').addEventListener('cancel',e=>{e.preventDefault();backToMenu()})
  $('endDialog').addEventListener('cancel',e=>e.preventDefault())
  function showEnd(){
    ended=true;game.paused=true
    const complete=game.phase==='complete',won=game.phase==='won'
    $('endTitle').textContent=complete?'Map secured':won?'World secured':'Expedition defeated'
    $('endText').textContent=complete?
      'All 20 countries are under your command. Your conquered territories keep producing as you move to the next map.':
      won?'All 120 maps are under your command.':'Your foothold has fallen. Retry this map from its starting checkpoint.'
    $('endAction').textContent=complete?'Enter next map':won?'Main menu':'Retry map'
    if(!$('endDialog').open)$('endDialog').showModal()
  }
  $('endAction').onclick=()=>{
    if(game.phase==='won'){$('endNew').click();return}
    const changed=game.phase==='complete'?game.advance():game.retry()
    if(!changed)return
    $('endDialog').close();ended=false;baseKey=''
    selected=game.base??game.group().find(i=>game.states[i].owner===game.player)??game.player
    orderFrom=selected;fitContinent(game.map.continent);dirty=true;updateUI();save()
  }
  $('endNew').onclick=()=>{
    $('endDialog').close();openMenu(true)
  }
  document.addEventListener('keydown',e=>{
    if(e.target.matches('input,select,button')||document.querySelector('dialog[open]'))return
    if(e.code==='Space'){e.preventDefault();pause()}
    if(e.key==='+')zoomAt(1.45)
    if(e.key==='-')zoomAt(1/1.45)
  })
  window.addEventListener('resize',resize)
  window.addEventListener('pagehide',save)
  document.addEventListener('visibilitychange',()=>{last=0;if(document.hidden)save()})
  function frame(now){
    const dt=last?Math.min(100,now-last):0;last=now
    if(started)game.step(dt)
    if(now-uiTime>200){
      if(started)checkNotice()
      if(started&&!ended&&game.phase!=='playing'&&!document.querySelector('dialog[open]')){
        showEnd();save()
      }
      const owners=game.states.map(s=>s.owner).join(',')
      if(owners!==lastOwners){lastOwners=owners;dirty=true;drawMini()}
      updateUI();uiTime=now
    }
    if(now-saveTime>5000&&started){save();saveTime=now}
    if(dirty){drawMap();drawMini()}
    drawMotion();requestAnimationFrame(frame)
  }
  function drawHero(){
    const c=$('heroEmblems').getContext('2d')
    c.clearRect(0,0,480,190)
    c.strokeStyle='#6b866a';c.lineWidth=1
    for(const r of [57,70,83]){
      c.beginPath();c.arc(240,92,r,0,Math.PI*2);c.stroke()
    }
    c.setLineDash([5,7]);c.beginPath();c.moveTo(70,116);c.lineTo(240,92);c.lineTo(409,111);c.stroke();c.setLineDash([])
    emblems.draw(c,78,115,32,1,color(1))
    emblems.draw(c,240,92,57,0,color(0),true)
    emblems.draw(c,402,111,34,2,color(2))
  }
  window.FrontiersHost={
    pause(){
      if(started){game.paused=true;updateUI();save()}
    },
    back(){
      if($('startDialog').open){backToMenu();return true}
      if($('endDialog').open){$('endNew').click();return true}
      if($('mainMenu').open){
        if(menuContext){$('menuPrimary').click();return true}
        return false
      }
      if(started){openMenu(true);return true}
      return false
    }
  }
  if(window.innerWidth<700)$('upgradeDetails').open=false
  fillCountries(0);resize();focus(0);updateUI();drawHero();openMenu()
  requestAnimationFrame(frame)
  if('serviceWorker'in navigator&&location.protocol.startsWith('http')&&location.hostname!=='appassets.androidplatform.net')
    navigator.serviceWorker.register('./sw.js').catch(()=>{})
})()
