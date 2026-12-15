const {makeWorld,Campaign}=require('./world.js')
const world=makeWorld()
for(const start of [0,1,19]){
  const game=new Campaign(world);game.reset(start);game.paused=false
  let orders=0,upgrades=0,completed=0,stageTime=0
  for(let tick=0;tick<5400&&completed<3;tick++){
    if(game.phase==='complete'){
      completed++;stageTime=game.time
      if(completed===3)break
      game.advance()
    }
    if(game.phase==='lost'||game.phase==='won')break
    if(tick%10===0){
      const sources=game.group().filter(i=>game.states[i].owner===game.player)
      if(game.base!==null)sources.push(game.base)
      let best=null,score=-Infinity
      for(const from of sources){
        const s=game.states[from]
        if(game.group().includes(from)&&s.army<4&&game.upgrade(from,'army'))upgrades++
        const targets=from===game.base?game.map.landings:world.lands[from].neighbors
        for(const to of targets){
          const t=game.states[to]
          if(t.owner===game.player||!game.canSend(from,to)||s.troops<t.troops*1.15+2)continue
          const value=s.troops-t.troops+(t.owner<0?30:0)
          if(value>score){score=value;best={from,to}}
        }
      }
      if(best&&game.send(best.from,best.to,1))orders++
    }
    game.step(100)
  }
  console.log(world.lands[start].name,JSON.stringify({completed,stage:game.stage+1,
    seconds:Math.round(game.time/1000),lastCompletion:Math.round(stageTime/1000),
    phase:game.phase,held:game.holdings(),orders,upgrades,treasury:game.money[game.player]}))
}
