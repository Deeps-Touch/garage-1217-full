import type {Object3D,Intersection} from 'three'
import {corners} from './suspension.ts'

// A ray through trim, handles or a partially lowered window must operate
// the same parent as a ray through the painted panel. Never pick through
// an opaque object into the opposite side of the car.
export function panelAt(hits:Intersection[]){
 for(const hit of hits){
  let hidden=false, panel:typeof corners[number]|'bonnet'|'hatch'|undefined
  for(let p:Object3D|null=hit.object;p;p=p.parent){
   if(!p.visible){hidden=true;break}
   if(p.name==='Bonnet')panel='bonnet'
   if(p.name==='Hatch')panel='hatch'
   const key=corners.find(k=>p?.name==='Door_'+k)
   if(key)panel=key
  }
  if(!hidden)return panel
 }
}
