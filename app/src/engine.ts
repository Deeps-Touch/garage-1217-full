import * as T from 'three'
import {systems,type Controls} from './systems'
import {cabin} from './config/assets'
import {route} from './route'
import {cockpit} from './cockpit'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {vrTour} from './vrRig'
import {panelAt} from './panelPick'
import {chassis,corners} from './suspension'
import type {Corner} from './systems'
import {parked,advance} from './drive'
import {buildWorld} from './world'
import {asset,assets,views,liveries,paints as factoryPaints,type Livery,type Mode} from './config/assets'
import {scenes,type ScenePreset} from './config/scenes'

type Notify=(msg:string)=>void
const V=T.Vector3, clamp=T.MathUtils.clamp
function canvasMap(w:number,h:number,fn:(c:CanvasRenderingContext2D)=>void){
 const e=document.createElement('canvas');e.width=w;e.height=h;fn(e.getContext('2d')!)
 const t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;return t
}
function contact(){
 const map=canvasMap(1024,512,c=>{
  for(const [x,y,w,h,b,a] of [[512,256,794,291,56,.55],[512,256,731,232,19,.48],[512,256,634,245,32,.42]]){
   c.filter='blur('+b+'px)';c.fillStyle='rgba(11,14,19,'+a+')';c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,77);c.fill()
  }
  for(const x of [251,746])for(const y of [118,394]){
   c.filter='blur(7px)';c.fillStyle='rgba(5,7,11,0.93)';c.beginPath();c.ellipse(x,y,57,24,0,0,Math.PI*2);c.fill()
  }
 })
 const shadow=new T.Mesh(new T.PlaneGeometry(6.4,3.2),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=.009;return shadow
}
export function createViewer(el:HTMLDivElement,notify:Notify,onError:Notify,speed:(n:number)=>void,cycleMedia:()=>void,togglePanel:(id:Corner|'bonnet'|'hatch')=>void,start:{idx:number,env:number,angle:string,color:number}){
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'})
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.xr.enabled=true
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 { renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true }
 const canvas=renderer.domElement;canvas.setAttribute('aria-label','华境 S 三维交互视窗');canvas.tabIndex=0;el.append(canvas)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.018,1250),rig=new T.Group(),vehicle=new T.Group()
 const lens=camera.clone();scene.add(rig,vehicle);rig.add(lens)
 const controls=new OrbitControls(camera,canvas)
 controls.enableDamping=true;controls.dampingFactor=.099;controls.minDistance=1.6;controls.maxDistance=22;controls.maxPolarAngle=Math.PI*.493;controls.zoomSpeed=.79
 const fill=new T.HemisphereLight(0xfffaf7,0xadb8cb,.81),key=new T.DirectionalLight(),rim=new T.DirectionalLight()
 key.position.set(-3,5,2.8);rim.position.set(1.5,3,-4);scene.add(fill,key,rim)
 key.castShadow=true;key.shadow.mapSize.setScalar(innerWidth<760?1024:2048)
 Object.assign(key.shadow.camera,{near:.18,far:22,left:-4.56,right:4.56,top:4.56,bottom:-4.56})
 key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.004;key.shadow.bias=-.00022;key.shadow.radius=2
 scene.add(key.target)
 const bg=canvasMap(8,1024,c=>{const g=c.createLinearGradient(0,0,0,1024)
 for(const [p,col] of [[0,'#f7f8fa'],[.41,'#e6e9ec'],[.58,'#d5dade'],[.76,'#edf0f2'],[1,'#f7f8f9']] as const)g.addColorStop(p,col)
 c.fillStyle=g;c.fillRect(0,0,8,1024)})
 scene.background=bg
 const shadow=contact();vehicle.add(shadow)
 const trackmap=route(el)
 const fronts=[-1,1].map(k=>{
  const t=new T.SpotLight(0xe1eeff,0,42,Math.PI*.143,.72,1.4)
  t.position.set(-2.598,.932,.78*k);t.target.position.set(-15,-1.07,k*1.97)
  vehicle.add(t,t.target);return t
 })
 const tail=new T.PointLight(0xff0b12,0,3.15,1.8);tail.position.set(2.77,.45,0);vehicle.add(tail)
 let zoom=false,zoomAmount=1,baseFov=30,startX=0,startY=0
 const raycaster=new T.Raycaster()
 const compact=innerWidth<760||renderer.capabilities.maxTextureSize<4096
 let windows=true
 function windowArt(){
  for(const o of Object.values(byName))if(o.name.startsWith('Vinyl_'))o.visible=windows&&!['BASE','V00','Grid','Alloy'].includes(current.id)&&!!current.map
 }
 let world:ReturnType<typeof buildWorld>|undefined,q=parked(),sampleAt=0,refresh=true
 const probeRT=new T.WebGLCubeRenderTarget(innerWidth<740?96:192,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
 const probe=new T.CubeCamera(.18,1000,probeRT)
 let dash:ReturnType<typeof cockpit>|undefined
 let env:T.DataTexture|undefined,dead=false,envID=0,paintID=0
 let mode:Mode='orbit',view='front',auto=false,model:T.Group|undefined,down=false,turn=0,velocity=0,spin=0,travel=0,custom=1,spinLight=0
 let preset=scenes[start.env],current=liveries[start.idx],tint=current.id==='BASE'?factoryPaints[start.color][1]:current.baseColor
 let yaw=0,pitch=0,manual=0,last=0,frame=0,dirty=12
 let targetEye:T.Vector3|undefined,targetAt=new V(),lastSpeed=-1
 const pressed=new Set<string>(),maps=new Map<string,Promise<T.Texture>>(),paints=new Set<T.MeshPhysicalMaterial>(),byName:Record<string,T.Object3D>={}
 const parts=systems(vehicle,fronts,tail,byName)
 const inspection={value:0}
 const awake=()=>{dirty=15};controls.addEventListener('change',awake);controls.addEventListener('start',()=>{targetEye=undefined})
 const resize=()=>{
  const {clientWidth:w,clientHeight:h}=el;if(!w||!h)return
  renderer.setPixelRatio(Math.min(devicePixelRatio,w<720?1.55:1.9));renderer.setSize(w,h,false);camera.aspect=w/h
  camera.fov=mode==='walk'?66:view==='driver'?73:cabin(view)?78:view==='chase'?53:T.MathUtils.radToDeg(2*Math.atan(Math.max(.182,.329/camera.aspect)))
  baseFov=camera.fov;camera.updateProjectionMatrix();lens.copy(camera,false);awake()
 }
 const ro=new ResizeObserver(resize);ro.observe(el)
 function rebuild(){
  renderer.shadowMap.needsUpdate=true
  world?.dispose();world=buildWorld(scene,preset.id,mode==='ride',()=>{refresh=true;awake()})
  scene.background=preset.id==='studio'&&mode!=='ride'?bg:(env??bg)
  scene.backgroundIntensity=preset.id==='neon'?.078:preset.sky;refresh=true;awake()
 }
 function reflect(){
  if(!world||!model||!env||renderer.xr.isPresenting)return
  world.hideMirror(true);vehicle.visible=false
  const pendingShadow=renderer.shadowMap.needsUpdate;renderer.shadowMap.needsUpdate=false
  probe.position.set(q.x,1.14,q.z)
  try{probe.update(renderer,scene)}finally{vehicle.visible=true;world.hideMirror(false);renderer.shadowMap.needsUpdate=pendingShadow}
  for(const m of paints){
   if(m.envMap!==probeRT.texture){m.envMap=probeRT.texture;m.needsUpdate=true}
   m.envMapIntensity=preset.id==='studio'?.62:preset.id==='neon'?.48:.79
  }
  parts.reflections(probeRT.texture)
  sampleAt=q.metres;refresh=false
 }
 const adjust=()=>{renderer.toneMappingExposure=preset.exposure*custom;scene.environmentRotation.y=scene.backgroundRotation.y=preset.yaw+spinLight;refresh=true;awake()}
 async function environment(p:ScenePreset){
  const req=++envID;if(model)notify('正在载入'+p.name+'光照')
  try{
   const hd=await new HDRLoader().loadAsync(asset('hdr/'+p.hdr+'.hdr'))
   if(req!==envID||dead){hd.dispose();return}
   hd.mapping=T.EquirectangularReflectionMapping
   if(env)env.dispose();env=hd;scene.environment=hd;scene.environmentIntensity=p.env
   preset=p;rebuild()
   key.color.set(p.key);key.intensity=p.power;rim.color.set(p.rim);rim.intensity=p.power*1.24;fill.intensity=['midnight','fog'].includes(p.id)?.28:p.id==='neon'?.48:.62
   adjust();if(model?.parent)notify('')
  }catch{if(req===envID)onError('环境贴图未能加载，已保留可用布光。')}
 }
 function texture(file:string){
  if(!maps.has(file))maps.set(file,new T.TextureLoader().loadAsync(file.startsWith("blob:")?file:asset(file)).then(t=>{t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());if(dead)t.dispose();return t}).catch(e=>{maps.delete(file);throw e}))
  return maps.get(file)!
 }
 async function livery(l:Livery,color=l.baseColor){
  current=l;tint=color;const req=++paintID
  try{
   const file=compact?l.map?.replace('textures/livery/','textures/mobile/'):l.map
   const map=file?await texture(file):null
   if(req!==paintID||dead)return
   windowArt()
   if(file&&maps.has(file)){const entry=maps.get(file)!;maps.delete(file);maps.set(file,entry)}
   for(const [k,v] of maps){
    if(maps.size<=(compact?2:4))break
    if(k!==file){maps.delete(k);v.then(t=>t.dispose()).catch(()=>null)}
   }
   for(const m of paints){m.color.set(color);m.map=map;m.metalness=l.metalness??.19;m.roughness=l.roughness??.245;m.needsUpdate=true}
   awake()
  }catch{onError('贴图加载失败，请检查资源地址或重试。')}
 }
 function go(id:string,instant=false){
  controls.minDistance=id==='emblem'||id==='rearMark'?.39:1.6
  zoom=false;zoomAmount=1;view=id;const p=views.find(v=>v.id===id)||views[0];auto=false;controls.autoRotate=false;controls.enabled=!cabin(id)&&mode!=='walk'
  if(cabin(id)||mode==='walk'){
   targetEye=undefined;camera.position.fromArray(cabin(id)?p.eye:[-3.95,1.59,3.12])
   if(cabin(id)){
    const d=new V().fromArray(p.at).sub(camera.position)
    yaw=Math.atan2(d.z,-d.x);pitch=Math.atan2(d.y,Math.hypot(d.x,d.z))
   }else{yaw=-2.473;pitch=-.16}
  }else{
   targetEye=new V().fromArray(p.eye);targetAt.fromArray(p.at)
   if(instant||camera.position.length()<2||camera.position.distanceTo(controls.target)<1.7){camera.position.copy(targetEye);controls.target.copy(targetAt);targetEye=undefined;controls.update()}
  }
  resize()
 }
 function setMode(m:Mode){
  const change=(mode==='ride')!==(m==='ride')
  pressed.clear();renderer.shadowMap.needsUpdate=true;mode=m;trackmap.reset(m==='ride');q=parked();vehicle.position.set(0,0,0);vehicle.rotation.y=0
  if(!renderer.xr.isPresenting){rig.position.set(0,0,0);rig.rotation.y=0}
  velocity=turn=spin=travel=manual=lastSpeed=0;speed(0);if(change&&env)rebuild()
  go(m==='ride'?'chase':'front',true);awake()
 }
 function keydown(e:KeyboardEvent){
  if(!el.offsetHeight||e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement||e.metaKey||e.altKey||e.ctrlKey)return
  if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space'].includes(e.code)&&mode!=='orbit'){e.preventDefault();pressed.add(e.code)}
 }
 function keyup(e:KeyboardEvent){pressed.delete(e.code)}
 const clear=()=>{pressed.clear();down=zoom=false;awake()}
 // Hit only the nearest visible surface. Walk the hierarchy because each panel
 // includes paint, glass, weatherstrips, trim and the inside of the door.
 function pickPanel(e:MouseEvent){
  if(!model||mode!=='orbit'||cabin(view)||renderer.xr.isPresenting||e.button!==0)return
  const b=canvas.getBoundingClientRect()
  raycaster.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),lens)
  const key=panelAt(raycaster.intersectObject(model,true))
  if(key)togglePanel(key)
 }
 canvas.addEventListener('dblclick',pickPanel)
 function begin(e:PointerEvent){
  if(!controls.enabled){
   down=true;startX=e.clientX;startY=e.clientY
   if(e.button===2)zoom=true
   canvas.setPointerCapture(e.pointerId);awake()
  }
 }
 canvas.addEventListener('contextmenu',e=>e.preventDefault())
 canvas.addEventListener('lostpointercapture',()=>{zoom=down=false;awake()})
 function drag(e:PointerEvent){if(down&&!controls.enabled){yaw-=e.movementX*.0042;pitch=clamp(pitch-e.movementY*.0042,-1.28,1.22);awake()}}
 function end(e:PointerEvent){
  if(down&&e.type==='pointerup'&&e.button===0&&Math.hypot(e.clientX-startX,e.clientY-startY)<6&&cabin(view)&&parts.state.power&&dash){
   const b=canvas.getBoundingClientRect()
   raycaster.setFromCamera(new T.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),lens)
   if(raycaster.intersectObject(dash.central).length)cycleMedia()
  }
  down=zoom=false;awake()
 }
 window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup);window.addEventListener('blur',clear)
 canvas.addEventListener('pointerdown',begin);canvas.addEventListener('pointermove',drag);canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end)
 const val=(a:string,b:string)=>Number(pressed.has(a)||pressed.has(b))
 const headset=vrTour(renderer,rig,views,()=>model,id=>{view=id;awake()},togglePanel)
 function update(time:number){
  if(renderer.xr.isPresenting)headset.update()
  const dt=Math.max(.001,Math.min(.12,(time-last)/1000))||.016;last=time
  if(dead||(!renderer.xr.isPresenting&&(!el.offsetHeight||document.hidden)))return
  const zoomGoal=zoom&&!controls.enabled?.48:1
  if(Math.abs(zoomAmount-zoomGoal)>.0001){
   zoomAmount=T.MathUtils.lerp(zoomAmount,zoomGoal,1-Math.exp(-15*dt))
   camera.fov=baseFov*zoomAmount;camera.updateProjectionMatrix();awake()
  }
  if(parts.motion(dt)){renderer.shadowMap.needsUpdate=true;awake()}
  if(parts.state.hazard||cabin(view)&&(parts.state.media==='player'&&parts.state.power||time%1000<dt*1000))awake()
  const steer=val('KeyA','ArrowLeft')-val('KeyD','ArrowRight'),forward=val('KeyW','ArrowUp')-val('KeyS','ArrowDown')
  if(targetEye){
   const t=1-Math.exp(-dt*7.7)
   const from=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target)),to=new T.Spherical().setFromVector3(targetEye.clone().sub(targetAt))
   from.theta+=Math.atan2(Math.sin(to.theta-from.theta),Math.cos(to.theta-from.theta))*t
   from.phi+=(to.phi-from.phi)*t;from.radius+=(to.radius-from.radius)*t
   controls.target.lerp(targetAt,t);camera.position.setFromSpherical(from).add(controls.target)
   if(camera.position.distanceTo(targetEye)<.004){camera.position.copy(targetEye);controls.target.copy(targetAt);targetEye=undefined}
   awake()
  }
  if(controls.enabled)controls.update()
  if(mode==='walk'){
   const a=yaw,dx=-Math.cos(a)*forward+Math.sin(a)*steer,dz=Math.sin(a)*forward+Math.cos(a)*steer
   const x=clamp(camera.position.x+dx*dt*2.55,-14,14),z=clamp(camera.position.z+dz*dt*2.55,-14,14)
   if(Math.abs(x)>2.82||Math.abs(z)>1.22){camera.position.x=x;camera.position.z=z}
  }
  if(!controls.enabled&&!renderer.xr.isPresenting){
   camera.rotation.order='YXZ';camera.rotation.set(pitch,Math.PI/2+yaw,0,'YXZ')
  }
  if(mode==='ride'){
   const steps=Math.max(1,Math.ceil(dt*120))
   for(let j=0;j<steps;j++)advance(q,dt/steps,parts.locked?0:forward,parts.state.power?steer:0,parts.locked||pressed.has('Space'))
   velocity=q.speed;travel=q.metres;spin=q.signed/.38595;turn=q.angle
   vehicle.position.set(q.x,0,q.z);vehicle.rotation.y=q.yaw
   if(!renderer.xr.isPresenting){rig.position.copy(vehicle.position);rig.rotation.y=q.yaw}
   const ch=byName.Chassis_Sprung
   const motion=chassis(q.heave,q.pitch,q.roll)
   if(ch){ch.position.y=motion.heave;ch.rotation.x=motion.roll;ch.rotation.z=motion.pitch}
   for(const [i,id] of corners.entries()){const spring=byName['Spring_'+id];if(spring)spring.scale.y=1+motion.travel[i]/.414}
   if(cabin(view)&&!renderer.xr.isPresenting)camera.position.y=(views.find(v=>v.id===view)?.eye[1]??1.45)+motion.heave
   trackmap.draw(q,dt)
   const kph=Math.round(velocity*3.6);if(kph!==lastSpeed){lastSpeed=kph;speed(kph)}
  }else{
   turn+=(manual*.49-turn)*(1-Math.exp(-10*dt));const ch=byName.Chassis_Sprung
   if(ch){ch.position.y=ch.rotation.x=ch.rotation.z=0}
   for(const id of corners){const spring=byName['Spring_'+id];if(spring)spring.scale.y=1}
  }
  for(const id of ['FL','FR','RL','RR']){
   if(byName['Wheel_'+id])byName['Wheel_'+id].rotation.z=spin
   if(id[0]==='F'&&byName['Steer_'+id])byName['Steer_'+id].rotation.y=turn
  }
  if(byName.SteeringWheel)byName.SteeringWheel.rotation.set(turn*5.9,0,.215,'ZXY')
  if(!(dirty>0||auto||parts.state.media==='player'&&parts.state.power&&cabin(view)||mode!=='orbit'||Math.abs(manual*.49-turn)>.001||renderer.xr.isPresenting))return
  const braking=mode==='ride'&&(pressed.has('Space')||forward*q.speed<0)
  key.position.set(q.x-3,5,q.z+2.8);key.target.position.set(q.x,.65,q.z)
  rim.position.set(q.x+1.5,3,q.z-4);rim.target=key.target
  if(mode==='ride'&&Math.abs(q.speed)>.003||Math.abs(manual*.49-turn)>.001)renderer.shadowMap.needsUpdate=true
  parts.lamps(time,preset.id,cabin(view),braking)
  if(refresh||q.metres-sampleAt>(innerWidth<740?45:22))reflect()
  world?.hideMirror(cabin(view)||renderer.xr.isPresenting)
  if(cabin(view)||frame%10===0||dirty>12){
   dash?.display(mode==='ride'?Math.round(Math.abs(velocity)*3.6):0,travel,current.id==='Custom'?'自选涂装':current.name,preset.name,preset.hdr,parts.state,q,parts.blink)
  }
  vehicle.updateMatrixWorld(true);dash?.mirror(renderer,scene,vehicle,view)
  dirty--;frame++;if(!renderer.xr.isPresenting)lens.copy(camera,false);renderer.render(scene,lens)
 }
 go(start.angle,true);environment(preset)
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
 loader.load(asset(compact?assets.mobileModel:assets.model),async g=>{
  if(dead)return
  model=g.scene;const physical=new T.MeshPhysicalMaterial({color:0xffffff,roughness:.24,metalness:.2,clearcoat:1,clearcoatRoughness:.178,side:T.DoubleSide})
  // Inspection stripes follow the reflected view vector. This leaves the
  // underlying paint, UVs and roughness untouched when the overlay is off.
  physical.onBeforeCompile=shader=>{
   shader.uniforms.uInspection=inspection
   shader.fragmentShader='uniform float uInspection;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    if(uInspection>0.5){
     vec3 r=reflect(-normalize(vViewPosition),normal);
     float stripe=dot(r,normalize(vec3(.33,.95,.21)))*71.;
     float stripeWidth=max(.015,fwidth(stripe)*.47);
     float light=smoothstep(-stripeWidth,stripeWidth,sin(stripe)-.38);
     outgoingLight=mix(vec3(.014,.023,.041),vec3(2.4,2.58,2.87),light);
    }
    #include <opaque_fragment>`)
  }
  model.traverse(o=>{
   byName[o.name]=o
   if(!(o instanceof T.Mesh))return
   const m=o.material as T.MeshStandardMaterial
   parts.bind(o,m)
   if(!/glass|Windscreen|glazing|Cockpit LCD|Optical housing|Bright aluminium badge/i.test(m.name)){o.castShadow=true;o.receiveShadow=true}
   if(/Ivory Nappa|Parchment|Perforated|Warm stone|Pale ash|Instrument panel|Headlining/.test(m.name)){m.envMapIntensity=.36;m.roughness=Math.max(m.roughness,.51)}
   if(assets.materialNames.includes(m.name)||assets.meshPattern.test(o.name)||assets.meshNames.includes(o.name)){o.material=physical;paints.add(physical)}

   else if(/Obsidian|Optical housing/.test(m.name)){m.roughness=.285;m.envMapIntensity=.32}else if(m.name==='Daylight LED'||m.name==='Ruby LED'){m.emissiveIntensity=1.65}
  })
  const missing=['Door_FL','Door_FR','Door_RL','Door_RR','Glass_FL','Glass_FR','Glass_RL','Glass_RR','Shade','Hatch','Bonnet'].filter(k=>!byName[k])
  if(missing.length){onError('车辆组件版本不匹配，请点此重载最新车模。');return}
  if(byName.Cabin)dash=cockpit(byName.Cabin,byName)
  await livery(current,tint);vehicle.add(model);renderer.shadowMap.needsUpdate=true;refresh=true;awake();notify('')
  if(!paints.size)onError('模型已加载，但配置中未匹配到车漆。')
  const pending=liveries.filter(l=>l.map&&l.id!=='Grid'&&l.id!==current.id)
  if(!compact&&navigator.hardwareConcurrency>=6)for(const l of pending.slice(0,2)){if(dead||maps.size>=3)break;await texture(l.map!).catch(()=>null)}
 },e=>notify(e.total?'模型加载中  '+Math.min(99,Math.round(e.loaded/e.total*100))+'%':'正在载入华境 S'),()=>onError('车辆加载失败，请检查网络或模型文件。'))
 renderer.setAnimationLoop(update)
 let activeURL=''
 return {environment,livery,go,setMode,inspect:(v:boolean)=>{inspection.value=+v;awake()},
  controls:(s:Controls)=>{parts.set(s);awake()},
  vinyl:(enabled:boolean)=>{windows=enabled;windowArt();awake()},
  preview:async(file:File)=>{
   if(activeURL){const old=activeURL;maps.get(old)?.then(t=>t.dispose()).catch(()=>null);maps.delete(old);URL.revokeObjectURL(old)}
   activeURL=URL.createObjectURL(file);await livery({...liveries[0],id:'Custom',map:activeURL})
  },
  rotate:(v:boolean)=>{controls.autoRotate=auto=v;controls.autoRotateSpeed=1.22;awake()},
  setLight:(n:number,r:number)=>{custom=n;spinLight=r;adjust()},
  steer:(v:number)=>{manual=v;awake()},
  hold:(k:string,on:boolean)=>{if(on)pressed.add(k);else pressed.delete(k)},
  save:()=>{if(!renderer.xr.isPresenting)lens.copy(camera,false);renderer.render(scene,lens);canvas.toBlob(blob=>{if(!blob)return;const link=document.createElement('a');link.href=URL.createObjectURL(blob);link.download='HuajingS-'+current.id+'-'+preset.id+'-'+view+'.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),5000)})},
  vr:async()=>{
   if(!navigator.xr||!await navigator.xr.isSessionSupported('immersive-vr'))throw Error('当前浏览器没有检测到 WebXR 头显。')
   const home=view,restore=mode,rotated=auto
   const session=await navigator.xr.requestSession('immersive-vr')
   setMode('orbit');controls.enabled=false;headset.begin(home)
   session.addEventListener('end',()=>{headset.end();if(!dead){setMode(restore);go(home,true);controls.autoRotate=auto=rotated;awake()}},{once:true})
   try{await renderer.xr.setSession(session)}catch(e){await session.end().catch(()=>{});throw e}
  },
  destroy:()=>{headset.dispose();canvas.removeEventListener('dblclick',pickPanel);trackmap.dispose();world?.dispose();probeRT.dispose();dash?.dispose();if(activeURL)URL.revokeObjectURL(activeURL);dead=true;ro.disconnect();renderer.setAnimationLoop(null);controls.dispose()
   window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup);window.removeEventListener('blur',clear)
   scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}});maps.forEach(t=>t.then(m=>m.dispose()).catch(()=>null));bg.dispose();env?.dispose();key.shadow.dispose();renderer.dispose();canvas.remove()}
 }
}
export type Viewer=ReturnType<typeof createViewer>

