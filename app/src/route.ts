import type {State} from './drive'
/** Display track orientation, route distance and a lap only after all four gates. */
export function route(el:HTMLElement){
 const map=document.createElement('canvas');map.width=510;map.height=218;map.className='trackmap'
 const c=map.getContext('2d')!;map.hidden=true;el.append(map)
 let gate=0,lap=0,prev=0,best=Infinity,time=0
 return {reset(enabled:boolean){map.hidden=!enabled;gate=lap=prev=time=0;best=Infinity},
  draw(q:State,dt:number){
   if(map.hidden)return
   if(q.metres>.1)time+=dt
   if(q.speed>0){
    if(gate===0&&q.x<-193)gate++
    else if(gate===1&&q.z>99&&q.x>0)gate++
    else if(gate===2&&q.x>194)gate++
    else if(gate===3&&q.z<9&&q.x<=0&&prev>0){
     gate=0;lap++;best=Math.min(best,time);time=0
    }
   }
   prev=q.x
   c.clearRect(0,0,510,218);c.fillStyle='rgba(12,18,29,.77)'
   c.beginPath();c.roundRect(0,0,510,218,30);c.fill()
   c.beginPath();c.roundRect(36,27,438,114,57)
   c.strokeStyle='#eef2ff55';c.lineWidth=19;c.stroke();c.strokeStyle='#ffffffbf';c.lineWidth=2;c.setLineDash([10,8]);c.stroke();c.setLineDash([])
   c.fillStyle='white';c.fillRect(253,126,4,29)
   c.save();c.translate(255+q.x,141-q.z);c.rotate(q.yaw)
   c.beginPath();c.moveTo(-17,0);c.lineTo(14,12);c.lineTo(8,0);c.lineTo(14,-12);c.closePath()
   c.lineWidth=3;c.strokeStyle='white';c.stroke();c.fillStyle=q.hit?'#ffb82c':'#ec2047';c.fill();c.restore()
   c.textAlign='center';c.font='bold 27px Arial';c.fillStyle='white'
   c.fillText('LAP  '+String(lap+1).padStart(2,'0')+'    '+time.toFixed(1)+' s',255,94)
   c.font='23px Arial';c.fillStyle='#e5eafb';c.textAlign='left';c.fillText((q.metres/1000).toFixed(2)+' km',34,195)
   c.textAlign='right';c.fillText(isFinite(best)?'BEST   '+best.toFixed(1)+' s':'01   /   1.006 km',477,195)
  },dispose(){map.remove()}}
}
