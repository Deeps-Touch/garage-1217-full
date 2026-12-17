import {BufferAttribute,DynamicDrawUsage,Matrix4,Mesh,Object3D,Vector3} from 'three'
// Work in each door's rest frame so the regulator also works while the door opens.
// Store the lower and upper boundaries from the actual GLB. The mobile LOD can
// have a different vertex order and fewer samples than the authoring surface.
export function regulator(joint:Object3D,front:boolean){
 const x0=front?-1.015:.054,x1=front?.054:1.14,dx0=front?0:.074,dx1=front?.074:-.207
 const pivot=front?-1.073:.064,Y=front?1.19:1.225
 const belt=(x:number)=>x<.12?1.185+(x+1.09)*.039/1.21:1.224+(x-.12)*.056/1.22
 const cells:{mesh:Mesh,m:Matrix4,pts:Vector3[]}[]=[],edges:Vector3[]=[]
 const sign=joint.name.endsWith('L')?1:-1
 joint.traverse(o=>{
  if(!(o instanceof Mesh))return
  let node:Object3D|null=o
  const m=new Matrix4()
  while(node&&node!==joint){node.updateMatrix();m.premultiply(node.matrix);node=node.parent}
  const a=o.geometry.getAttribute('position')
  const pts=Array.from({length:a.count},(_,i)=>new Vector3().fromBufferAttribute(a,i).applyMatrix4(m))
  for(const p of pts)if(Math.abs(p.y+Y-belt(p.x+pivot))<.006)edges.push(p)
  cells.push({mesh:o,m,pts})
 })
 edges.sort((a,b)=>a.x-b.x)
 const stop=edges.filter((v,i)=>!i||v.x-edges[i-1].x>.0001)
 function track(x:number){
  const j=stop.findIndex(v=>v.x>=x)
  if(j<0)return stop[stop.length-1].clone()
  if(!j)return stop[0].clone()
  const a=stop[j-1],b=stop[j];return a.clone().lerp(b,(x-a.x)/(b.x-a.x))
 }
 if(stop.length<2)return (v:number)=>{joint.scale.y=1-.998*v;joint.visible=v<.999}
 const rail=cells.find(({mesh})=>/Window_edge/.test(mesh.name))?.pts||[]
 function roof(x:number){
  const near=rail.filter(p=>Math.abs(p.x-x)<.03)
  return near.length?near.reduce((s,p)=>s+p.y,0)/near.length:1.703-Y
 }
 const steps=cells.map(({mesh,m,pts})=>{
  const inv=m.clone().invert(),geo=mesh.geometry,original=geo.getAttribute('position')
  const initial=pts.map((_,i)=>new Vector3().fromBufferAttribute(original,i))
  // Keep the lower portion of the pane fixed. Only its exposed upper edge follows the guide.
  const paths=pts.map(p=>{
   const x=p.x+pivot,h=Math.max(0,p.y+Y-belt(x)),t=Math.min(1,h/Math.max(.052,roof(p.x)+Y-belt(x)))
   const u=Math.max(0,Math.min(1,(x-x0-dx0*t)/(x1-x0+(dx1-dx0)*t)))
   const base=track(x0+u*(x1-x0)-pivot),len=Math.max(.001,p.y-base.y)
   const travel=Math.max(.02,roof(x0+dx0+u*(x1-x0+dx1-dx0)-pivot)-base.y+.0035)
   return {base:base.applyMatrix4(inv),len,travel}
  })
  const out=new BufferAttribute(new Float32Array(pts.length*3),3).setUsage(DynamicDrawUsage)
  const v=new Vector3()
  // Separate dynamic positions from compressed interleaved normals and UVs.
  mesh.geometry=geo.clone()
  mesh.geometry.setAttribute('position',out)
  const seal=/Window_edge/.test(mesh.name)
  return (f:number)=>{
   const slide=.516*f
   for(let j=0;j<paths.length;j++){
    const {base,len,travel}=paths[j]
    let s=seal?slide/len:Math.max(0,(len-(travel-slide))/len)
    if(!seal&&slide<.01)s*=slide/.01
    if(f===0)s=0
    v.copy(initial[j]).lerp(base,Math.min(1,s))
    if(s>0&&s<1&&!seal)v.z+=sign*.003*s*(1-s)
    out.setXYZ(j,v.x,v.y,v.z)
   }
   out.needsUpdate=true
   mesh.geometry.computeBoundingSphere();mesh.geometry.computeBoundingBox()
  }
 })
 let prev=-1
 return (f:number)=>{
  if(prev===f)return
  prev=f;joint.visible=f<.999
  joint.scale.y=joint.visible?1:.002
  for(const step of steps)step(f)
 }
}

