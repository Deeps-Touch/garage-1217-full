import * as T from 'three'
import {regulator} from './windowSlide.ts'

export const doors=['FL','FR','RL','RR'] as const
export type Corner=typeof doors[number]
export type Lighting='auto'|'off'|'low'|'high'
export type Media='home'|'map'|'player'
export type Controls={
 power:boolean, lights:Lighting, hazard:boolean, cabin:boolean, bonnet:boolean, hatch:boolean, shade:boolean,
 doors:Record<Corner,boolean>, windows:Record<Corner,boolean>, media:Media
}
export const all=(state:boolean)=>({FL:state,FR:state,RL:state,RR:state})
export const initial=():Controls=>({power:true,lights:'auto',hazard:false,cabin:false,bonnet:false,hatch:false,shade:false,doors:all(false),windows:all(false),media:'home'})
export function resolveLamps(s:Controls,scene:string){
 if(!s.power||s.lights==='off')return 'off'
 return s.lights==='auto'?['fog','bund','midnight','neon','dusk'].includes(scene)?'low':'day':s.lights
}
export function openPanels(s:Controls){return s.bonnet||s.hatch||Object.values(s.doors).some(Boolean)}
// Analytic density field in a bounded volume. Integrate only along the part of
// the view ray crossing the local beam, clip at road height and fade the edges.
function lightVolume(){
 const geometry=new T.BoxGeometry(1,1,1).translate(-.5,0,0)
 const material=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 uniforms:{intensity:{value:0},spread:{value:.12}},
 vertexShader:`
 varying vec3 rayOrigin,edge;
 void main(){
  rayOrigin=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;
  edge=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`,
 fragmentShader:`
 varying vec3 rayOrigin,edge;
 uniform float intensity,spread;
 void main(){
  vec3 d=normalize(edge-rayOrigin);
  vec3 last=max((vec3(-1.,-.5,-.5)-edge)/(d+1e-7),(vec3(0.,.5,.5)-edge)/(d+1e-7));
  float len=min(last.x,min(last.y,last.z));
  // Narrow shafts close to the projector are much thinner than a uniform
  // march interval. Integrate around the closest point to the tilted axis.
  vec2 g=vec2(edge.y-edge.x*spread,edge.z),s=vec2(d.y-d.x*spread,d.z);
  float mag=max(dot(s,s),.00001);
  float finish=max(len,0.);
  if(d.y<-.0001)finish=clamp((-.186-edge.y)/d.y,0.,finish);
  float closest=clamp(-dot(g,s)/mag,0.,finish);
  float width=.023+.403*max(0.,-edge.x-d.x*closest);
  float bounds=width*1.68/sqrt(mag);
  float lo=max(0.,closest-bounds),hi=min(finish,closest+bounds),stepSize=(hi-lo)/18.;
  float sum=0.;
  for(int i=0;i<18;++i){
   float dist=lo+(float(i)+.5)*stepSize;
   vec3 p=edge+d*dist;
   float along=-p.x;
   vec2 yz=(g+dist*s)*vec2(1.45,1.);
   float radius=.023+.403*along;
   float f=exp(-3.7*dot(yz,yz)/(radius*radius))*(1.-smoothstep(.58,1.,along))*smoothstep(-.187,-.156,p.y);
   sum+=f*stepSize/(.038+along*along*1.8);
  }
  float a=1.-exp(-sum*intensity);
  gl_FragColor=vec4(.66,.84,1.,a);
 }`})
 const o=new T.Mesh(geometry,material);o.frustumCulled=false;o.renderOrder=5
 return o
}

function projectorGlint(side:number){
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{level:{value:0},side:{value:side}},
  vertexShader:`
   varying vec2 p;varying float falloff;uniform float side;
   void main(){
    vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
    vec3 aiming=normalize(mat3(modelViewMatrix)*vec3(-1.,-.028,.136*side));
    falloff=smoothstep(.05,.94,dot(aiming,-normalize(center.xyz)));
    p=position.xy*2.;
    center.xy+=position.xy*vec2(.869,.436);
    gl_Position=projectionMatrix*center;
   }`,
  fragmentShader:`
   varying vec2 p;varying float falloff;uniform float level;
   void main(){
    float dist=length(p);
    float core=exp(-125.*dist*dist),mist=exp(-5.1*dist),streak=exp(-3.8*abs(p.x)-42.*abs(p.y));
    float a=level*falloff*(core+.31*mist+.44*streak)*(1.-smoothstep(.72,1.,dist));
    gl_FragColor=vec4(.7,.858,1.,a);
   }`})
 const glow=new T.Mesh(new T.PlaneGeometry(1,1),mat)
 glow.position.set(-2.589,.919,.782*side);glow.name='Projector diffusion';glow.renderOrder=6
 return glow
}

