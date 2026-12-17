// Local vehicle frame: hood -X, left +Z, yaw +Y. All distances are metres.
// Integrate the rear axle and recover the body origin (1.4675 m ahead).
export const course={straight:162,radius:57,width:18}
export function distanceToTrack(x:number,z:number){
 const {straight:a,radius:r}=course
 return Math.hypot(x-Math.max(-a,Math.min(a,x)),z-r)-r
}
export type State={x:number,z:number,yaw:number,speed:number,angle:number,signed:number,metres:number,heave:number,vh:number,pitch:number,roll:number,hit:boolean}
export const parked=():State=>({x:0,z:0,yaw:0,speed:0,angle:0,signed:0,metres:0,heave:0,vh:0,pitch:0,roll:0,hit:false})
const clamp=(x:number,min:number,max:number)=>Math.min(max,Math.max(min,x))
const approach=(n:number,k:number)=>Math.sign(n)*Math.max(0,Math.abs(n)-k)
export function advance(q:State,dt:number,pedal:number,steer:number,brake:boolean){
 const old=q.speed,drag=.23+old*old*.0045
 const opposite=old*pedal<0,accel=pedal*(opposite?10.6:pedal>0?6.65:3.75)
 q.speed=brake?approach(old,dt*14):clamp(approach(old+accel*dt,dt*(drag+(pedal?0:.48))),-9,35)
 const target=steer*.50/(1+.009*old*old)
 q.angle+=(target-q.angle)*(1-Math.exp(-dt*(steer?6.7:8.7)))
 const ds=(q.speed+old)*.5*dt,dyaw=ds*Math.tan(q.angle)/3.105
 const next=q.yaw+dyaw,mid=q.yaw+dyaw*.5
 const x=q.x-ds*Math.cos(mid)+1.4675*(Math.cos(q.yaw)-Math.cos(next))
 const z=q.z+ds*Math.sin(mid)+1.4675*(Math.sin(next)-Math.sin(q.yaw))
 const over=Math.abs(distanceToTrack(x,z))-(course.width/2-1.32)
 q.hit=over>0
 if(q.hit){
  // Keep the centre within the shoulder. Deflect gently along the barrier.
  const u=x-clamp(x,-course.straight,course.straight),v=z-course.radius
  const len=Math.hypot(u,v)||1,nx=u/len,nz=v/len
  const h=Math.sign(distanceToTrack(x,z))
  q.x=x-nx*h*(over+.015);q.z=z-nz*h*(over+.015)
  const a=Math.atan2(nx,nz),t=Math.cos(next-a)<0?a+Math.PI:a
  const delta=Math.atan2(Math.sin(t-next),Math.cos(t-next))
  q.yaw=next+delta*.55;q.speed*=.63
 }else{q.x=x;q.z=z;q.yaw=next}
 q.signed+=ds;q.metres+=Math.abs(ds)
 const input=.0045*Math.sin(q.signed*1.42)+.012*Math.exp(-Math.pow((q.metres%28-9)/.58,2))
 q.vh+=dt*(119*(input-q.heave)-14.8*q.vh);q.heave+=q.vh*dt
 q.pitch+=(-clamp((q.speed-old)/dt,-11,7)*.00188-q.pitch)*(1-Math.exp(-dt*6.4))
 q.roll+=(clamp(-q.angle*q.speed*q.speed*.00125,-.053,.053)-q.roll)*(1-Math.exp(-dt*6.5))
}

