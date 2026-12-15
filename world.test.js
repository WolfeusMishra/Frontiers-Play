const test=require('node:test')
const assert=require('node:assert/strict')
const {makeWorld,Campaign,COUNT,MAP_SIZE,MAPS_PER_CONTINENT,TOTAL_MAPS,CYCLE,MAX,inside}=require('./world.js')
const world=makeWorld()
function finishMap(g){
  for(const i of g.group()){g.states[i].owner=g.player;g.states[i].troops=100}
  g.battles=[];g.landed=true;g.paused=false;g.step(1)
}
function run(g,ms){for(let t=0;t<ms;t+=100)g.step(100)}

test('120 connected maps each contain exactly 20 countries',()=>{
  assert.equal(world.continents.length,12)
  assert.equal(world.maps.length,TOTAL_MAPS)
  assert.equal(world.lands.length,12*COUNT)
  for(const map of world.maps){
    const first=map.id*MAP_SIZE,seen=new Set([first]),queue=[first]
    while(queue.length){
      const i=queue.pop()
      for(const j of world.lands[i].neighbors){
        assert.equal(world.lands[j].map,map.id)
        assert.ok(world.lands[j].neighbors.includes(i))
        if(!seen.has(j)){seen.add(j);queue.push(j)}
      }
    }
    assert.equal(seen.size,MAP_SIZE,'Disconnected map '+map.id)
    for(const i of seen)assert.ok(inside(world.lands[i].p,map.coast))
    assert.equal(map.landings.length,3)
  }
})

test('campaign advances through all maps from any starting continent',()=>{
  const g=new Campaign(world);g.reset(5*COUNT+2)
  const visited=new Set()
  for(let stage=0;stage<TOTAL_MAPS;stage++){
    assert.equal(g.group().length,20);visited.add(g.mapId)
    finishMap(g)
    assert.equal(g.phase,stage===TOTAL_MAPS-1?'won':'complete')
    if(stage<TOTAL_MAPS-1)assert.equal(g.advance(),true)
  }
  assert.equal(visited.size,TOTAL_MAPS)
  assert.equal(g.advance(),false)
})

test('past conquests and treasury continue growing on the next map',()=>{
  const g=new Campaign(world);finishMap(g)
  const previous=g.group(),cash=g.money[g.player]
  assert.equal(g.advance(),true);g.nextAI=Infinity
  const troops=g.states[previous[0]].troops
  run(g,CYCLE)
  assert.equal(g.states[previous[0]].troops,troops+50)
  assert.equal(g.money[g.player],cash+20*20)
  assert.equal(g.holdings(),20)
  assert.equal(g.landed,false)
})

test('landing requires a manual order from a selected reserve base',()=>{
  const g=new Campaign(world);finishMap(g);g.advance();g.nextAI=Infinity
  const base=g.base,to=g.map.landings[0]
  assert.ok(!g.group().includes(base))
  assert.equal(g.canSend(base,to),true)
  assert.equal(g.canSend(base,g.group().find(i=>!g.map.landings.includes(i))),false)
  assert.equal(g.battles.length,0)
  assert.equal(g.send(base,to,1),true);run(g,4000)
  assert.equal(g.states[to].owner,g.player)
  assert.equal(g.landed,true)
})

test('equal forces exhaust each other and a larger force captures',()=>{
  const g=new Campaign(world),to=world.lands[0].neighbors[0]
  g.states[to]={owner:to,troops:50,army:1,economy:1,ready:0}
  g.paused=false;g.nextAI=Infinity;g.nextGrowth=Infinity
  assert.equal(g.send(0,to,1),true);run(g,4000)
  assert.equal(g.states[to].owner,to);assert.equal(g.states[to].troops,0)
  g.states[0].troops=10
  assert.equal(g.send(0,to,1),true);run(g,4000)
  assert.equal(g.states[to].owner,0);assert.equal(g.states[to].troops,10)
})

test('outbound troops do not defend their origin and transfers conserve troops',()=>{
  const g=new Campaign(world),enemy=world.lands[0].neighbors[0]
  const dest=world.lands[enemy].neighbors.find(i=>i!==0)
  g.states[enemy]={owner:enemy,troops:50,army:1,economy:1,ready:0}
  g.states[dest]={owner:-1,troops:30,army:1,economy:1,ready:0}
  g.paused=false;g.nextAI=Infinity
  assert.equal(g.send(enemy,dest,1,enemy),true)
  assert.equal(g.send(0,enemy,1,0),true)
  run(g,4000)
  assert.equal(g.states[enemy].owner,0)
  assert.equal(g.states[dest].owner,enemy)
})

test('defeat retries the map checkpoint and saves restore the stage',()=>{
  const g=new Campaign(world);finishMap(g);g.advance()
  const before=g.money[g.player],base=g.base
  g.landed=true;g.checkPhase();assert.equal(g.phase,'lost')
  g.money[g.player]=0
  assert.equal(g.retry(),true);assert.equal(g.money[g.player],before);assert.equal(g.base,base)
  const copy=new Campaign(world)
  assert.equal(copy.load(JSON.parse(JSON.stringify(g.save()))),true)
  assert.equal(copy.stage,1);assert.equal(copy.mapId,g.mapId);assert.equal(copy.paused,true)
})

test('upgrades, capacity, loot, and unique insignia remain functional',()=>{
  const g=new Campaign(world);g.paused=false;g.nextAI=Infinity
  assert.equal(g.upgrade(0,'army'),true);assert.equal(g.money[0],20)
  g.states[0].troops=MAX-1;run(g,CYCLE)
  assert.equal(g.states[0].troops,MAX)
  const {draw}=require('./emblems.js'),designs=new Set()
  for(let id=0;id<2400;id++){
    const ops=[],ctx=new Proxy({},{
      get:(_,key)=>(...args)=>ops.push([key,...args]),
      set:(_,key,value)=>{ops.push([key,value]);return true}
    })
    draw(ctx,0,0,20,id,'#abc');designs.add(JSON.stringify(ops))
  }
  assert.equal(designs.size,2400)
})
