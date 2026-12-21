import {createGame} from './game/index.js'
import {labels,costs} from './game/data.js'
import {arc} from './game/grid.js'
import {battlefield} from './battlefield.js'
import {soundscape} from './impact.js'
import {icon} from './glyphs.js'
import {installControls} from './touch.js'

const $=id=>document.getElementById(id)
const popup=$('popup'), panel=$('preview'), canvas=$('world')
const difficulties={easy:'簡單',normal:'普通',hard:'困難'}
const pref={
  read(k,fallback){try{return JSON.parse(localStorage.getItem('m01.'+k)??'null')??fallback}catch{return fallback}},
  set(k,v){try{localStorage.setItem('m01.'+k,JSON.stringify(v))}catch{}}
}
const sound=soundscape()
const opts={cinema:pref.read('cinema',true),audio:pref.read('audio',true),
  quality:pref.read('quality',matchMedia('(pointer:coarse)').matches?1:2),monitor:false}
sound.mute(!opts.audio)
const key=p=>p.x+','+p.z
const html=(id,txt)=>$(id).innerHTML=txt
const two=n=>String(n).padStart(2,'0')
const pips=(n,total)=>'<span class="pips">'+Array.from({length:total},(_,i)=>'<i class="'+(i<n?'on':'')+'"></i>').join('')+'</span>'
const meter=(name,v,max)=>'<div class="meter '+name+'">'+icon(name)+'<b><i style="width:'+100*v/max+'%"></i></b><span>'+v+'<small> / '+max+'</small></span></div>'
const active=u=>u&&!u.dead&&!u.down&&!u.evacuated
const positionHints={overwatch:'選擇警戒方向，再確認射界',guard:'選擇盾牌朝向，掩護身後隊友',deploy:'選擇鄰近空格架設砲塔',
  grenade:'選擇投擲位置，爆炸可能傷及隊友',medkit:'選擇自己或相鄰傷員',bless:'選擇要救援、治療或祝禱的隊員',repair:'選擇自己或相鄰隊員修甲'}
let game=createGame(pref.read('difficulty','normal')),s=game.state
let view,portraits,roster,unit,orders=[],mode=null,selectedTarget=null,locked=false,history=[],toastTimer
let kills=0,turnNumber=1,turnNotes=[],previewAction=null

