import {adjacent,dist,key,pos,sight,standing} from './grid.js'
import {hurt} from './combat.js'
import {applyEffects} from './objectives.js'

export const usage={
  door:'關門可阻斷視線。工匠可鎖門或破解門鎖。全隊皆可解除己方門鎖，破甲獸可撞毀艙門。',
  vent:'可能出現敵人。工匠可封閉此處，阻止增援與獵殺者穿行。',
  power:'恢復北區照明，將視野從 4 格延伸至 9 格，並為固定砲塔供電。',
  turret:'工匠啟動後於敵方回合結束時自動砲擊 6 格內的敵人。',
  barrel:'可以射擊引爆，對周圍一圈內的所有單位造成傷害。',
  cover:'朝掩體後方射擊時，命中率降低 23%。',
  terminal:'啟動可讀取艙圖。下載後開放撤離氣閘，同時引來增援。',
  cache:'調查隊最後通訊紀錄，取回可獲得急救包。',
  supply:'補滿全隊彈藥，並補充急救包、手榴彈和砲塔零件。',
  exit:'下載資料後，每位隊員可在此格或相鄰格執行撤離。'
}

export function deviceOptions(g,u,o,add){
  const near=adjacent(u,o)||key(u)===key(o),engineer=u.role==='engineer'
  const busy=g.unitAt(o.x,o.z)
  function option(type,reason,props){add(type,!near?'需移至相鄰格':reason,props)}
  switch(o.type){
    case 'door':
      if(o.locked){
        const protectedDoor=o.requires&&!g.done(o.requires)
        if(o.secured&&!protectedDoor)option('unlock',null)
        option('hack',protectedDoor?'需先下載資料':!engineer?'僅限機械工匠':null)
        if(!protectedDoor)option('smash',null)
      }else{
        option('door',o.open&&busy?'門口有人':null,{label:o.open?'關門':'開門'})
        if(!o.open&&engineer)option('lock',busy?'門口有人':null)
        if(!o.open)option('smash',null)
      }
      break
    case 'vent': option('seal',o.sealed?'通風口已封閉':!engineer?'僅限機械工匠':null);break
    case 'power': option('power',null,{label:o.active?'切斷電力':'接通電力'});break
    case 'turret':
      if(o.portable)option('reclaim',null)
      else option('turret',o.active?'砲塔已啟動':!engineer?'僅限機械工匠':!g.powered(o)?'需先恢復供電':null)
      break
    case 'terminal': option(o.active?'download':'terminal',o.downloaded?'已下載資料':null);break
    case 'cache': case 'supply': option(o.type,o.active?'已搜索':null);break
    case 'exit': option('exit',o.requires&&!g.done(o.requires)?'需先下載資料':null);break
  }
}

export function useDevice(g,u,o,action){
  const s=g.state,type=action.type
  let message=action.label
  switch(type){
    case 'lock':case 'unlock':
      o.secured=o.locked=type==='lock'
      g.emit('door',u,o,u.name+' '+message,{open:false,locked:o.locked})
      return
    case 'door': case 'smash': case 'hack':
      o.secured=o.locked=false
      o.open=!o.open
      if(type==='smash'){
        o.destroyed=true
        for(const enemy of s.units)if(enemy.team!==u.team&&dist(o,enemy)<9)enemy.alert=true
      }
      g.emit('door',u,o,u.name+' '+message,{open:o.open,destroyed:o.destroyed})
      return
    case 'seal':o.sealed=o.active=true;break
    case 'power':
      o.active=!o.active
      message=o.active?'北區恢復照明，固定砲塔可供電':'北區停電，視野縮短'
      break
    case 'turret':o.active=true;break
    case 'reclaim':o.destroyed=true;o.active=false;s.inventory.parts++;break
    case 'deploy':
      o={...pos(action),id:'field-'+s.objects.length,type:'turret',name:'機動砲塔',active:true,portable:true}
      s.objects.push(o)
      s.inventory.parts--
      break
    case 'terminal':case 'cache':case 'supply':o.active=true;break
    case 'download':o.downloaded=true;break
    case 'exit':u.evacuated=true;u.ap=0;u.overwatch=null;break
  }
  message=applyEffects(g,o.effects?.[type])||message
  g.emit('interact',u,o,message,{mode:type})
}

export function sentries(g){
  for(const o of g.state.objects){
    if(o.type!=='turret'||!o.active||!g.powered(o))continue
    const target=g.state.units.filter(u=>standing(u)&&u.team==='enemy'&&dist(o,u)<=6&&sight(g,o,u))
      .sort((a,b)=>dist(o,a)-dist(o,b))[0]
    if(!target)continue
    const damage=target.armor>0?5:7
    g.emit('shoot',o,target,o.name+' 開火 −'+damage,{damage,hit:true,from:pos(o),broken:target.armor>0&&target.armor<=3})
    hurt(g,o,target,damage,3)
  }
}
