(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory()
  else root.FrontierTactics=factory()
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict'
  function troopActivity(game){
    const byLand=new Map()
    const get=id=>{
      if(!byLand.has(id))byLand.set(id,{incoming:0,outgoing:0,defending:0,hostile:0})
      return byLand.get(id)
    }
    for(const b of game.battles){
      get(b.from).outgoing+=b.attack
      const target=get(b.to)
      target.incoming+=b.attack
      if(!b.transfer&&game.states[b.to].owner!==b.owner)target.hostile+=b.attack
      if(b.stage==='clash')target.defending+=b.defend
    }
    return byLand
  }
  function previewOrder(game,from,to,share){
    if(!game.canSend(from,to)||!Number.isFinite(share))return null
    const source=game.states[from],target=game.states[to]
    const sent=Math.max(1,Math.min(source.troops,Math.floor(source.troops*Math.max(.01,Math.min(1,share)))))
    const friendly=target.owner===game.player
    const defended=friendly?0:Math.min(sent,target.troops)
    const survivors=sent-defended
    return {sent,home:source.troops-sent,friendly,defended,survivors,
      remaining:Math.max(0,target.troops-defended),captures:!friendly&&survivors>0}
  }
  return {troopActivity,previewOrder}
})
