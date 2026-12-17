import {liveries,paints,views} from './config/assets'
import {scenes} from './config/scenes'
import {initial,doors,type Controls} from './systems'

// A bookmark never contains local file names, artwork or arbitrary asset URLs.
export function readPreset(){
 const q=new URLSearchParams(location.search)
 const idx=Math.max(0,liveries.findIndex(l=>l.id===q.get('paint')))
 const env=Math.max(0,scenes.findIndex(s=>s.id===q.get('scene')))
 const angle=views.find(v=>v.id===q.get('view'))?.id||'front'
 const color=liveries[idx].id==='BASE'?Math.max(0,paints.findIndex((_,i)=>i===Number(q.get('color')))):0
 const mask=parseInt(q.get('panels')||'0',16)
 const state=initial()
 doors.forEach((k,i)=>{state.doors[k]=!!(mask&(1<<i));state.windows[k]=!!(mask&(16<<i))})
 state.hatch=!!(mask&256);state.bonnet=!!(mask&512);state.shade=!!(mask&1024)
 state.hazard=!!(mask&2048);state.cabin=!!(mask&4096);state.power=!(mask&8192)
 const lights=q.get('lights')
 if(lights==='off'||lights==='high'||lights==='low')state.lights=lights
 return {idx,env,angle,color,state}
}
export function linkToPreset(idx:number,env:number,view:string,color:number,s:Controls){
 const url=new URL(location.href);url.search='';url.hash='preview'
 const q=url.searchParams
 q.set('paint',liveries[idx].id);q.set('scene',scenes[env].id)
 if(views.some(v=>v.id===view))q.set('view',view)
 if(liveries[idx].id==='BASE')q.set('color',String(color))
 let mask=0
 doors.forEach((k,i)=>{if(s.doors[k])mask|=1<<i;if(s.windows[k])mask|=16<<i})
 if(s.hatch)mask|=256;if(s.bonnet)mask|=512;if(s.shade)mask|=1024
 if(s.hazard)mask|=2048;if(s.cabin)mask|=4096;if(!s.power)mask|=8192
 if(mask)q.set('panels',mask.toString(16))
 if(s.lights!=='auto')q.set('lights',s.lights)
 return url.href
}
