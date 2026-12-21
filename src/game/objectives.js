import {key,standing} from './grid.js'

// Interaction results are composed on the mission's objects. No event needs
// to know the deck name, terminal position, access group or order of rooms.
export function applyEffects(g,spec={}){
  const s=g.state
  if(spec.complete)g.complete(spec.complete)
  if(spec.reveal)for(const t of s.map.tiles){
    if(spec.reveal==='all'||spec.reveal===t.zone)s.explored.add(key(t))
  }
  if(spec.unlock)for(const d of s.objects){
    if(d.access===spec.unlock)d.locked=false
  }
  if(spec.alarm)s.alarmTurn=s.turn
  if(spec.resupply)for(const u of s.units)if(u.team==='player')u.ammo=u.maxAmmo
  for(const [item,count] of Object.entries(spec.items||{})){
    s.inventory[item]=(s.inventory[item]||0)+count
  }
  return spec.message
}

export function assess(g){
  const s=g.state,squad=s.units.filter(u=>u.team==='player')
  const extracted=squad.every(u=>u.evacuated)
  for(const goal of s.objectives){
    if(goal.done)continue
    if(goal.leaveRoom&&squad.some(u=>g.tiles.get(key(u))?.room!==goal.leaveRoom))goal.done=true
    if(goal.extractAll&&extracted)goal.done=true
  }
  if(s.objectives.every(goal=>goal.done||goal.optional)){
    s.phase='won'
    g.emit('won',null,null,g.mission.victory||'任務完成')
  }else if(!squad.some(standing)||squad.some(u=>u.dead)){
    s.phase='lost'
    g.emit('lost',null,null,g.mission.failure||'任務失敗')
  }
}
