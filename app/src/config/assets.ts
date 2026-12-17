import list from './liveries.json'
export const liveries=list
export type Livery=typeof list[number]
export const assets={
  root: (import.meta.env.VITE_ASSET_BASE || import.meta.env.BASE_URL).replace(/\/?$/,'/'),
  model:'models/car.glb',mobileModel:'models/car-mobile.glb',
  materialNames:['Body_Paint'], meshNames:['Body_Hood','Body_Tail','Body_Front'], meshPattern:/^Body_(Side|Sail|Roof|Spoiler|D_pillar)/i,
}
export const asset=(file:string)=>/^https?:/.test(file)?file:assets.root+file+(file.includes('?')?'&':'?')+'v=1216-14b2'
export const paints=[['羊脂白','#efefeb'],['墨玉黑','#191b22'],['琥珀蓝','#08476d'],['玛瑙紫','#a29aad'],['檀香棕','#aa7552']]
export const checks=[
 {id:'emblem',name:'机盖车标',eye:[-2.824,1.932,.074],at:[-2.425,1.06,0]},
 {id:'windshield',name:'前挡',eye:[-3.987,2.213,-.332],at:[-.696,1.459,0]},
 {id:'wheel',name:'前轮',eye:[-2.12,.58,4.105],at:[-1.637,.459,.895]},
 {id:'rearWheel',name:'后轮',eye:[.997,.58,4.105],at:[1.467,.459,.895]},
 {id:'rearMark',name:'尾标',eye:[3.429,1.515,-.138],at:[2.518,1.25,0]},
 {id:'wing',name:'尾翼',eye:[4.46,2.57,1.94],at:[2.21,1.671,0]}
]
export const views=[
 {id:'front',name:'前侧',eye:[-5.75,2.42,8.35],at:[0,.89,0]},
 {id:'left',name:'左侧',eye:[0,1.23,10.5],at:[0,.90,0]},
 {id:'right',name:'右侧',eye:[0,1.23,-10.5],at:[0,.90,0]},
 {id:'back',name:'后侧',eye:[6.25,2.28,8.22],at:[0,.92,0]},
 {id:'close',name:'细节',eye:[-.72,1.45,4.05],at:[.27,.91,.76]},
 {id:'top',name:'俯视',eye:[-3.5,8.7,.005],at:[-.2,.8,0]},
 {id:'chase',name:'跟车',eye:[7.53,3.02,0],at:[-2,.86,0]},
 {id:'driver',name:'主驾',eye:[-.154,1.45,.433],at:[-2,.979,.278]},
 {id:'passenger',name:'副驾',eye:[-.163,1.437,-.434],at:[-1.71,1.08,-.13]},
 {id:'middle',name:'二排左',eye:[.69,1.423,.405],at:[-1.45,1.115,-.25]},
 {id:'middleR',name:'二排右',eye:[.69,1.423,-.405],at:[-1.45,1.115,.25]},
 {id:'third',name:'三排左',eye:[1.48,1.362,.287],at:[-.85,1.153,-.174]},
 {id:'thirdR',name:'三排右',eye:[1.48,1.362,-.287],at:[-.85,1.153,.174]},
 {id:'shadeView',name:'天窗',eye:[.34,1.147,-.014],at:[.699,2.045,0]},
 ...checks,
 {id:'lounge',name:'座椅',eye:[.066,1.434,.325],at:[.639,1.013,-.156]}
]
export const seats=['driver','passenger','middle','middleR','third','thirdR','lounge','shadeView']
export const cabin=(id:string)=>seats.includes(id)
export const modes=['orbit','walk','ride'] as const
export type Mode=typeof modes[number]


