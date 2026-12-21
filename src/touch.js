// Derive both gesture axes from the same pointer pair to avoid a jump
// when a second thumb touches down or lifts during a camera drag.
export function installControls(canvas,view,tap,blocked){
  const fingers=new Map()
  let moved=false,hold
  const pair=()=>{
    const [a,b]=fingers.values()
    const dx=b.x-a.x,dy=b.y-a.y
    return [Math.hypot(dx,dy),Math.atan2(dy,dx)]
  }
  canvas.oncontextmenu=e=>e.preventDefault()
  canvas.onpointerdown=e=>{
    if(blocked())return
    canvas.setPointerCapture(e.pointerId)
    const x=e.clientX,y=e.clientY
    fingers.set(e.pointerId,{x,y,ox:x,oy:y,rotate:e.button===2||e.shiftKey||e.button===1})
    clearTimeout(hold)
    moved=fingers.size>1
    if(!moved)hold=setTimeout(()=>{moved=true;tap(x,y,true)},530)
  }
  canvas.onpointermove=e=>{
    if(blocked())return
    const p=fingers.get(e.pointerId),x=e.clientX,y=e.clientY
    if(!p){
      if(e.pointerType==='mouse')view.hover(x,y)
      return
    }
    const dx=x-p.x,dy=y-p.y
    if(!moved&&Math.hypot(x-p.ox,y-p.oy)<7)return
    clearTimeout(hold)
    moved=true
    const old=fingers.size>1?pair():null
    p.x=x;p.y=y
    if(old){
      const [dist,theta]=pair()
      if(dist>10&&old[0]>10)view.orbit(theta-old[1],0,old[0]/dist)
    }else if(p.rotate)view.orbit(-dx*.009,dy*.006)
    else view.pan(dx,dy)
  }
  canvas.onpointerup=e=>{
    const p=fingers.get(e.pointerId)
    clearTimeout(hold)
    fingers.delete(e.pointerId)
    if(p&&!moved&&!p.rotate)tap(e.clientX,e.clientY)
  }
  canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(fingers.delete(e.pointerId)){clearTimeout(hold);moved=true}
  }
  canvas.addEventListener('wheel',e=>{
    e.preventDefault()
    if(!blocked())view.orbit(0,0,Math.exp(Math.sign(e.deltaY)*.125))
  },{passive:false})
}