function notify(message,ms=2300){
  clearTimeout(toastTimer)
  $('toast').textContent=message
  $('toast').hidden=false
  toastTimer=setTimeout(()=>$('toast').hidden=true,ms)
}
function closePreview(){
  selectedTarget=previewAction=mode=null
  orders=[]
  panel.hidden=true
  panel.className=''
  panel.replaceChildren()
}
function showTiles(){
  const watch=unit.overwatch
  let preview=previewAction
  if(!preview&&watch)preview={type:'overwatch',area:arc(game,unit,watch.direction)}
  view.highlight(unit,game.reachable(unit.id),preview)
}
function choose(u,center=false){
  if(!active(u)||locked)return
  unit=u
  closePreview()
  if(center)view.look(unit)
  else view.keep(unit)
  hud()
}
function hud(){
  const u=unit
  $('turn').textContent=two(s.turn)
  $('side').textContent='我方行動'
  const task=s.objectives.find(o=>!o.optional&&!o.done)
  html('order',icon('mark')+'<span>'+(task?.label||'任務完成')+(task?.id==='exit'?'　'+roster.filter(p=>p.evacuated).length+'/'+roster.length:'')+'</span>'+icon('arrow'))
  html('roster',roster.map((p,i)=>{
    const condition=p.evacuated?'已撤離':p.down?'倒地 '+p.bleed:p.name
    return '<button data-unit="'+i+'" title="'+(i+1)+' · '+condition+'" aria-pressed="'+(p===u)+'" class="'+
      (p.down?'wounded':!p.ap?'spent':'')+'">'+icon(p.evacuated?'exit':p.down?'medkit':p.role)+
      (p.down?'<small>'+p.bleed+'</small>':pips(p.ap,p.maxAp))+'</button>'
  }).join(''))
  html('profile','<span class="portrait"><img src="'+portraits[u.role]+'" alt="">'+icon(u.role)+'</span>'+
    '<div class="data"><div class="name">'+u.name+'<small>'+(u.maxAmmo?icon('ammo')+u.ammo+' / '+u.maxAmmo:'近戰')+'</small></div>'+
    meter('hp',u.hp,u.maxHp)+meter('armor',u.armor,u.maxArmor)+
    '<div class="ap"><b>AP</b>'+pips(u.ap,u.maxAp)+'<strong>'+u.ap+'<small> / '+u.maxAp+'</small></strong></div></div>'+
    '<span id="effects">'+[...u.statuses,...(u.overwatch?['警戒 ×'+u.overwatch.shots]:[])].join('　')+'</span>')
  const roles={priest:'bless',engineer:'repair'}
  const choices=[u.maxAmmo?'overwatch':'guard',...(u.maxAmmo?['reload']:[]),...(roles[u.role]?[roles[u.role]]:[]),
    ...(u.role==='engineer'?['deploy']:[]),'grenade','medkit']
  const custom={bless:'神術',repair:'修甲',deploy:'砲塔',grenade:'手榴彈',medkit:'急救包'}
  html('actions',choices.map(type=>{
    const count=s.inventory[type==='deploy'?'parts':type]
    const label=custom[type]||labels[type]
    const disabled=type==='reload'&&u.ammo===u.maxAmmo||type==='overwatch'&&!u.ammo||count===0||u.ap<(type==='bless'?1:costs[type])
    return '<button data-action="'+type+'" aria-pressed="'+(mode===type)+'" class="'+(disabled?'muted':'')+'" title="'+
      label+' · '+(type==='bless'?'1–3':costs[type])+' AP">'+icon(type)+'<span>'+label+'</span>'+
      (count!=null?'<sup>'+count+'</sup>':'')+'</button>'
  }).join(''))
  showTiles()
}

