import * as T from 'three'
// A low sun, streaks of thin cloud and the matching broken reflection on the water.
// The HDR is retained for lighting. These surfaces are included in the vehicle reflection probe.
const vertex=`
 varying vec3 p;
 void main(){
  p=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }
`
const head=`
 varying vec3 p;
 float hash21(vec2 xy){
  vec3 v=fract(vec3(xy.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
 }
 float noise2(vec2 x){
  vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
  return mix(mix(hash21(i),hash21(i+vec2(1.,0.)),f.x),mix(hash21(i+vec2(0.,1.)),hash21(i+1.),f.x),f.y);
 }
 float clouds(vec2 uv){
  return .55*noise2(uv)+.28*noise2(uv*2.31+2.4)+.13*noise2(uv*4.8)+.04*noise2(uv*10.);
 }
 vec3 solar(){return normalize(vec3(.49,.106,-.86));}
`
const end=`
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }
`
export function eveningSky(){
 return new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:vertex,
 fragmentShader:head+`
 void main(){
  vec3 v=normalize(p-cameraPosition);
  float h=max(v.y,0.),d=length(v-solar());
  vec3 warm=vec3(1.54,.685,.338),cool=vec3(.137,.204,.36);
  vec3 col=mix(warm,cool,1.-exp(-h*4.8));
  vec2 sky=v.xz/(h+.063);
  float base=clouds(sky*vec2(.95,3.2));
  float cover=smoothstep(.47,.8,base)*smoothstep(0.,.17,h);
  col=mix(col,mix(vec3(1.42,.60,.39),vec3(.23,.192,.267),smoothstep(.36,.92,base)),cover*.83);
  col+=vec3(1.,.54,.22)*(1.35*exp(-d*5.1)+3.2*exp(-d*24.)+12.*(1.-smoothstep(.019,.021,d)));
  col*=.86+.14*dot(solar(),v);
 `+end})
}
export function river(night:boolean){
 return new T.ShaderMaterial({defines:{NIGHT:night?1:0},vertexShader:vertex,
 fragmentShader:head+`
 void main(){
  vec3 v=normalize(p-cameraPosition);
  float dist=length(cameraPosition-p);
  vec2 uv=p.xz*vec2(1.3,7.8);
  float ripples=clouds(uv+noise2(uv*.14)*1.9);
  float rake=sin(uv.y+1.75*noise2(uv*.16)+4.9*ripples);
  float track=dot(normalize(v.xz),normalize(solar().xz));
  float spec=pow(max(0.,track),155.)*smoothstep(.52,.84,ripples+.19*rake);
  float foam=.72+.24*rake+.39*ripples;
  #if NIGHT == 1
   vec3 col=vec3(.014,.025,.056)*foam+spec*vec3(.17,.22,.35);
   col=mix(col,vec3(.015,.023,.048),smoothstep(50.,233.,dist));
  #else
   vec3 hue=mix(vec3(.102,.113,.16),vec3(.585,.299,.186),smoothstep(.05,.97,track));
   vec3 col=hue*foam+vec3(4.1,2.21,1.08)*spec;
   col=mix(col,vec3(.75,.369,.227),smoothstep(47.,247.,dist)*.79);
  #endif
 `+end})
}

