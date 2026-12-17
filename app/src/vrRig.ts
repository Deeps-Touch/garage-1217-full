import {Group,Quaternion,Vector3,Raycaster,Line,BufferGeometry,LineBasicMaterial} from 'three'
import type {WebGLRenderer,Object3D} from 'three'
import {panelAt} from './panelPick.ts'
type Stop={id:string,eye:number[],at:number[]}
const exterior={id:'front',eye:[-3.45,1.59,3.32],at:[0,1.59,0]}
const order=['driver','passenger','middle','middleR','third','thirdR']
export function tour(views:Stop[]){
 return [exterior,...order.map(id=>views.find(p=>p.id===id)!).filter(Boolean),
  {id:'rear',eye:[3.97,1.56,-3.06],at:[0,1.56,0]}]
}
// Align only on entering a stop. Never compensate away subsequent real head motion.
export function alignHead(rig:Group,stop:Stop,pos:Vector3,q:Quaternion){
 const forward=new Vector3(0,0,-1).applyQuaternion(q),goal=new Vector3().fromArray(stop.at).sub(new Vector3().fromArray(stop.eye))
 const yaw=Math.atan2(-goal.x,-goal.z)-Math.atan2(-forward.x,-forward.z)
 rig.rotation.set(0,yaw,0)
 rig.position.fromArray(stop.eye).sub(pos.clone().applyQuaternion(rig.quaternion))
 rig.updateMatrixWorld(true)
}
export function vrTour(renderer:WebGLRenderer,rig:Group,views:Stop[],getModel:()=>Object3D|undefined,
 enter:(id:string)=>void,select:(panel:NonNullable<ReturnType<typeof panelAt>>)=>void){
 const xr=renderer.xr,stops=tour(views),ray=new Raycaster(),hands=[xr.getController(0),xr.getController(1)]
 xr.setReferenceSpaceType('local')
 let index=0,pending=false
 function move(delta:number){index=(index+delta+stops.length)%stops.length;pending=true}
 const guide=new BufferGeometry().setFromPoints([new Vector3(),new Vector3(0,0,-1)])
 const paint=new LineBasicMaterial({color:0xffdfb0,transparent:true,opacity:.52,toneMapped:false})
 for(const hand of hands){
  const pointer=new Line(guide,paint);pointer.scale.z=4.8;hand.add(pointer);rig.add(hand)
  hand.addEventListener('squeezestart',e=>move(e.data.handedness==='left'?-1:1))
  hand.addEventListener('selectstart',()=>{
   const model=getModel();if(!model||!xr.isPresenting)return
   hand.updateWorldMatrix(true,false)
   ray.setFromXRController(hand);ray.far=4.8
   const hit=panelAt(ray.intersectObject(model,true))
   if(hit)select(hit);else move(1)
  })
 }
 function update(){
  if(!pending||!xr.isPresenting)return
  const space=xr.getReferenceSpace(),frame=xr.getFrame()
  if(!frame||!space)return
  const t=frame.getViewerPose(space)?.transform
  if(!t)return
  const p=t.position,q=t.orientation,stop=stops[index]
  alignHead(rig,stop,new Vector3(p.x,p.y,p.z),new Quaternion(q.x,q.y,q.z,q.w))
  enter(stop.id);pending=false
 }
 return {update,begin:(id:string)=>{index=Math.max(0,stops.findIndex(p=>p.id===id));pending=true},
  end:()=>{pending=false;rig.position.set(0,0,0);rig.rotation.set(0,0,0);rig.updateMatrixWorld(true)},
  dispose:()=>{for(const h of hands)rig.remove(h);guide.dispose();paint.dispose()}}
}