export function systems(vehicle:T.Group,front:T.SpotLight[],tail:T.PointLight,byName:Record<string,T.Object3D>){
 const glow=[projectorGlint(-1),projectorGlint(1)];vehicle.add(...glow)
 const beams=front.map(t=>{const b=lightVolume();b.position.copy(t.position);vehicle.add(b);return b})
 const lights=[-.306,1.075].map(x=>{const t=new T.PointLight(0xffe0b7,0,1.56,1.62);t.position.set(x,1.55,0);vehicle.add(t);return t})
 const optics=new Map<string,Set<T.MeshStandardMaterial>>(),glazing=new Map<string,T.MeshPhysicalMaterial>()
 let state=initial(),lastBlink=false,previous='',moving=false
 const amount:Record<string,number>={}
 const tracks=new Map<T.Object3D,(n:number)=>void>()
 function bind(o:T.Mesh,m:T.MeshStandardMaterial){
  if(m.name==='Lamp glazing'){
   m.transparent=true;m.depthWrite=false;m.opacity=.215;o.renderOrder=4
  }else if(/glass|Windscreen/i.test(m.name)){
   if(!glazing.has(m.name)){
    const p=new T.MeshPhysicalMaterial({name:m.name,color:0x101d29,metalness:.25,roughness:.078,clearcoat:1,clearcoatRoughness:.041,transparent:true,depthWrite:false,side:T.DoubleSide,ior:1.52})
    p.specularIntensity=1;p.forceSinglePass=true
    // A glancing view reflects more of the surroundings than a straight view.
    p.onBeforeCompile=shader=>{
     shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
       float edgeFresnel=pow(clamp(1.0-abs(dot(normalize(vViewPosition),normal)),0.0,1.0),4.);
       diffuseColor.a=mix(diffuseColor.a,0.985,edgeFresnel*smoothstep(.36,.68,opacity));
       #include <opaque_fragment>`)
    }
    glazing.set(m.name,p)
   }
   o.material=glazing.get(m.name)!;o.renderOrder=3
  }else if(/^(Daylight LED|Day guide|Tail guide|Ruby LED|Lens pinpoints|Amber indicators|High beam|Cove lamps|Ambient line)$/.test(m.name)){
   if(!optics.has(m.name))optics.set(m.name,new Set())
   optics.get(m.name)!.add(m)
   if(m.name==='Amber indicators'){m.color.setHex(0x5a3019);m.emissive.setHex(0xff780b)}
   if(m.name==='High beam'){m.color.setHex(0x67778a);m.emissive.setHex(0xe3f4ff)}
  }
  previous=''
 }
 function power(name:string,n:number){optics.get(name)?.forEach(m=>m.emissiveIntensity=n)}
 function motion(dt:number){
  moving=false
  function ease(key:string,open:boolean,duration=.82){
   const target=open?1:0,old=amount[key]||0
   let x=old+Math.sign(target-old)*Math.min(Math.abs(target-old),dt/duration)
   if(Math.abs(target-x)<1e-4)x=target
   if(x!==old)moving=true;amount[key]=x;return x*x*(3-2*x)
  }
  for(const code of doors){
   const d=byName['Door_'+code],w=byName['Glass_'+code]
   if(d)d.rotation.y=(code[1]==='L'?-1:1)*(code[0]==='F'?1.11:1.18)*ease(code,state.doors[code])
   if(w){
    const f=ease('w'+code,state.windows[code],1.16)
    if(f>0&&!tracks.has(w))tracks.set(w,regulator(w,code[0]==='F'))
    tracks.get(w)?.(f)
   }
  }
  if(byName.Bonnet)byName.Bonnet.rotation.z=-1.051*ease('hood',state.bonnet,1.23)
  if(byName.Hatch)byName.Hatch.rotation.z=1.345*ease('hatch',state.hatch,1.62)
  if(byName.Shade)byName.Shade.scale.x=.002+.998*ease('shade',state.shade,1.79)
  return moving
 }
 function lamps(time:number,scene:string,inside:boolean,braking:boolean){
  const mode=resolveLamps(state,scene),night=['neon','bund','midnight','fog'].includes(scene),fog=scene==='fog'
  const high=mode==='high',on=high||mode==='low',blink=state.hazard&&Math.floor(time/364)%2===0
  const lit=state.cabin||Object.values(state.doors).some(Boolean)
  const signature=[mode,scene,inside,braking,blink,lit,state.power].join()
  if(signature===previous)return
  previous=signature;lastBlink=blink
  for(const [name,m] of glazing){
   const screen=name==='Windscreen',roof=name==='Panoramic glass'
   m.opacity=inside?(roof?.35:screen?.098:.18):(screen?.796:roof?.58:.872)
   m.envMapIntensity=inside?.16:(screen?1.08:roof?.77:.92)
   m.color.setHex(inside?0x61768a:screen?0x213140:0x141d26)
  }
  for(let i=0;i<2;i++){
   const t=front[i],b=beams[i]
   t.intensity=on?(high?615:231):0;t.distance=high?86:41
   t.angle=high?.23:.322;t.decay=1.62
   t.target.position.set(high?-35:-18,high?-.72:-.85,(i?1:-1)*(high?1.38:1.96))
   b.scale.set(high?34:17,5,high?10.2:8.4)
   b.material.uniforms.spread.value=high?.295:.367
   b.material.uniforms.intensity.value=(fog?.39:night?.046:.016)*(high?1.27:1)
   b.visible=on&&(night||scene==='dusk')
   glow[i].visible=on&&!inside
   glow[i].material.uniforms.level.value=(high?1.56:.89)*(fog?1.5:night?1:.43)
   lights[i].intensity=lit?.654:inside?(night?.093:.19):.016
  }
  power('Amber indicators',blink?7.8:0);power('Cove lamps',lit?4.6:0)
  power('Ambient line',state.power?(night?2.03:1.19):0)
  power('Day guide',mode==='off'?0:on?3.25:1.7);power('Daylight LED',on?4.5:0);power('High beam',high?13:on?3.6:0)
  for(const n of ['Tail guide','Ruby LED','Lens pinpoints'])power(n,braking?7.1:on?3.2:0)
  tail.intensity=braking?4.9:on?1.28:0
 }
 return {motion,lamps,bind,reflections(tex:T.Texture){
   for(const pane of glazing.values())if(pane.envMap!==tex){pane.envMap=tex;pane.needsUpdate=true}
  },get state(){return state},set(s:Controls){state=s;previous=''},
  get blink(){return lastBlink},get locked(){return !state.power||openPanels(state)||doors.some(code=>amount[code]>.04)||amount.hood>.03||amount.hatch>.03}}
}

