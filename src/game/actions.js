import {costs,labels} from './data.js'
import {arc,blocks,direction,dist,key,living,pos,routes,sight,standing} from './grid.js'
import {attack,blastArea,explode,faceTarget,forecast,inReach,moveStep,status} from './combat.js'
import {deviceOptions,useDevice} from './devices.js'

export function actions(g,id,target){
  const s=g.state,u=g.get(id)
  if(s.phase!=='player'||!u||u.team!=='player'||!standing(u))return []
  const request=target?.id?g.get(target.id):target
  if(target&&!request||request?.dead||request?.evacuated||request?.destroyed)return []
  const p=request||u
  if(!g.tiles.has(key(p)))return []
  const unit=g.unitAt(p.x,p.z),object=g.objectAt(p.x,p.z)
  if(request?.team==='enemy'&&!g.seen(p))return []
  const v=request?.id?request:unit&&(unit.team==='player'||g.seen(p))?unit:object
  const own=!request||v===u
  const result=[]
  function add(type,reason,fields={}){
    const cost=fields.cost??costs[type]
    const action={actor:id,target:v?.id||null,...pos(p),type,label:labels[type],cost,revision:s.revision,...fields}
    if(reason||cost>u.ap)action.disabled=reason||'行動點不足'
    result.push(action)
  }
  const priest=u.role==='priest',engineer=u.role==='engineer',knight=u.role==='knight'
  const d=dist(p,u),adj=d<=1
  const onDevice=v?.type&&!v.destroyed
  const fire=v?.team==='enemy'||onDevice&&v.type==='barrel'
  if(!own&&!v?.team&&!blocks(object)){
    const step=routes(g,u).find(t=>key(t)===key(p))
    if(step)add('move',null,step)
  }
  if(fire&&g.seen(v)){
    const issue=d>u.range?'超出射程':!inReach(g,u,v,u.range)?'視線受阻或照明不足':null
    if(!knight)for(const t of (u.burst?['shoot','burst','aim']:['shoot','aim'])){
      const rounds=t==='burst'?u.burst:1
      add(t,issue||(u.ammo<rounds?'彈藥不足':null),{...forecast(g,u,v,t),rounds,
        label:v.type?labels[t]+'引爆（含友軍）':labels[t]})
    }
    if(v.team)add('melee',!adj?'需移至相鄰格':null,forecast(g,u,v,'melee'))
  }
  if(onDevice&&s.explored.has(key(p)))deviceOptions(g,u,v,add)
  if(own){
    const under=g.objectAt(u.x,u.z)
    if(under&&!under.destroyed)deviceOptions(g,u,under,(t,r,f)=>add(t,r,{...f,target:under.id}))
    if(!knight)add('reload',u.ammo===u.maxAmmo?'彈藥已滿':null)
  }
  if(v?.team==='player'&&living(v)){
    const far=!adj?'需移至相鄰格':null
    if(v.down){
      if(priest)add('revive',far)
      add('medkit',far||(!s.inventory.medkit?'急救包已用完':null),{label:'急救包救起',cost:costs.medkitRevive})
    }else{
      if(priest){
        const reach=d>3||!sight(g,u,v)?'需在視線內三格':null
        add('heal',reach||(v.hp>=v.maxHp?'生命值已滿':null))
        add('cleanse',reach||(!v.effects['腐蝕']&&!v.effects['壓制']?'無異常狀態':null))
        add('bless',reach||(v.effects['祝禱']?'祝禱生效中':null))
      }
      if(engineer)add('repair',far||(v.armor>=v.maxArmor?'裝甲完好':null))
      if(v.hp<v.maxHp||own)add('medkit',far||(!s.inventory.medkit?'急救包已用完':v.hp>=v.maxHp?'生命值已滿':null))
    }
  }
  if(!own&&d>0&&s.explored.has(key(p))){
    const face=direction(u,p)
    if(knight)add('guard',null,{direction:face})
    else add('overwatch',!u.ammo?'需先裝填':u.overwatch?'已進入警戒':null,
      {area:arc(g,u,face),direction:face,shots:Math.min(u.ammo,u.intercepts)})
    if(!v?.team&&!onDevice&&engineer&&adj)add('deploy',!s.inventory.parts?'缺少砲塔零件':null)
    if(v?.team!=='player'&&s.inventory.grenade&&g.seen(p)&&(!blocks(object)||fire)){
      add('grenade',d>5?'投擲距離最遠 5 格':!sight(g,u,p)?'投擲路線受阻':null,{area:blastArea(g,p)})
    }
  }
  return result
}

function tend(g,u,v,type){
  const heal=type==='heal'||type==='medkit'||type==='revive',revived=v.down
  if(type==='medkit')g.state.inventory.medkit--
  if(revived){
    v.down=false
    v.bleed=0
    v.ap=0
  }
  if(heal)v.hp=Math.min(v.maxHp,v.hp+(type==='medkit'?7:10))
  if(type==='cleanse'||revived){
    status(v,'腐蝕',0)
    status(v,'壓制',0)
  }
  if(type==='repair')v.armor=Math.min(v.maxArmor,v.armor+9)
  if(type==='bless')status(v,'祝禱',2)
  g.emit(revived?'revive':heal?'heal':type,u,v,u.name+' · '+labels[type]+' '+v.name)
}
export function execute(g,action){
  const u=g.get(action.actor),v=g.get(action.target),t=action.type
  if(['move','grenade','shoot','aim','burst','melee','exit'].includes(t))u.overwatch=null
  if(t==='move'){
    const route=action.path.slice()
    const stop=route.findIndex(p=>g.unitAt(p.x,p.z)?.team==='enemy')
    if(stop!==-1)route.length=stop
    while(route.length&&g.unitAt(route[route.length-1].x,route[route.length-1].z))route.pop()
    for(const p of route)moveStep(g,u,p)
    if(stop!==-1)g.emit('contact',u,null,'前路受阻，停止移動')
    return
  }
  u.ap-=action.cost
  switch(t){
    case 'shoot':case 'aim':case 'burst':case 'melee':
      status(u,'架盾',0)
      attack(g,u,v,t)
      for(const enemy of g.state.units)if(enemy.team==='enemy'&&dist(enemy,v)<5)enemy.alert=true
      break
    case 'grenade':
      g.state.inventory.grenade--
      g.emit('throw',u,v,'投擲手榴彈',{...pos(action),from:pos(u)})
      explode(g,u,pos(action))
      break
    case 'reload':
      u.ammo=u.maxAmmo
      g.emit('reload',u,null,u.name+' 完成裝填')
      break
    case 'overwatch':
      faceTarget(u,action)
      u.overwatch={direction:action.direction,shots:action.shots,area:action.area}
      g.emit(t,u,null,u.name+' 警戒，可攔射 '+action.shots+' 次')
      break
    case 'guard':
      faceTarget(u,action)
      status(u,'架盾',1)
      g.emit(t,u,null,u.name+' 架盾掩護')
      break
    case 'heal':case 'revive':case 'medkit':case 'bless':case 'cleanse':case 'repair':
      tend(g,u,v,t)
      break
    default:useDevice(g,u,v,action)
  }
}
