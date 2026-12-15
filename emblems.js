(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory()
  else root.FrontierEmblems=factory()
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict'
  function polygon(c,points,fill=true){
    c.beginPath();c.moveTo(...points[0])
    for(let i=1;i<points.length;i++)c.lineTo(...points[i])
    c.closePath();if(fill)c.fill();else c.stroke()
  }
  function radial(n,outer,inner=outer,angle=-Math.PI/2){
    return Array.from({length:n*(inner===outer?1:2)},(_,i)=>{
      const a=angle+i*Math.PI*2/(n*(inner===outer?1:2)),r=i%2?inner:outer
      return [Math.cos(a)*r,Math.sin(a)*r]
    })
  }
  function line(c,points){
    c.beginPath();c.moveTo(...points[0])
    for(let i=1;i<points.length;i++)c.lineTo(...points[i])
    c.stroke()
  }
  function circle(c,x,y,r,fill=true){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill)c.fill();else c.stroke()
  }
  function core(c,type,ink){
    c.fillStyle='#edf0d6';c.strokeStyle='#edf0d6';c.lineWidth=2
    switch(type){
      case 0:
        polygon(c,[[0,-10],[5,0],[0,10],[-5,0]])
        c.fillStyle=ink;polygon(c,[[0,-5],[2,0],[0,5],[-2,0]])
        break
      case 1:
        polygon(c,[[-10,-5],[-3,-1],[0,-8],[3,-1],[10,-5],[6,5],[0,9],[-6,5]])
        c.fillStyle=ink;polygon(c,[[-4,1],[0,5],[4,1],[0,7]])
        break
      case 2:
        polygon(c,radial(5,10,4));c.fillStyle=ink;circle(c,0,0,2.7)
        break
      case 3:
        c.save();c.rotate(-.55);c.beginPath();c.ellipse(0,0,10,4,0,0,Math.PI*2);c.stroke()
        circle(c,0,0,4);c.restore();break
      case 4:
        polygon(c,[[-9,-8],[-2,-4],[1,-9],[1,-2],[9,-6],[4,2],[0,9],[-4,2],[-9,0],[-4,-1]])
        break
      case 5:
        line(c,[[-9,5],[0,-8],[9,5]]);line(c,[[-6,9],[0,0],[6,9]])
        break
      case 6:
        polygon(c,[[-8,-7],[-2,-10],[0,-3],[2,-10],[8,-7],[5,7],[0,10],[-5,7]])
        c.fillStyle=ink;polygon(c,[[0,-1],[3,4],[0,8],[-3,4]])
        break
      case 7:
        polygon(c,radial(4,10,4,0));c.fillStyle=ink;polygon(c,radial(4,3))
        break
      case 8:
        line(c,[[-9,-6],[0,0],[9,-6]]);line(c,[[-9,0],[0,6],[9,0]])
        break
      case 9:
        polygon(c,[[-8,7],[-5,-4],[0,-10],[5,-4],[8,7],[0,3]])
        c.fillStyle=ink;polygon(c,[[0,-5],[2,1],[0,4],[-2,1]])
        break
      case 10:
        circle(c,0,0,8,false);circle(c,0,0,3)
        for(let i=0;i<4;i++){c.save();c.rotate(i*Math.PI/2);line(c,[[0,-7],[0,-11]]);c.restore()}
        break
      default:
        polygon(c,[[-10,-7],[-2,-3],[0,2],[2,-3],[10,-7],[5,3],[0,9],[-5,3]])
        c.fillStyle=ink;polygon(c,[[0,-2],[3,2],[0,5],[-3,2]])
    }
  }
  function draw(c,x,y,r,id,ink,selected=false){
    const code=Math.max(0,id)+1
    c.save();c.translate(x,y);c.scale(r/20,r/20)
    if(selected){
      c.strokeStyle='#e4f5ad';c.lineWidth=2
      polygon(c,radial(8,23),false)
    }
    c.fillStyle='#122124';c.strokeStyle='#d4c897';c.lineWidth=1.3
    const sides=[8,6,8,10][code%4]
    polygon(c,radial(sides,20));polygon(c,radial(sides,20),false)
    c.fillStyle=ink;polygon(c,radial(sides,17))
    c.fillStyle='#17272a';polygon(c,radial(sides,13.7))
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6-Math.PI/2,b=a+.24
      c.strokeStyle=(code&(1<<i))?'#f5edc4':ink
      c.lineWidth=(code&(1<<i))?1.8:1
      c.beginPath();c.arc(0,0,15.6,a,b);c.stroke()
    }
    core(c,(code*7+Math.floor(code/12))%12,'#17272a')
    c.restore()
  }
  return {draw}
})