function report(e){
  if(e.type==='death'&&game.get(e.target)?.team==='enemy')kills++
  if(!e.text)return
  if(e.type==='turn'&&e.phase==='player')turnNumber=s.turn
  const message={turn:turnNumber,text:e.text}
  history.unshift(message)
  if(history.length>160)history.pop()
  if(!['turn','move'].includes(e.type)){
    turnNotes.push(e.text)
    notify(e.text,e.type==='signal'?3400:2300)
  }
}
async function execute(action){
  if(locked||action?.disabled||popup.open)return
  locked=true
  closePreview()
  $('battle').classList.add('busy')
  $('toast').hidden=true
  turnNotes=[]
  turnNumber=s.turn
  if(!action)$('side').textContent='敵方行動'
  try{
    const events=action?game.act(action):game.endTurn()
    await view.play(events,opts.cinema,report)
    if(!action&&s.signals.length)notify(s.signals.map(p=>p.label).join('　·　'),3600)
    if(s.phase==='won'||s.phase==='lost'){
      sound.play(s.phase)
      outcome()
      return
    }
    if(!active(unit)||!action&&!unit.ap){
      unit=roster.find(p=>active(p)&&p.ap)||roster.find(active)
      view.look(unit)
    }else if(!action)view.look(unit)
    else if(action.type==='move')view.keep(unit)
    hud()
    if(!action&&!turnNotes.length)notify('第 '+s.turn+' 回合　·　行動點數已恢復')
    if(action&&roster.every(p=>!active(p)||!p.ap))notify('全隊行動點數已用完，請結束回合')
    if(action&&action.type==='terminal')preview({id:action.target,x:action.x,z:action.z})
  }finally{
    $('battle').classList.remove('busy')
    locked=false
  }
}
const closeBtn='<button class="close" title="關閉" data-close>'+icon('close')+'</button>'
function actionRow(a,i){
  let detail=a.disabled
  if(!detail&&a.chance!=null){
    detail=a.side+(a.cover?' · 掩體':'')+'　傷害 '+a.min+'–'+a.max+'　破甲 '+a.pierce+'　耗甲 '+a.armorDamage
  }else if(!detail&&a.type==='move')detail='路徑 '+a.path.length+' 格　剩餘 '+(unit.ap-a.cost)+' AP'
  else if(!detail&&a.type==='grenade')detail='範圍爆炸　注意隊友'
  else if(!detail&&a.type==='overwatch')detail='射程 '+unit.range+'　可攔射 '+a.shots+' 次'
  else if(!detail&&a.type==='guard')detail='掩護身後兩格，移動或攻擊後解除'
  return '<button data-choice="'+i+'" '+(a.disabled?'disabled':'')+'>'+icon(a.type)+
    '<div><b>'+a.label+(a.chance!=null&&!a.disabled?'　<em>'+a.chance+'%</em>':'')+'</b>'+(detail?'<small>'+detail+'</small>':'')+
    '</div><span>'+a.cost+' AP</span>'+icon('arrow')+'</button>'
}
function present(title,target){
  previewAction=orders.find(a=>!a.disabled)||orders[0]
  const where=target&&view.screenPoint(target,0)
  const left=where&&where.x>innerWidth*.64
  panel.className=(left?'west':'east')+(where&&where.y>innerHeight*.54?' above':'')
  panel.hidden=false
  panel.innerHTML='<div class="caption"><b>'+title+'</b>'+(target?.id?'<button data-info title="詳細資訊">'+icon('info')+'</button>':'')+closeBtn+'</div>'+
    orders.map(actionRow).join('')
  showTiles()
}
function special(type){
  closePreview()
  const why=!unit.ap?'本回合行動點數已用完':type==='overwatch'&&unit.ammo<=0?'需要裝填彈藥':
    type==='reload'&&unit.ammo===unit.maxAmmo?'彈藥已滿':
    s.inventory[type==='deploy'?'parts':type]===0?'物資不足':null
  if(why){hud();notify(why);return}
  mode=type
  hud()
  if(type==='reload'){
    orders=game.actions(unit.id).filter(a=>a.type==='reload')
    present(unit.weapon)
    return
  }
  panel.className='aiming'
  panel.hidden=false
  panel.innerHTML='<div class="caption">'+icon(type)+'<b>'+positionHints[type]+'</b>'+closeBtn+'</div>'
}
function preview(p){
  const obj=p.id&&game.get(p.id)
  const same=key(p)===key(unit)
  let options=game.actions(unit.id,same&&obj===unit?undefined:p)
  if(mode){
    if(mode==='bless')options=options.filter(a=>['heal','revive','cleanse','bless'].includes(a.type))
    else options=options.filter(a=>a.type===mode)
  }else options=options.filter(a=>a.type==='medkit'&&obj?.down||!['overwatch','guard','deploy','grenade','bless','repair','medkit','reload'].includes(a.type))
  if(!options.length){
    if(mode){notify(positionHints[mode]);return}
    closePreview()
    if(obj)details(obj.id)
    else notify(unit.ap?'無法在本回合抵達，請選擇高亮格':'行動點數已用完')
    hud()
    return
  }
  selectedTarget=p
  orders=options
  const room=s.map.tiles.find(t=>key(t)===key(p))?.room
  const title=obj?obj.name+(obj.team?'　HP '+obj.hp+'　裝甲 '+obj.armor:obj.locked?'　已上鎖':''):room||'選擇行動'
  present(title,p)
}
function tap(x,y,long=false){
  if(locked||popup.open)return
  const p=view.pick(x,y)
  if(!p){closePreview();hud();return}
  if(p.label){notify(p.label);return}
  let obj=p.id&&game.get(p.id)
  if(long){if(obj)details(obj.id);return}
  // When a squadmate is on the hatch, the exit marker still belongs to the deck.
  if(!mode&&obj?.team==='player'&&obj!==unit&&game.done('data')){
    const hatch=game.objectAt(p.x,p.z)
    if(hatch?.type==='exit'&&Math.hypot(unit.x-p.x,unit.z-p.z)<=1){
      preview({...p,id:hatch.id});return
    }
  }
  sound.play('tap')
  if(!mode&&obj?.team==='player'&&active(obj)){
    const below=game.objectAt(p.x,p.z)
    if(obj===unit&&below&&!below.destroyed){p.id=below.id;obj=below}
    else {choose(obj);return}
  }
  if(!mode&&previewAction?.type==='move'&&selectedTarget&&key(selectedTarget)===key(p)){
    execute(previewAction);return
  }
  preview(p)
}
function cancel(){
  if(popup.open){if(s.phase==='player')popup.close();return}
  if(!locked){closePreview();hud()}
}

