const test=require('node:test')
const assert=require('node:assert/strict')
const {makeWorld,Campaign}=require('./world.js')
const {troopActivity,previewOrder}=require('./tactics.js')
const world=makeWorld()

test('order preview matches the troops removed and one-for-one clash',()=>{
  const game=new Campaign(world),to=world.lands[0].neighbors[0]
  game.states[to]={owner:to,troops:20,army:1,economy:1,ready:0}
  game.paused=false;game.nextAI=Infinity;game.nextGrowth=Infinity
  const p=previewOrder(game,0,to,.75)
  assert.deepEqual(p,{sent:37,home:13,friendly:false,defended:20,survivors:17,remaining:0,captures:true})
  assert.equal(game.send(0,to,.75),true)
  assert.equal(game.states[0].troops,p.home)
  assert.equal(troopActivity(game).get(0).outgoing,37)
  assert.equal(troopActivity(game).get(to).hostile,37)
  game.step(3000)
  assert.equal(troopActivity(game).get(to).defending,20)
  game.step(1000)
  assert.equal(game.states[to].owner,0)
  assert.equal(game.states[to].troops,p.survivors)
  assert.equal(troopActivity(game).size,0)
})

test('equal forces and friendly transfers have distinct previews',()=>{
  const game=new Campaign(world),to=world.lands[0].neighbors[0]
  game.states[to]={owner:to,troops:50,army:1,economy:1,ready:0}
  const equal=previewOrder(game,0,to,1)
  assert.equal(equal.captures,false);assert.equal(equal.survivors,0)
  game.states[to].owner=0
  const transfer=previewOrder(game,0,to,.5)
  assert.equal(transfer.friendly,true);assert.equal(transfer.defended,0)
  assert.equal(previewOrder(game,0,0,1),null)
  assert.equal(previewOrder(game,0,null,1),null)
})

test('incoming attacks produce a focusable notice and count defending troops',()=>{
  const game=new Campaign(world),enemy=world.lands[0].neighbors[0]
  game.states[enemy]={owner:enemy,troops:35,army:1,economy:1,ready:0}
  game.paused=false;game.nextAI=Infinity;game.nextGrowth=Infinity
  assert.equal(game.send(enemy,0,1,enemy),true)
  assert.equal(game.events[0].notice,true);assert.equal(game.events[0].territory,0)
  game.step(3000)
  assert.equal(game.states[0].troops+troopActivity(game).get(0).defending,50)
})
