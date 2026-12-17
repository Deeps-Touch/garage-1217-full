import * as T from 'three'
import type {Controls} from './systems'
import type {State} from './drive'
import {asset} from './config/assets'
// Dash and rear camera are separate from the UV for the outer shell.
export function cockpit(parent:T.Object3D,parts:Record<string,T.Object3D>){
 function pane(tex:T.Texture,x:number,y:number,z:number,w:number,h:number){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,toneMapped:false}))
  mesh.position.set(x,y,z);mesh.rotation.y=Math.PI/2;parent.add(mesh);return mesh
 }
 function lcd(w:number,h:number){
  const c=document.createElement('canvas');c.width=w;c.height=h
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  const ctx=c.getContext('2d')!;return {tex,ctx}
 }
 const a=lcd(768,320),b=lcd(1024,550)
 pane(a.tex,-.736,1.162,.435,.28,.116)
 const central=pane(b.tex,-.736,1.135,-.041,.411,.222)
 const rear=new T.WebGLRenderTarget(448,132,{depthBuffer:true})
 rear.texture.colorSpace=T.SRGBColorSpace;rear.texture.repeat.x=-1;rear.texture.offset.x=1
 const screen=pane(rear.texture,-.467,1.467,0,.227,.064)
 const camera=new T.PerspectiveCamera(21,448/132,.04,255)
 // Curved display surfaces sit on the two moving mirror carriers. Capture
 // only one rear direction per update, leaving the other two cached.
 const sides=[1,-1].map(sign=>{
  const door=parts[sign>0?'Door_FL':'Door_FR']
  const rt=new T.WebGLRenderTarget(288,168,{depthBuffer:true})
  rt.texture.colorSpace=T.SRGBColorSpace
  const geo=new T.BufferGeometry(),v:number[]=[],uv:number[]=[],faces:number[]=[]
  const rings=6,n=40
  for(let i=0;i<=rings;i++)for(let j=0;j<n;j++){
   const u=i/rings*Math.cos(2*Math.PI*j/n),w=i/rings*Math.sin(2*Math.PI*j/n)
   const p=door.worldToLocal(new T.Vector3(-.834+.023*Math.sqrt(Math.max(0,1-.912*(u*u+w*w))),1.231+.053*w,sign*1.047+.091*u))
   v.push(p.x,p.y,p.z);uv.push(.5+u*.5,.5+w*.5)
   if(i){const k=i*n+j,l=i*n+(j+1)%n;faces.push(k-n,k,l,l,l-n,k-n)}
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(faces)
  const glass=new T.Mesh(geo,new T.MeshBasicMaterial({map:rt.texture,side:T.DoubleSide,toneMapped:false,color:0xdce7ee}))
  door.add(glass);glass.visible=false
  return {glass,door,rt,eye:new T.PerspectiveCamera(29,288/168,.032,295),
    from:door.worldToLocal(new T.Vector3(-.792,1.231,sign*1.047)),toward:door.worldToLocal(new T.Vector3(6,.766,sign*2.952))}
 })
 const roadTrip=new Image();roadTrip.crossOrigin='anonymous'
 const clip=document.createElement('video');clip.crossOrigin='anonymous';clip.muted=true;clip.loop=true;clip.playsInline=true;clip.preload='none'
 const movie=new T.VideoTexture(clip);movie.colorSpace=T.SRGBColorSpace
 let powered=true,last='',media='home',px=0,pz=0,heading=0
 let kph=-1,dist=-1,place='',plate='',lastTime='',prevView='',tick=0
 function display(k:number,m:number,name:string,scene:string,hdr:string,state:Controls,car:State,blink:boolean){
  const clipURL=asset('film/'+(name==='群青回响'?'cobalt':name==='绯红序曲'?'crimson':'finale')+'.mp4')
  const entering=state.power!==powered||media!==state.media||(state.power&&state.media==='player'&&clip.getAttribute('src')!==clipURL)
  if(entering){
   powered=state.power;media=state.media
   if(powered&&media==='player'){
    if(clip.getAttribute('src')!==clipURL)clip.src=clipURL
    clip.play().catch(()=>{});central.material.map=movie
   }else{clip.pause();central.material.map=b.tex}
   kph=-1;dist=-1
   if(!powered){
    for(const p of [a,b]){p.ctx.fillStyle='#05080c';p.ctx.fillRect(0,0,p.ctx.canvas.width,p.ctx.canvas.height);p.tex.needsUpdate=true}
   }
  }
  if(!powered)return
  px=car.x;pz=car.z;heading=car.yaw
  const status=[state.lights,blink,car.speed<0,state.cabin].join(',')
  if(k!==kph||last!==status){
   last=status
   kph=k;const c=a.ctx;c.fillStyle='#091626';c.fillRect(0,0,768,320)
   c.lineCap='round';c.lineWidth=13
   for(const [col,d] of [['#1d394b',1],['#91e1ff',k/100]] as const){
    c.beginPath();c.strokeStyle=col;c.arc(170,165,116,.69*Math.PI,(.69+1.62*d)*Math.PI);c.stroke()
   }
   c.textAlign='center';c.fillStyle='#fff';c.font='600 116px Arial';c.fillText(String(k),390,212)
   c.font='26px Arial';c.fillStyle='#c3dfea';c.fillText('km/h',390,261)
   c.strokeStyle='#91a9ba';c.lineWidth=4
   for(const dir of [-1,1]){c.beginPath();c.moveTo(170+dir*35,75);c.lineTo(170+dir*111,298);c.stroke()}
   c.fillStyle='#d7e5ec';c.beginPath();c.roundRect(139,165,62,107,21);c.fill()
   c.fillStyle='#365970';c.fillRect(145,189,50,31);c.fillRect(145,241,50,16)
   c.fillStyle='#a9efcd';c.font='600 67px Arial';c.fillText(k?(car.speed<0?'R':'D'):'P',624,171)
   c.font='600 26px Arial';c.fillText('HYBRID',624,222);c.fillStyle=state.lights==='high'?'#64a5ff':'#9af1b3';c.font='24px Arial'
   c.fillText(({off:'OFF',auto:'AUTO',low:'近光',high:'远光'})[state.lights],623,277)
   if(blink){c.fillStyle='#ffac3f';c.font='43px Arial';c.fillText('◀      ▶',389,63)}
   a.tex.needsUpdate=true
  }
  const time=new Date().toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit'}),km=Math.floor(m/10)
  if(km===dist&&name===plate&&scene===place&&time===lastTime&&!(media==='map'&&k>0))return
  dist=km;plate=name;lastTime=time
  if(place!==scene){place=scene;roadTrip.onload=()=>paint();roadTrip.src=asset('hdr/'+hdr+'.webp')}
  paint()
 }
 function paint(){
  if(!powered||media==='player')return
  const c=b.ctx;c.fillStyle='#0d2030';c.fillRect(0,0,1024,550)
  if(media==='map'){
   c.save();c.strokeStyle='#243748';c.lineWidth=2
   for(let i=0;i<1024;i+=57){c.beginPath();c.moveTo(i,0);c.lineTo(i,550);c.stroke();c.beginPath();c.moveTo(0,i);c.lineTo(1024,i);c.stroke()}
   c.translate(512,256);c.scale(-1.94,1.94)
   for(const [line,col] of [[22,'#345166'],[6,'#92e6cf']] as const){
    c.lineWidth=line;c.strokeStyle=col;c.beginPath();c.roundRect(-219,-57,438,114,57);c.stroke()
   }
   c.translate(px,pz-57);c.rotate(-heading);c.beginPath();c.moveTo(-19,0);c.lineTo(9,-10);c.lineTo(5,0);c.lineTo(9,10);c.closePath()
   c.fillStyle='#ffb762';c.fill();c.restore()
   c.fillStyle='white';c.textAlign='left';c.font='600 36px Arial';c.fillText(place+'  /  环道导览',45,69)
   c.fillText(lastTime,853,69);c.font='31px Arial';c.fillText((dist/100).toFixed(2)+' km',48,502);c.fillText('点击切换影像',766,502);b.tex.needsUpdate=true;return
  }
  if(roadTrip.naturalWidth)c.drawImage(roadTrip,116,0,350,110,0,0,1024,456)
  const g=c.createLinearGradient(0,0,0,490)
  g.addColorStop(0,'#0715269c');g.addColorStop(.29,'#0b213124');g.addColorStop(.96,'#08182c')
  c.fillStyle=g;c.fillRect(0,0,1024,550)
  c.textAlign='left';c.fillStyle='white';c.font='600 36px Arial';c.fillText(lastTime,44,65)
  c.font='29px Arial';c.fillText('HUAJING   /   S',745,63)
  c.font='600 70px "Microsoft YaHei", sans-serif';c.fillText(plate,45,330,650)
  c.font='34px "Microsoft YaHei", sans-serif';c.fillStyle='#d1efff';c.fillText(place+'   ·   '+(dist/100).toFixed(2)+' km',48,399)
  c.fillStyle='#ffffff40';c.fillRect(45,447,926,2)
  c.font='32px Arial';c.fillStyle='#cde8f6';c.fillText('22.0°',48,512);c.fillText('AUTO',450,512);c.fillText('22.0°',875,512)
  b.tex.needsUpdate=true
 }
 return {display,central,mirror(renderer:T.WebGLRenderer,scene:T.Scene,car:T.Group,view:string){
  screen.visible=['driver','passenger','middle','middleR','third','thirdR'].includes(view)&&!renderer.xr.isPresenting
  const sideView=screen.visible&&(view==='driver'||view==='passenger')
  for(const side of sides)side.glass.visible=sideView
  if(!screen.visible){prevView='';return}
  if(prevView!==view)tick=0
  const slot=tick++%(sideView?6:4)
  if(slot>0&&(!sideView||slot%2===1))return
  prevView=view;camera.position.set(2.69,1.43,0).applyMatrix4(car.matrixWorld)
  camera.rotation.set(-.09,-Math.PI/2+car.rotation.y,0,'YXZ')
  const restore=renderer.getRenderTarget()
  const refresh=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false
  screen.visible=false
  for(const side of sides)side.glass.visible=false
  try{
   if(!slot){renderer.setRenderTarget(rear);renderer.render(scene,camera)}
   else{
    const {rt,eye,from,toward,door}=sides[slot/2-1]
    eye.position.copy(from).applyMatrix4(door.matrixWorld)
    eye.lookAt(toward.clone().applyMatrix4(door.matrixWorld))
    renderer.setRenderTarget(rt);renderer.render(scene,eye)
   }
  }finally{
   renderer.setRenderTarget(restore);renderer.shadowMap.needsUpdate=refresh;screen.visible=true
   for(const side of sides)side.glass.visible=sideView
  }
 },dispose(){for(const side of sides)side.rt.dispose();clip.pause();clip.removeAttribute('src');clip.load();movie.dispose();roadTrip.onload=null;rear.dispose();a.tex.dispose();b.tex.dispose()}}
}