function dialog(title,sub,body,forced=false){
  popup.innerHTML='<div class="head"><div><small>'+sub+'</small><h2 id="heading">'+title+'</h2></div>'+(forced?'':closeBtn)+'</div>'+body
  if(!popup.open)popup.showModal()
  popup.scrollTop=0
}
function details(id){
  const obj=game.get(id)
  if(!obj)return
  dialog(obj.name,'FIELD RECORD　/　辨識資料','<article class="info">'+icon(obj.role||obj.type)+
    '<p>'+game.describe(id)+'</p></article>')
}
function log(){
  dialog('戰鬥紀錄','AFTER ACTION　/　'+two(s.turn),
    '<article class="records">'+(history.map(row=>'<p><em>'+two(row.turn)+'</em>'+row.text+'</p>').join('')||
    '<p>小隊已登艦。向北穿越接舷廊，在西北方的聖錄室取得資料。</p>')+'</article>')
}
function tasks(){
  return '<div class="tasks">'+s.objectives.map(o=>'<span class="'+(o.done?'done':'')+'">'+
    (o.done?'✓　':'◇　')+(o.optional?'支線 · ':'')+o.label+'</span>').join('')+'</div>'
}
function map(){
  dialog('初次接觸',s.map.id+'　/　'+s.map.title+'　·　'+difficulties[s.difficulty],
    '<article class="brief"><canvas id="deck" width="440" height="540" title="點擊地圖前往該處"></canvas>'+
    '<div>'+tasks()+'<p>從接舷廊向北，在十字路口決定路線。穿過祈禱艙，或從西側破門進入聖錄室。</p>'+
    '<p>取得資料將引來增援。全隊須從北側撤離，任何一人陣亡即任務失敗。</p>'+
    '<p>金色為小隊，紅色為目視敵人。點擊艙圖可移動鏡頭。</p><button class="solid" data-help>操作說明</button></div></article>')
  const c=$('deck'),g=c.getContext('2d')
  const left=Math.min(...s.map.tiles.map(t=>t.x))-1,top=Math.min(...s.map.tiles.map(t=>t.z))-1
  const x=p=>(p.x-left)*20+10,y=p=>(p.z-top)*20+10
  function square(p,color,size){
    g.fillStyle=color
    g.fillRect(x(p)-size/2,y(p)-size/2,size,size)
  }
  for(const t of s.map.tiles){
    if(s.explored.has(key(t)))square(t,s.visible.has(key(t))?'#585246':'#343538',18)
  }
  for(const o of s.objects){
    if(s.explored.has(key(o))&&!o.destroyed)square(o,({door:o.open?'#94845f':'#b85943',vent:'#609888',cover:'#221f1d'})[o.type]||'#c4a375',11)
    if(['terminal','exit','cache'].includes(o.type)){
      g.font='bold 18px sans-serif'
      g.fillStyle='#ffda93'
      g.textAlign=o.x>0?'right':'left'
      g.fillText(({terminal:'◇ 聖錄室',exit:'◇ 撤離艙',cache:'◇ 搜索區'})[o.type],x(o),y(o)-13)
      square(o,'#fee1a9',12)
    }
  }
  for(const p of s.signals){
    g.strokeStyle='#dca062'
    g.beginPath();g.arc(x(p),y(p),29,0,Math.PI*2);g.stroke()
  }
  for(const p of s.units){
    if(p.evacuated||p.dead||!game.seen(p))continue
    g.fillStyle=p.team==='enemy'?'#fc6054':p===unit?'#fff':'#ffcb6e'
    g.beginPath();g.arc(x(p),y(p),p===unit?9:7,0,Math.PI*2);g.fill()
  }
  c.onclick=e=>{
    const rect=c.getBoundingClientRect()
    const p={x:Math.floor((e.clientX-rect.x)/rect.width*c.width/20)+left,
      z:Math.floor((e.clientY-rect.y)/rect.height*c.height/20)+top}
    view.look(p,true)
    popup.close()
  }
}
function help(){
  dialog('戰術指引','FIELD MANUAL','<article class="manual">'+
    '<p><b>移動與攻擊</b>　點隊員或按 1–5 切換。點亮格預覽路線，再點一次或按確認。點敵人查看命中、傷害與破甲。長按單位或設備可查看詳情。</p>'+
    '<p><b>守住通道</b>　點警戒再選方向，確認青色射界。架盾可減傷並保護身後隊員。可射擊油桶引爆，破門會驚動附近敵人。</p>'+
    '<p><b>支援與搜救</b>　先選神術、修甲或急救包，再點隊友。倒地後要在期限內救起。工匠可封通風口、架設砲塔。操作設備時請移動至上下左右相鄰格。</p>'+
    '<p><b>視角</b>　拖曳平移，滾輪縮放，右鍵拖曳旋轉。手機雙指縮放、旋轉。F 聚焦，Home 歸位，M 艙圖，L 紀錄，Enter 結束回合，Esc 取消。</p></article>')
}
function restart(){
  dialog('重新部署','M01　/　FIRST CONTACT',
    '<p>選擇難度後將重新開始任務，現有進度會清除。</p><div class="levels">'+
    Object.entries(difficulties).map(([k,v])=>'<button data-level="'+k+'"><b>'+v+'</b><small>'+
      ({easy:'較少敵軍，救援時限較長',normal:'標準敵情與物資',hard:'敵軍積極，增援更頻繁'})[k]+'</small>'+icon('arrow')+'</button>').join('')+'</div>',s.phase!=='player')
}
function start(difficulty){
  game=createGame(difficulty)
  s=game.state
  pref.set('difficulty',difficulty)
  history=[];kills=0
  roster=s.units.filter(p=>p.team==='player')
  unit=roster[0]
  view.sync(s)
  closePreview()
  view.look(unit,true)
  hud()
  popup.close()
  notify('小隊已登艦　·　'+difficulties[difficulty])
}
function settings(){
  const toggle=(k,name)=>'<label>'+name+'<input type="checkbox" data-option="'+k+'" '+(opts[k]?'checked':'')+'></label>'
  dialog('任務設定','DEAD SIGNAL　/　M01　·　'+difficulties[s.difficulty],
    '<div class="settings"><div class="quality">畫質'+['低','中','高'].map((v,i)=>'<button data-q="'+i+'" aria-pressed="'+(i===opts.quality)+'">'+v+'</button>').join('')+
    '</div>'+toggle('cinema','電影式戰鬥演出')+toggle('audio','戰場音效')+toggle('monitor','效能監測')+
    '<button data-help>操作說明</button>'+(document.fullscreenEnabled?'<button data-full>切換全螢幕</button>':'')+
    '<button data-restart>變更難度或重新開始</button><a href="./gallery.html" target="_blank" rel="noopener">美術展示 ↗</a></div>')
}
function outcome(){
  const won=s.phase==='won'
  dialog(won?'任務完成':'任務失敗','M01　/　'+(won?'EXTRACTED':'SIGNAL LOST'),
    '<article><p>'+(won?'調查資料已送達。小隊全員生還。':'失去隊員，無法全員撤離。')+'</p>'+
    '<p>'+difficulties[s.difficulty]+'　·　'+s.turn+' 回合　·　擊殺 '+kills+'　·　撤離 '+roster.filter(p=>p.evacuated).length+'/5</p>'+tasks()+
    '<button class="solid" data-restart>重新部署</button></article>',true)
}
function bind(){
  for(const el of document.querySelectorAll('[data-icon]')){
    el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon))
    el.setAttribute('aria-label',el.title)
  }
  document.addEventListener('pointerdown',sound.unlock,{passive:true})
  popup.oncancel=e=>{if(s.phase!=='player')e.preventDefault()}
  popup.onclick=e=>{
    const a=e.target.closest('button')
    if(!a)return
    const d=a.dataset
    if('close' in d)popup.close()
    if('restart' in d)restart()
    if('help' in d)help()
    if('level' in d)start(d.level)
    if('full' in d){
      if(document.fullscreenElement)document.exitFullscreen()
      else document.documentElement.requestFullscreen()
    }
    if('q' in d){
      opts.quality=+d.q
      pref.set('quality',opts.quality)
      view.setQuality(opts.quality)
      settings()
    }
  }
  popup.onchange=e=>{
    const k=e.target.dataset.option
    if(!k)return
    opts[k]=e.target.checked
    if(k!=='monitor')pref.set(k,opts[k])
    $('stats').hidden=!opts.monitor
    sound.mute(!opts.audio)
    sound.unlock()
  }
  for(const [id,fn] of Object.entries({
    mission:map,order:map,map,settings,phase:log,log,profile:()=>details(unit.id),
    focus:()=>view.focus(unit),center:()=>view.look(unit,true),end:()=>execute()
  }))$(id).onclick=()=>{if(!locked)fn()}
  $('roster').onclick=e=>{
    const btn=e.target.closest('button')
    if(!btn||locked)return
    const p=roster[+btn.dataset.unit]
    if((active(p)&&['medkit','bless','repair'].includes(mode))||(p.down&&['medkit','bless'].includes(mode)))preview({x:p.x,z:p.z,id:p.id})
    else if(active(p))choose(p,true)
    else details(p.id)
  }
  $('actions').onclick=e=>{
    const b=e.target.closest('button')
    if(!b||locked)return
    if(mode===b.dataset.action)cancel()
    else special(b.dataset.action)
  }
  panel.onclick=e=>{
    const b=e.target.closest('button')
    if(!b||locked)return
    if('choice' in b.dataset)execute(orders[+b.dataset.choice])
    else if('info' in b.dataset)details(selectedTarget.id)
    else cancel()
  }
  installControls(canvas,view,tap,()=>locked||popup.open)
  window.addEventListener('keydown',e=>{
    if(e.repeat||locked||popup.open||e.ctrlKey||e.altKey||e.metaKey)return
    const k=e.key.toLowerCase()
    if(k==='escape'){cancel();return}
    if(k==='enter'&&document.activeElement?.tagName==='BUTTON')return
    if(/^[1-5]$/.test(k))choose(roster[+k-1],true)
    const btn={home:'center',f:'focus',m:'map',l:'log',enter:'end'}[k]
    if(btn){
      e.preventDefault()
      if(k==='enter'&&!panel.hidden){if(orders.length===1)execute(orders[0]);return}
      $(btn).click()
    }
  })
}
async function launch(){
  await new Promise(requestAnimationFrame)
  view=battlefield(s,sound)
  portraits=await view.load()
  view.setQuality(opts.quality)
  roster=s.units.filter(u=>u.team==='player')
  unit=roster[0]
  bind()
  hud()
}
launch().catch(err=>{
  console.error(err)
  $('loader').querySelector('p').textContent='載入失敗。請使用 Live Server 和支援 WebGL 2 的瀏覽器開啟。'
})
