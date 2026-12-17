// Front and rear hardpoints are in metres. Limit compound dive and roll by
// the measured compression envelope before it can reach a wheel opening.
export const corners=['FL','FR','RL','RR'] as const
export function chassis(heave:number,pitch:number,roll:number){
 let max=0
 const travel=corners.map(id=>{
  const x=id[0]==='F'?-1.6375:1.4675
  const z=(id[1]==='L'?1:-1)*(id[0]==='F'?.8625:.864)
  const t=heave+x*Math.sin(pitch)-z*Math.sin(roll)
  max=Math.max(max,Math.abs(t))
  return t
 })
 const k=max>.035?.035/max:1
 return {heave:heave*k,roll:roll*k,pitch:pitch*k,travel:travel.map(v=>v*k)}
}
