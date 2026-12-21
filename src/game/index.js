import {firstContact,loadMission} from './mission.js'
import {makeUnit,settings,turnAp} from './data.js'
import {dist,key,pos,refresh,routes,standing} from './grid.js'
import {actions,execute} from './actions.js'
import {sentries,usage} from './devices.js'
import {enemyPhase} from './enemy.js'
import {tick} from './combat.js'
import {assess} from './objectives.js'

export function createGame(difficulty='normal',seed=Math.floor(Math.random()*4294967296),mission=firstContact){
  if(!Object.prototype.hasOwnProperty.call(settings,difficulty))difficulty='normal'
  const rules=settings[difficulty]
  const state={
    ...loadMission(mission),seed,turn:1,phase:'player',revision:0,difficulty,
    units:mission.squad.map(([role,x,z])=>makeUnit(role,x,z)),
    inventory:{medkit:rules.kits,grenade:2,parts:1},
    visible:new Set(),explored:new Set(),signals:[],alarmTurn:null
  }
  let cursor=seed>>>0,events=[]
  const random=()=>((cursor=Math.imul(1664525,cursor)+1013904223>>>0)/4294967296)
  const pick=arr=>arr[Math.floor(random()*arr.length)]
  const tiles=new Map(state.map.tiles.map(tile=>[key(tile),tile]))
  const get=id=>state.units.find(u=>u.id===id)||state.objects.find(o=>o.id===id)
  const objectAt=(x,z)=>state.objects.find(o=>o.x===x&&o.z===z&&!o.destroyed)
  const unitAt=(x,z)=>state.units.find(u=>u.x===x&&u.z===z&&!u.dead&&!u.evacuated)
  const powered=o=>o.portable||state.objects.some(p=>p.zone===o.zone&&p.type==='power'&&p.active)
  const done=id=>!!state.objectives.find(o=>o.id===id)?.done
  function complete(id){
    const entry=state.objectives.find(o=>o.id===id)
    if(entry)entry.done=true
  }
  function seen(p){return p?.team==='player'||!!p&&state.visible.has(key(p))}
  function emit(type,u,v,text,data={}){
    const place=v||u
    // Splash damage and unattended turrets can hit a contact outside the
    // squad's line of sight. Keep those results out of the public battle log.
    const visible=!place||seen(place)
    const event={type,actor:u?.id||null,target:v?.id||null,text,visible,...(place?pos(place):{}),...data}
    if(visible&&v&&u?.team==='enemy'&&!seen(u)){
      // A creature in an unlit chamber can fire at a squad standing in light.
      // Keep the original simulation event but don't animate a hidden source.
      event.visible=false
      if(type==='shoot'||type==='melee'){
        events.push({type:data.hit?'damage':'contact',target:v.id,actor:null,visible:true,
          ...pos(v),damage:data.damage,broken:data.broken,text:v.name+' 遭不明攻擊'+(data.hit?' −'+data.damage:' 未命中')})
        noise(u,'不明活動')
      }else{
        events.push({...event,visible:true,actor:null,text:type==='door'?(v.destroyed?'艙門被撞毀':'艙門開啟'):text})
      }
    }
    events.push(event)
  }
  // Signals use a nearby *different* obscured contact point. Neither the
  // marker nor its public message names the moving unit or its true cell.
  function noise(source,label){
    const signals=state.signals
    if(signals.length>=3||signals.some(p=>dist(p,source)<4))return
    const proxy=state.map.tiles.find(t=>!seen(t)&&!unitAt(t.x,t.z)&&dist(source,t)>=2&&dist(source,t)<=3.3)
    if(!proxy)return
    const signal={...pos(proxy),label}
    signals.push(signal)
    emit('signal',null,null,label,{...signal})
  }
  function act(request){
    if(!request||request.revision!==state.revision)return []
    // Rebuild costs, path, targeting and effect area. UI previews may be stale
    // after another operative has moved or opened a connecting door.
    const target=request.target?get(request.target):pos(request)
    const action=actions(g,request.actor,target).find(a=>a.type===request.type&&!a.disabled)
    if(!action)return []
    events=[]
    execute(g,action)
    state.revision++
    refresh(g)
    state.signals=state.signals.filter(p=>!seen(p))
    assess(g)
    return events
  }
  function endTurn(){
    if(state.phase!=='player')return []
    events=[]
    state.phase='enemy'
    state.signals=[]
    state.revision++
    emit('turn',null,null,'敵方行動',{phase:state.phase})
    enemyPhase(g)
    sentries(g)
    for(const u of state.units){
      if(u.team!=='player'||u.evacuated||u.dead)continue
      u.overwatch=null
      u.moved=0
      if(u.down){
        if(u.downTurn!==state.turn)u.bleed--
        if(u.bleed<=0){
          u.dead=true
          emit('death',null,u,u.name+' 傷重陣亡')
        }
        continue
      }
      if(u.effects['腐蝕']){
        const broken=u.armor>0&&u.armor<=2
        u.armor=Math.max(0,u.armor-2)
        emit('corrosion',null,u,u.name+' 裝甲遭腐蝕',{broken})
      }
      tick(u)
      u.ap=turnAp(u)
    }
    refresh(g)
    assess(g)
    if(state.phase==='enemy'){
      state.turn++
      state.phase='player'
      emit('turn',null,null,'第 '+state.turn+' 回合',{phase:state.phase})
    }
    return events
  }
  function describe(id){
    const v=get(id)
    if(!v)return ''
    if(v.team){
      if(v.team==='enemy'&&!seen(v))return '未知訊號'
      const condition=v.dead?'陣亡':v.evacuated?'已撤離':v.down?'倒地，救援期限 '+v.bleed+' 回合':v.statuses.join('、')
      const lines=[v.name+' · '+v.weapon,
        '生命 '+v.hp+'/'+v.maxHp+'　裝甲 '+v.armor+'/'+v.maxArmor+'　防禦 '+Math.ceil(v.defense*v.armor/v.maxArmor),
        '基礎命中 '+v.accuracy+'%　暴擊 '+v.critical+'%　AP '+v.ap+'/'+v.maxAp,
        '威力 '+v.power+'　破甲 '+v.pierce+'　射程 '+v.range+(v.maxAmmo?'　彈藥 '+v.ammo+'/'+v.maxAmmo:''),
        condition,v.trait]
      return lines.filter(Boolean).join('\n')
    }
    return [v.name+(v.locked?' · 已上鎖':v.destroyed?' · 已破壞':v.active?' · 已啟用':''),usage[v.type]].join('\n')
  }
  const g={state,mission,settings:rules,random,pick,tiles,get,unitAt,objectAt,powered,seen,done,complete,emit,noise,
    act,endTurn,describe,refresh:()=>refresh(g),actions:(id,target)=>actions(g,id,target),
    reachable:id=>{
      const u=get(id)
      return state.phase==='player'&&u?.team==='player'&&standing(u)?routes(g,u):[]
    }}
  for(const [role,posts,minimum='easy'] of mission.patrols){
    if(rules.rank<settings[minimum].rank)continue
    const [x,z]=pick(posts.filter(([a,b])=>!unitAt(a,b)))
    state.units.push(makeUnit(role,x,z,'enemy-'+state.units.length))
  }
  refresh(g)
  return g
}
