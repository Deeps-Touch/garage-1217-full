import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {eveningSky,river} from './river'
import {course} from './drive'
import {asset} from './config/assets'
const pi=Math.PI, V=T.Vector3
type Vec=[number,number,number]
function random(seed:number){return()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}}
function bitmap(n:number,draw:(c:CanvasRenderingContext2D,n:number)=>void,color=true){
 const el=document.createElement('canvas');el.width=el.height=n;draw(el.getContext('2d')!,n)
 const t=new T.CanvasTexture(el);if(color)t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
function asphalt(studio:boolean,wet:boolean){
 const rand=random(311);const n=512
 const tex=bitmap(n,(c,n)=>{
  const b=c.createImageData(n,n)
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=(y*n+x)*4,a=studio?188+rand()*7:(wet?39:69)+(rand()-.5)*43+4*Math.sin(x*.21+y*.06)
   b.data.set([a,a+1,a+4,255],i)
  }
  c.putImageData(b,0,0)
  c.fillStyle=studio?'#53586820':'#181b1f24';c.fillRect(0,0,n,1.15);c.fillRect(0,0,1.15,n)
  if(!studio)for(let i=0;i<210;i++){c.fillStyle=i%2?'#02021116':'#ffffff10';c.fillRect(rand()*n,rand()*n,rand()*36,rand()*2)}
 })
 const normal=bitmap(n,(c,n)=>{
  const b=c.createImageData(n,n)
  for(let i=0;i<n*n*4;i+=4){b.data[i]=128+70*(rand()-.5);b.data[i+1]=128+70*(rand()-.5);b.data[i+2]=252;b.data[i+3]=255}
  c.putImageData(b,0,0)
 },false)
 const k=studio?.016:wet?.19:.46
 return new T.MeshStandardMaterial({map:tex,normalMap:normal,normalScale:new T.Vector2(k,k),roughness:studio?.36:wet?.39:.71,metalness:studio?.09:wet?.22:.04,envMapIntensity:studio?.52:.31})
}
function office(seed:number,night:boolean,neon:boolean){
 const rand=random(seed)
 const map=bitmap(512,(c,n)=>{
  c.fillStyle=night?'#080f20':'#374454';c.fillRect(0,0,n,n)
  for(let y=0;y<32;y++)for(let x=0;x<12;x++){
   const a=rand(),w=n/12
   c.fillStyle=night?a>.705?(a>.92?'#ffcf8a':neon?(a>.82?'#97dfff':'#ae9adb'):'#b3c5d3'):a>.39?'#192640':'#11192e':a>.34?'#7c97a7':'#465669'
   c.fillRect(1+x*w,y*16+2,w-3,10)
   c.fillStyle='#090f2288';c.fillRect(1+x*w+12,y*16+2,1,11);c.fillRect(1+x*w+26,y*16+2,1,11)
  }
 })
 return new T.MeshStandardMaterial({map,emissiveMap:map,emissive:night?0xffffff:0x38302c,emissiveIntensity:night?1.66:.23,metalness:.48,roughness:.31,envMapIntensity:.25})
}
type Material=T.Material
export function buildWorld(scene:T.Scene,id:string,driving:boolean,ready:()=>void){
 const night=['bund','midnight','neon','fog'].includes(id),neon=id==='neon',beach=id==='beach',studio=id==='studio'&&!driving
 const wet=night||id==='dusk'||studio,rand=random(943),root=new T.Group();root.name='Built environment '+id
 const boxes=new Map<Material,T.Matrix4[]>(),mats=new Set<Material>(),geo=new Set<T.BufferGeometry>()
 const textures=new Set<T.Texture>()
 let disposed=false
 // Keep generated grain when any of the measured PBR channels is unavailable.
 const finish=(mat:T.MeshStandardMaterial,id:string,repeat=1)=>{
  const files=['diff','nor_gl','rough'].map(p=>new T.TextureLoader().loadAsync(asset('textures/pbr/'+id+'_'+p+'.webp')))
  Promise.allSettled(files).then(results=>{
   for(const x of results)if(x.status==='fulfilled'){
    if(disposed){x.value.dispose();continue}
    textures.add(x.value);x.value.wrapS=x.value.wrapT=T.RepeatWrapping
    x.value.repeat.set(repeat,repeat);x.value.anisotropy=4
   }
   if(disposed||results.some(x=>x.status==='rejected'))return
   for(const x of [mat.map,mat.normalMap])if(x)textures.add(x)
   const [albedo,normals,roughness]=results.map(x=>(x as PromiseFulfilledResult<T.Texture>).value)
   albedo.colorSpace=T.SRGBColorSpace
   mat.map=albedo;mat.normalMap=normals;mat.roughnessMap=roughness
   if(id==='clean_asphalt'){
    mat.color.setScalar(wet?.326:.84);mat.roughness=wet?.53:.91;mat.normalScale.setScalar(wet?.19:.58)
   }else{mat.normalScale.setScalar(.7);mat.roughness=.975}
   mat.needsUpdate=true;ready()
  })
 }
 const standard=(color:number,metalness=.18,roughness=.58)=>new T.MeshStandardMaterial({color,metalness,roughness})
 const lamp=(color:number,intensity:number)=>new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(intensity)})
 const steel=standard(0x465066,.72,.28),cement=standard(night?0x363b49:0xa9a7a2,.12,.79),base=standard(0x191d27,.33,.37)
 const led=lamp(night?0xffe2be:0xfff8ed,night?4.2:1.45),pink=lamp(0xff2656,2.9),aqua=lamp(0x42d8ff,2.6),amber=lamp(0xffb04b,2.3)
 const white=standard(0xcfd2cc,.05,.51),road=asphalt(studio,wet)
 function add(g:T.BufferGeometry,m:Material,p:Vec=[0,0,0]){
  geo.add(g);mats.add(m);const o=new T.Mesh(g,m);o.position.set(...p);root.add(o);return o
 }
 function box(m:Material,p:Vec,size:Vec,angle=0,roll=0){
  if(!boxes.has(m))boxes.set(m,[])
  boxes.get(m)!.push(new T.Matrix4().compose(new V(...p),new T.Quaternion().setFromEuler(new T.Euler(0,angle,roll,'YXZ')),new V(...size)))
 }
 function floor(m:Material,y:number,n:number){const o=add(new T.PlaneGeometry(n,n),m,[0,y,0]);o.rotation.x=-pi/2;return o}
 const surfaces=new Map<Material,number[]>()
 function quad(p:Vec[],m:Material){
  if(!surfaces.has(m))surfaces.set(m,[])
  surfaces.get(m)!.push(...[0,1,2,0,2,3].flatMap(i=>p[i]))
 }
 let reflector:Reflector|undefined
 if(studio){
  road.map!.repeat.set(12,12);road.normalMap!.repeat.set(12,12);floor(road,0,64)
  const plaster=standard(0xe1e4e8,0,.85),line=lamp(0xf6fbff,2.4)
  const wall=add(new T.CylinderGeometry(17,17,14,96,1,true),plaster,[0,6,0]);plaster.side=T.DoubleSide
  wall.name='Cyclorama'
  const profile=[];for(let j=0;j<=36;j++){const a=j*pi/72;profile.push(new T.Vector2(14+3*Math.sin(a),3-3*Math.cos(a)))}
  add(new T.LatheGeometry(profile,112),plaster)
  for(let j=0;j<28;j++){const a=pi*2*j/28
   box(j%7<3?line:plaster,[16.84*Math.cos(a),5.9,16.84*Math.sin(a)],[.063,7,.067],-a)
  }
  for(let j=-2;j<=2;j++)box(line,[j*2.82,6,0],[1.19,.059,14])
  for(let rr of [4.05,4.1,8.3]){
   const g=add(new T.RingGeometry(rr,rr+.014,144),rr===4.05?line:cement,[0,.002,0]);g.rotation.x=-pi/2
  }
 }else{
  const {straight:a,radius:r,width}=course
  const points:{x:number,z:number,dx:number,dz:number,s:number}[]=[]
  let len=0
  function put(x:number,z:number,dx:number,dz:number){
   const prev=points.at(-1);if(prev)len+=Math.hypot(x-prev.x,z-prev.z)
   points.push({x,z,dx,dz,s:len})
  }
  for(let i=0;i<108;i++)put(a-2*a*i/108,0,-1,0)
  for(let i=0;i<60;i++){const t=pi*i/60;put(-a-r*Math.sin(t),r*(1-Math.cos(t)),-Math.cos(t),Math.sin(t))}
  for(let i=0;i<108;i++)put(-a+2*a*i/108,r*2,1,0)
  for(let i=0;i<=60;i++){const t=pi*i/60;put(a+r*Math.sin(t),r*(1+Math.cos(t)),Math.cos(t),-Math.sin(t))}
  function strip(l:number,u:number,h:number,mat:Material){
   const p:number[]=[],uv:number[]=[],f:number[]=[]
   for(let i=0;i<points.length;i++){
    const {x,z,dx,dz,s}=points[i]
    for(const side of [l,u]){p.push(x+dz*side,h,z-dx*side);uv.push(s/4.25,side/4.25)}
    const n=i*2;if(i)f.push(n-2,n,n-1,n,n+1,n-1)
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(f);g.computeVertexNormals();mat.side=T.DoubleSide;add(g,mat)
  }
  finish(road,'clean_asphalt');strip(-width/2,width/2,0,road)
  for(const s of [-1,1]){
   strip(s*7.98,s*8.12,.003,white);strip(s*8.96,s*11.1,-.018,cement)
   strip(s*8.43,s*8.47,.003,night?amber:white)
  }
  const edge=[standard(0xb85039),white]
  const rail=standard(0x667585,.65,.27)
  points.slice(0,-1).forEach(({x,z,dx,dz,s},i)=>{
   const y=Math.atan2(-dz,dx),p1=points[i+1],d=p1.s-s
   for(const k of [-1,1]){
    const at=(l:number,h:number):Vec=>[x+dz*l*k,h,z-dx*l*k]
    if(i%3===1)box(white,at(2.45,.004),[3,.004,.095],y)
    box(night?cement:edge[i%2],at(8.93,.061),[d+.061,.134,.27],y)
    if(!beach){
     box(steel,at(9.5,.362),[.093,.731,.102],y)
     for(const h of [.41,.68])box(rail,at(9.5,h),[d+.08,.092,.08],y)
     if(night)box(neon?(k===-1?pink:aqua):amber,at(9.46,.734),[d+.08,.028,.038],y)
    }
    if((!beach||k===1)&&i%8===(k===1?2:6)){
     box(steel,at(9.92,3.85),[.126,7.7,.134],y)
     box(steel,at(8.87,7.61),[.132,.145,2.22],y)
     box(base,at(7.91,7.465),[.45,.131,1.45],y)
     box(led,at(7.91,7.387),[.398,.027,1.362],y)
    }
    if(i%7===0)box(k===1?pink:led,at(8.72,.145),[.126,.123,.092],y)
   }
  })
  const ground=standard(beach?0xcead75:night?0x14182a:0x77634e,.03,.99)
  if(beach){
   const sand=bitmap(512,(c,n)=>{
    c.fillStyle='#d6bf94';c.fillRect(0,0,n,n)
    for(let i=0;i<50000;i++){c.fillStyle=i%2?'#83663835':'#fffcf84a';c.fillRect(rand()*n,rand()*n,rand()*3,1)}
    for(let i=0;i<26;i++){c.beginPath();for(let j=0;j<=512;j++)c.lineTo(j,i*20+5*Math.sin(j*.0368+i*.23));c.strokeStyle='#96673422';c.stroke()}
   });sand.repeat.set(200,200);ground.color.set(0xffffff);ground.map=sand;finish(ground,'coast_sand_01',290)
  }
  floor(ground,id==='dusk'||id==='midnight'?-4.5:-.095,1460)
  if(neon||id==='bund'){
   const skins=[office(11,true,neon),office(89,true,neon),office(41,true,neon)]
   const glow=[pink,aqua,amber,led]
   for(const side of [-1,1]){
    for(let j=0;j<35;j++){
     const x=-312+j*18.1,h=16+rand()**2*91,w=10+rand()*7,z=side<0?-40-rand()*24:152+rand()*26
     box(skins[j%3],[x,h/2,z],[w,h,17.5])
     box(steel,[x,h+.42,z],[w+.49,.71,18])
     if(j%3!==0){box(glow[j%4],[x-w/2+.3,h*.51,z-8.79*side],[.16,h*.95,.16]);box(glow[j%4],[x,h-.36,z-8.79*side],[w,.095,.12])}
     if(j%3===1)box(skins[1],[x+9,h*.685,z+27*side],[16,h*1.37,18])
    }
   }
   for(let j=0;j<22;j++){
    const x=-152+j*14.6,z=neon?24+rand()*4:47+rand()*16,h=neon?9+rand()*20:14+rand()*38
    box(skins[j%3],[x,h/2,z],[13.1,h,14])
    box(glow[(j+1)%4],[x,h-.4,z-7.11],[12.8,.135,.14])
    for(let k=0;k<7;k++)box(steel,[x+k*1.86-6,3.1,z-7.15],[.115,6.2,.255])
    if(neon){
     box(base,[x,3,z-7.4],[12,1.77,.24])
     for(let k=0;k<6;k++)box(glow[j%4],[x+k*1.31-3.5,3.17,z-7.6],[.154,1.12,.137],0,-.38)
     box(glow[(j+2)%4],[x,2.27,z-7.62],[11,.055,.111])
    }
   }
   if(neon)for(let j=0;j<36;j++){
    const x=-172+j*9.75,z=-16.43-rand()*2
    box(base,[x,3,z],[9.59,6.21,4]);box(skins[j%3],[x,2.1,z+2.01],[9.27,3.84,.09])
    box(glow[j%4],[x,4.27,z+2.03],[9.39,.18,.16])
    box(steel,[x,4.51,z+2.61],[9.74,.21,1.55])
    for(let i=0;i<5;i++)box(rail,[x+2.34*i-4.67,2.12,z+2.13],[.092,4.21,.21])
    box(glow[(j+2)%4],[x-4.61,2.09,z+2.23],[.095,3.7,.1])
   }
   if(neon)for(let i=-8;i<=8;i++){
    const x=i*17+6
    for(const s of [-1,1]){box(steel,[x,4.43,s*10.71],[.44,8.86,.58]);box(i%2?aqua:pink,[x-.235,4.65,s*10.36],[.1,8,.09])}
    box(steel,[x,8.89,0],[.65,.48,22]);box(i%2?aqua:pink,[x,8.62,0],[.52,.052,21])
   }
  }
  if(beach||id==='dusk'||id==='midnight'||id==='fog'||id==='bund'){
   const sea=standard(night?0x131c33:beach?0x17768b:0x955b40,.38,.22)
   sea.normalMap=road.normalMap;sea.normalScale.set(.29,.57)
   if(id==='dusk'||id==='midnight'){
    if(id==='dusk'){
     const sky=add(new T.SphereGeometry(658,48,24),eveningSky())
     sky.name='Sunset sky';sky.renderOrder=-10
     road.envMapIntensity=.078
     road.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
       outgoingLight=outgoingLight/(1.+3.35*max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b));
       #include <opaque_fragment>`)
     }
     road.customProgramCacheKey=()=> 'sunset-asphalt'
    }
    const water=add(new T.PlaneGeometry(1180,1050),river(night),[0,-2.9,0])
    water.rotation.x=-pi/2;water.name='River surface'
    sea.dispose()
   }else{
    const seaPlane=add(new T.PlaneGeometry(id==='bund'?344:310,night?52:76,64,8),sea,[0,-.058,night?38:53]);seaPlane.rotation.x=-pi/2
   }
   if(!beach)for(let layer=0;layer<3;layer++){
    // Layered south bank. Long wavelength silhouettes and small crags share one draw per ridge.
    const pts:number[]=[],idx:number[]=[],cols:number[]=[]
    const c=new T.Color(night?[0x101622,0x19243c,0x253049][layer]:[0x59464a,0x8a6660,0xb3846c][layer])
    for(let i=0;i<=1200;i++){
     const x=i-600,t=x+layer*71,z=-105-layer*48+6*Math.sin(t*.069)
     const h=5+4.3*layer+3.5*Math.sin(t*.035)+1.8*Math.sin(t*.082)+1.28*Math.sin(t*.159)+.61*Math.sin(t*.52)+rand()*.5
     pts.push(x,-4,z+11,x,h,z)
     for(const f of [.52,.92+rand()*.07])cols.push(c.r*f,c.g*f,c.b*f)
     const k=2*i
     if(i)idx.push(k-2,k,k+1,k-2,k+1,k-1)
    }
    const strip=new T.BufferGeometry()
    strip.setAttribute('position',new T.Float32BufferAttribute(pts,3))
    strip.setAttribute('color',new T.Float32BufferAttribute(cols,3))
    strip.setIndex(idx)
    add(strip,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
   }
  }
  if(beach){
   const ocean=standard(0x0e6681,.12,.32)
   ocean.normalMap=bitmap(512,(c,n)=>{
    const b=c.createImageData(n,n)
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
     const t=j*pi/256,u=i*pi/256,a=27*Math.sin(14*t+Math.sin(3*u+t)*2)+19*Math.sin(33*t-4*u)+14*Math.sin(3*u+65*t+2*Math.cos(5*u))+rand()*12
     b.data.set([123+rand()*13+5*Math.cos(u*6+14*t),122+a,248,255],4*(n*j+i))
    }c.putImageData(b,0,0)
   },false)
   ocean.normalMap.repeat.set(56,43);ocean.normalScale.set(.38,.45);ocean.envMapIntensity=.45
   const tide=add(new T.PlaneGeometry(1250,538),ocean,[0,-.045,-286]);tide.rotation.x=-pi/2
   const yacht=standard(0xe9e2cc,.1,.63);yacht.side=T.DoubleSide
   for(let j=0;j<9;j++){
    const x=-220+j*58+rand()*13,z=-66-rand()*71,h=6+rand()*5
    box(white,[x,.35,z],[h*.81,.68,1.45]);box(steel,[x,h/2,z],[.07,h,.07])
    quad([[x-.1,h-.37,z],[x-.22,1.26,z],[x-h*.34,1.1,z],[x-h*.21,h*.49,z+.41]],yacht)
    quad([[x+.17,h*.72,z],[x+h*.31,1.07,z],[x+.14,1.23,z],[x+.075,h*.52,z+.18]],yacht)
   }
   for(let j=0;j<74;j++){box(white,[-228+j*6.3,-.027,-17.14-rand()*1.4],[1+rand()*6,.019,rand()*.41],rand()*.1)}
   const leaves=new T.MeshStandardMaterial({color:0x446339,side:T.DoubleSide,roughness:.88})
   const bark=standard(0x785c42,.02,.9)
   for(let j=0;j<30;j++){
    const x=-157+11*j,z=j%4===0?13:-12.2-rand()*4,h=3.1+rand()*3.8
    const trunk=add(new T.CylinderGeometry(.102,.239,h,9),bark,[x,h*.5,z]);trunk.rotation.z=-.095
    for(let k=0;k<10;k++){
     const t=k*.627+rand()*.26,l=2.6+rand()*1.4
     const point=(q:number,w:number):Vec=>[x+h*.047+Math.cos(t)*l*q-Math.sin(t)*w,h+1.17*Math.sin(3.1*q)-q*q*.81,z+Math.sin(t)*l*q+Math.cos(t)*w]
     quad([point(0,0),point(.45,.37),point(.64,.32),point(.59,0)],leaves)
     quad([point(0,0),point(.59,0),point(.64,-.32),point(.45,-.37)],leaves)
     quad([point(.49,-.34),point(.49,.34),point(1,.03),point(1,-.03)],leaves)
    }
   }
  }
  if(id==='dusk'||id==='midnight'||id==='fog'){
   for(const k of [-1,1])for(let j=-3;j<=2;j++){
    const x=46*j+13
    box(cement,[x,6.37,10.62*k],[1.21,19.24,.78])
    box(steel,[x,15.991,10.62*k],[1.289,.162,.845])
    box(rail,[x,13.76,10.62*k],[1.3,.23,.8])
    box(cement,[x,14.913,5.31*k],[.927,.58,10.68])
    box(steel,[x,14.507,5.31*k],[.517,.23,10.68])
    box(amber,[x,16.119,10.62*k],[.127,.133,.127])
    box(led,[x-.655,10.4,10.62*k],[.046,8,.12])
    for(let q=-3;q<=3;q++)if(q){
     const spread=5.71*q,anchor=x+spread,y=6.82+Math.abs(q)*1.92,length=Math.hypot(spread,y)
     box(rail,[x+spread*.5,.58+y/2,k*10.62],[length,.065,.071],0,Math.atan2(-y,spread))
     box(cement,[anchor,.275,k*10.62],[.81,.61,.63])
     box(steel,[anchor,.556,k*10.62],[.512,.214,.32])
     box(steel,[anchor-spread*.012,.58+y*.012,k*10.62],[length*.042,.151,.14],0,Math.atan2(-y,spread))
    }
   }
  }
 }
 for(const [mat,pos] of surfaces){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();add(g,mat)
 }
 const cube=new T.BoxGeometry(1,1,1);geo.add(cube)
 for(const [mat,all] of boxes){
  const batch=new T.InstancedMesh(cube,mat,all.length);mats.add(mat)
  all.forEach((m,i)=>batch.setMatrixAt(i,m));batch.computeBoundingSphere();root.add(batch)
 }
 if(id==='fog'){
  // Staggered luminous guide posts along both tangents of the course.
  const port=lamp(0xffae56,3.2),stbd=lamp(0x9ddcfc,2.8)
  for(let i=-17;i<=17;i++)for(const side of [-1,1])for(const z of [0,course.radius*2]){
   const x=i*9.25+.82
   const post=new T.Mesh(cube,steel);post.position.set(x,.61,z+side*9.53);post.scale.set(.074,1.22,.074)
   const cap=new T.Mesh(cube,side>0?port:stbd);cap.position.set(x,1.176,z+side*9.53);cap.scale.set(.095,.11,.096)
   root.add(post,cap)
  }
 }
 if(!driving&&wet&&innerWidth>650){
  reflector=new Reflector(new T.PlaneGeometry(15,14),{textureWidth:768,textureHeight:432,multisample:0,clipBias:.002,color:0x818793})
  reflector.rotation.x=-pi/2;reflector.position.y=.006;reflector.renderOrder=-1
  const m=reflector.material as T.ShaderMaterial
  m.transparent=true;m.depthWrite=false;m.fragmentShader=m.fragmentShader.replace('color ), 1.0 );','color ), '+(studio?'.105':night?'.295':'.167')+' );')
  geo.add(reflector.geometry);root.add(reflector)
 }
 root.traverse(o=>{if(o instanceof T.Mesh)o.receiveShadow=true})
 scene.add(root)
 scene.fog=studio?null:id==='fog'?new T.FogExp2(0x314357,.049):new T.FogExp2(night?0x152039:beach?0xbacfd4:0xd3a488,night?.006:.0044)
 return {root,hideMirror(hide:boolean){if(reflector)reflector.visible=!hide},dispose(){
  disposed=true;scene.remove(root);root.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()})
  reflector?.dispose();for(const m of mats){for(const x of Object.values(m))if(x instanceof T.Texture)textures.add(x);m.dispose()}
  for(const g of geo)g.dispose();for(const t of textures)t.dispose()
 }}
}

