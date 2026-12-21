// Areas are inclusive grid bounds (west, north, east, south). Isolated connector
// cells keep a door from being bypassed along the edge of a neighbouring room.
const areas = [
  ['登艦區',-3,-2,3,2],
  ['接舷廊',-1,-6,1,-3],
  ['電力室',-8,-6,-4,-3],
  ['電力室',-3,-4,-2,-4],
  ['十字路口',-3,-9,3,-7],
  ['十字路口',-8,-9,-4,-8],
  ['十字路口',-6,-7,-6,-7],
  ['軍械庫',5,-9,9,-5],
  ['軍械庫',4,-8,4,-8],
  ['祈禱艙門',0,-10,0,-10],
  ['大祈禱艙',-4,-17,4,-11,true],
  ['聖錄室',-9,-16,-6,-11,true],
  ['聖錄室',-5,-14,-5,-14,true],
  ['聖錄室',-7,-10,-7,-10,true],
  ['調查隊營地',6,-16,9,-12,true],
  ['調查隊營地',5,-13,5,-13,true],
  ['調查隊營地',7,-11,7,-10,true],
  ['撤離廊',2,-18,2,-18],
  ['撤離廊',7,-18,7,-17],
  ['撤離甲板',1,-22,8,-19],
]

const objects = [
  ['door',0,-10,'祈禱艙重門',{orientation:'z'}],
  ['door',-3,-4,'配電間艙門',{orientation:'x'}],
  ['door',-7,-10,'檔案側門',{orientation:'z',locked:true,access:'engineer'}],
  ['door',4,-8,'軍械庫門',{orientation:'x'}],
  ['door',-5,-14,'聖錄室艙門',{orientation:'x'}],
  ['door',2,-18,'北側氣閘',{orientation:'z',locked:true,access:'data',requires:'data'}],
  ['door',7,-18,'東側氣閘',{orientation:'z',locked:true,access:'data',requires:'data'}],
  ['power',-5,-5,'備用電力箱',{zone:'choir'}],
  ['turret',-2,-12,'禮堂自動砲塔',{zone:'choir'}],
  ['terminal',-8,-14,'聖錄終端',{effects:{
    terminal:{complete:'terminal',reveal:'all',message:'艙圖已載入，請繼續下載資料'},
    download:{complete:'data',unlock:'data',alarm:true,message:'資料已取得，撤離氣閘解鎖。通風管活動加劇'}
  }}],
  ['cache',8,-15,'調查隊遺物',{effects:{
    cache:{complete:'cache',items:{medkit:1},message:'找到調查隊最後紀錄與急救包。錄音中只剩敲擊聲'}
  }}],
  ['supply',7,-7,'軍械補給箱',{effects:{
    supply:{complete:'supply',resupply:true,items:{medkit:1,grenade:1,parts:1},message:'全隊彈藥補滿，取得急救包、手榴彈與砲塔零件'}
  }}],
  ['exit',5,-21,'撤離艙',{requires:'data'}],
  ...[[-8,-3],[8,-6],[-3,-16],[9,-13],[1,-21],[-1,-6]].map(([x,z])=>['vent',x,z,'通風口']),
  ...[[2,-8],[-8,-12],[3,-15],[7,-12],[3,-20]].map(([x,z])=>['barrel',x,z,'燃料桶']),
  ...[[-1,-2],[-1,-5],[-2,-8],[1,-7],[-7,-4],[6,-6],[-6,-12],[-1,-13],[2,-13],[-2,-15],[1,-16],[7,-14],[4,-20],[6,-19]].map(([x,z])=>['cover',x,z,'掩體']),
]

export const firstContact = {
  id:'M01', title:'FIRST CONTACT', name:'初次接觸',
  areas, objects,
  victory:'全員安全撤離，資料已送達',failure:'小隊無法全員撤離',
  squad:[
    ['assault',0,0], ['heavy',-2,1], ['knight',-1,0], ['priest',0,1], ['engineer',2,0]
  ],
  // Each group has several possible initial posts, picked without replacement.
  patrols:[
    ['hunter', [[0,-5],[1,-5],[0,-6]]],
    ['hunter', [[-3,-8],[-4,-9],[-5,-8]]],
    ['spitter', [[2,-9],[1,-9],[3,-9]]],
    ['hunter', [[7,-9],[8,-8]]],
    ['breaker', [[0,-13],[1,-14],[0,-14]]],
    ['spitter', [[-3,-15],[2,-16],[0,-16]]],
    ['hunter', [[-7,-13],[-8,-15]]],
    ['breaker', [[3,-21],[6,-21]]],
    ['hunter', [[7,-16],[8,-13]],'normal'],
    ['hunter', [[-6,-6],[-6,-3]],'normal'],
    ['spitter', [[7,-20],[4,-21]],'normal'],
    ['hunter', [[-1,-12],[2,-11]],'hard'],
    ['breaker', [[-6,-8],[-7,-9]],'hard'],
    ['hunter', [[5,-19],[6,-20]],'hard'],
  ],
  objectives:[
    ['entry','進入軍事修道院',false,{leaveRoom:'登艦區'}],['terminal','找到並啟動聖錄終端'],['data','下載調查資料'],
    ['exit','全員撤離',false,{extractAll:true}],['cache','搜尋失蹤調查隊',true],['supply','回收軍械物資',true],
  ],
  reinforcement:['hunter','hunter','spitter','breaker'],
}

export function loadMission(mission) {
  const tiles=[]
  for(const [room,x0,z0,x1,z1,dark] of mission.areas)
    for(let z=z0;z<=z1;z++) for(let x=x0;x<=x1;x++)
      tiles.push({x,z,room,zone:dark?'choir':'ship'})
  const objects=mission.objects.map(([type,x,z,name,flags],i)=>({
    type,x,z,name,id:type+'-'+i,open:false,locked:false,active:false,destroyed:false,...flags
  }))
  return {map:{id:mission.id,title:mission.title,name:mission.name,tiles},objects,
    objectives:mission.objectives.map(([id,label,optional=false,condition])=>({id,label,done:false,optional,...condition}))}
}
