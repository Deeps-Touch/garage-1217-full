import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {Columns2,ArrowLeft,ArrowRight,Camera,Check,ChevronLeft,ChevronRight,Download,Footprints,Glasses,Images,Maximize,Minimize,Move3d,Pause,Rotate3d,RotateCcw,SlidersHorizontal,X,CarFront,Box,Mouse,LoaderCircle,ArrowUp,ArrowDown} from 'lucide-react'
import {asset,liveries,paints,checks,views,type Mode} from './config/assets'
import {scenes} from './config/scenes'
import photos from './config/gallery.json'
import {createViewer,type Viewer} from './engine'
import {CarControls} from './CarControls'
import {readPreset,linkToPreset} from './bookmark'
import {all,openPanels} from './systems'
import {cabin} from './config/assets'
import {Compare} from './Compare'
import './style.css'
type Photo={group?:string,file:string,title:string,tag:string,small?:string}
const archive=photos as Photo[]
const sections=['全部','场景大片','角色车贴','原厂与座舱','电影剧照','涂装侧视','历代存档']
const pageFromURL=()=>['#review','#still-review'].includes(location.hash)?2:['#film','#gallery','#characters','#shots'].includes(location.hash)?1:0
function Gallery(){
 const fromHash=()=>location.hash==='#characters'?'角色车贴':location.hash==='#shots'?'场景大片':'全部'
 const [section,filter]=useState(fromHash)
 useEffect(()=>{const f=()=>{filter(fromHash());set(-1)};window.addEventListener('hashchange',f);return()=>window.removeEventListener('hashchange',f)},[])
 const gallery=section==='全部'?archive:archive.filter(p=>p.group===section)
 const [n,set]=useState(-1),photo=gallery[n]
 const [cut,choose]=useState(0)
 const film=[{title:'群青回响',src:'cobalt',poster:'cobalt',copy:'从开门到落座，再跟随群青色的车身驶过江面。七个镜头，三百六十帧。'},{title:'绯红终章',src:'finale',poster:'finale',copy:'从轮毂切到桥面，绯红涂装掠过一排排桥灯。六个镜头，三百六十帧。'},{title:'绯红序曲',src:'crimson',poster:'poster',copy:'一道红光掠过机盖，镜头贴着车门移向人物侧脸。日落之后，沿江而行。'}][cut]
 const jump=(dir:number)=>set(v=>(v+dir+gallery.length)%gallery.length)
 useEffect(()=>{const f=(e:KeyboardEvent)=>{if(e.key==='Escape')set(-1);if(n>=0&&e.key==='ArrowLeft')jump(-1);if(n>=0&&e.key==='ArrowRight')jump(1)};window.addEventListener('keydown',f);return()=>window.removeEventListener('keydown',f)},[n,section])
 return <div className="gallery"><div className="gal-head"><div><small>HUÁJÌNG S　 /　 STILL SERIES</small><h1>光影档案</h1></div><em>{String(gallery.length).padStart(2,'0')}　幅作品</em></div>
 <section className="film" id="film">
 <video key={film.src} controls playsInline preload="none" poster={asset('film/'+film.poster+'.jpg')} src={asset('film/'+film.src+'.mp4')} aria-label={film.title+'，十五秒宽银幕短片'}/>
 <div><div className="cuts">{['03　群青','02　终章','01　序曲'].map((title,i)=><button key={title} aria-pressed={cut===i} onClick={()=>choose(i)}>{title}</button>)}</div><h2>{film.title}</h2><p>{film.copy}</p><span>00:15　 /　 24 FPS　 /　 2.35∶1</span><a href={asset('film/'+film.src+'.mp4')} download={film.title+'.mp4'}><Download/>下载短片</a></div>
 </section>
 <nav className="categories" aria-label="作品分类">{sections.map(s=><button key={s} aria-pressed={s===section} onClick={()=>{set(-1);filter(s);history.replaceState(null,'',s==='角色车贴'?'#characters':s==='场景大片'?'#shots':'#gallery')}}>{s}<small>{s==='全部'?archive.length:archive.filter(p=>p.group===s).length}</small></button>)}</nav>
 {section==='角色车贴'&&<div className="still-callout"><span>四款角色车贴各有七个固定角度，可并排比较、放大和评分。</span><a href="#still-review">对比角色车贴 <ArrowRight/></a></div>}
 <div className="grid">{gallery.map((p,i)=><button className="shot" key={p.file} onClick={()=>set(i)}><img loading="lazy" src={asset('renders/'+(p.small||p.file))} alt={p.title}/><span><strong>{p.title}</strong><small>{p.tag}</small></span></button>)}</div>
 {photo&&<div className="lightbox" role="dialog" aria-label={photo.title} onClick={()=>set(-1)}><div className="lighthead" onClick={e=>e.stopPropagation()}><span>{n+1} / {gallery.length}　　{photo.title}</span><a title="下载原图" download href={asset('renders/'+photo.file)}><Download/></a><button aria-label="关闭" onClick={()=>set(-1)}><X/></button></div><img src={asset('renders/'+photo.file)} alt={photo.title} onClick={e=>e.stopPropagation()}/><button className="prev" aria-label="上一张" onClick={e=>{e.stopPropagation();jump(-1)}}><ChevronLeft/></button><button className="next" aria-label="下一张" onClick={e=>{e.stopPropagation();jump(1)}}><ChevronRight/></button></div>}</div>
}
const first=readPreset()
export default function LegacyStudio({onSwitchCar}:{onSwitchCar:()=>void}){
 const [page,setPage]=useState(pageFromURL),[idx,setIdx]=useState(first.idx),[env,setEnv]=useState(first.env),[angle,setAngle]=useState(first.angle),[auto,setAuto]=useState(false),[settings,panel]=useState(false),[busy,status]=useState('载入模型'),[error,warn]=useState(''),[fail,failed]=useState(false),[full,expand]=useState(false),[lum,setLum]=useState(1),[sun,setSun]=useState(0),[mode,changeMode]=useState<Mode>('orbit'),[km,speed]=useState(0),[steer,setSteer]=useState(0),[color,setColor]=useState(first.color),[vrMsg,setVr]=useState('')
 const [systems,setSystems]=useState(first.state),[drawer,setDrawer]=useState(false)
 const [shared,share]=useState(''),[striped,showStripes]=useState(false)
 function stripes(v:boolean){showStripes(v);api.current?.inspect(v)}
 const [mounted,mount]=useState(page===0)
 useEffect(()=>{if(page===0)mount(true)},[page])
 const host=useRef<HTMLDivElement>(null),api=useRef<Viewer|null>(null),stage=useRef<HTMLDivElement>(null)
 useEffect(()=>{if(!mounted)return
 try{api.current=createViewer(host.current!,status,(m)=>{warn(m);status('');if(m.startsWith('车辆'))failed(true)},speed,()=>setSystems(s=>({...s,media:s.media==='home'?'map':s.media==='map'?'player':'home'})),key=>setSystems(s=>key==='bonnet'||key==='hatch'?{...s,[key]:!s[key]}:{...s,doors:{...s.doors,[key]:!s.doors[key]}}),{idx,env,angle,color})}catch{failed(true);status('');warn('WebGL 2 未启动，已切换至静态车图。')}
 const f=()=>expand(!!document.fullscreenElement);document.addEventListener('fullscreenchange',f)
 return()=>{api.current?.destroy();document.removeEventListener('fullscreenchange',f)}},[mounted])
 useEffect(()=>{api.current?.controls(systems)},[systems,mounted])
 useEffect(()=>{function escape(e:KeyboardEvent){if(e.code==='Escape'){setDrawer(false);panel(false)}}window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape)},[])
 const [custom,setCustom]=useState(''),[vinyl,vinylOn]=useState(true)
 useEffect(()=>{if(page===0)stage.current?.querySelector('.swatches button[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest',behavior:'smooth'})},[idx,page])
 function visit(i:number){
  location.hash=['preview','gallery','review'][i];setPage(i);window.scrollTo(0,0)
 }
 useEffect(()=>{const f=()=>setPage(pageFromURL());window.addEventListener('hashchange',f);return()=>window.removeEventListener('hashchange',f)},[])
 function select(i:number){stripes(false);setCustom('');setIdx(i);setColor(0);api.current?.livery(liveries[i]);if(!fail)warn('')}
 function scene(i:number){setEnv(i);warn('');api.current?.environment(scenes[i])}
 function go(id:string){setAngle(id);setAuto(false);if(mode==='walk'){changeMode('orbit');api.current?.setMode('orbit')}api.current?.go(id)}
 function setMode(m:Mode){stripes(false);if(m==='ride'){if(env===0)scene(2);setSystems(v=>({...v,power:true,doors:all(false),hatch:false,bonnet:false}))}setDrawer(false);changeMode(m);setSteer(0);setAngle(m==='ride'?'chase':'front');setAuto(false);api.current?.setMode(m);panel(false)}
 useEffect(()=>{
  function keys(e:KeyboardEvent){
   if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||page!==0||mode!=='ride'||e.target instanceof HTMLInputElement)return
   if(e.code==='KeyC')go(angle==='driver'?'chase':'driver')
   if(e.code==='KeyR')setMode('ride')
  }
  window.addEventListener('keydown',keys);return()=>window.removeEventListener('keydown',keys)
 },[angle,page,mode,env])
 function rotate(){if(cabin(angle)||mode!=='orbit'){setMode('orbit');go('front')}api.current?.rotate(!auto);setAuto(!auto)}
 function tune(a:number,b:number){setLum(a);setSun(b);api.current?.setLight(a,b)}
 async function copyLink(){
  const url=linkToPreset(idx,env,angle,color,systems)
  try{await navigator.clipboard.writeText(url);share('已复制预览链接');setTimeout(()=>share(''),2800)}
  catch{window.prompt('复制预览链接',url)}
 }
 async function toggle(){try{if(document.fullscreenElement)await document.exitFullscreen();else await stage.current?.requestFullscreen()}catch{warn('浏览器未允许全屏。')}}
 const l=liveries[idx],dark=env!==0&&!fail
 return <div className="app">
 <header><div className="logo"><svg width="39" height="33" viewBox="0 0 42 36" fill="none" aria-hidden="true"><path d="M2 18 19 1h8L10 18h9L34 4l6 6-23 23H8l10-10H7Z" fill="currentColor"/><path d="M23 33 39 17v8l-8 8Z" fill="#bf263b"/></svg><strong>华境 S</strong><span>完全版　·　涂装研究室 1.4.1</span></div>
 <nav>{['3D 预览','渲染图','对比'].map((n,i)=><button key={n} onClick={()=>visit(i)} aria-pressed={page===i}>{i===2?<Columns2/>:i===1?<Images/>:<Box/>}{n}</button>)}</nav>
 <div className="actions"><button className="switch-garage" onClick={onSwitchCar} title="切换到其他 11 辆完整车模">12 辆车型 <span>切换</span></button>{page===0&&<><button className="icon" aria-label="沉浸式 VR" title="沉浸式 VR · 握键切换六座及车外，扳机指向门盖操作" onClick={async()=>{try{await api.current?.vr()}catch(e){setVr((e as Error).message+' 请连接头显，开启 OpenXR 后在 HTTPS 或 localhost 重试。')}}}><Glasses/></button><button className="primary" disabled={fail} onClick={()=>api.current?.save()} title="导出当前视角 PNG"><Camera/><span>保存截图</span></button></>}</div></header>
 <div className="studio" ref={stage} hidden={page!==0}>
 <main className={'stage '+(dark||cabin(angle)?'dark ':'')+(drawer?'show-dash ':'')+(cabin(angle)?'in-car ':'')+(checks.some(v=>v.id===angle)||angle==='close'?'inspection ':'')+mode}>
 <div className="webgl" ref={host}/>{fail&&<img className="fallback" alt={l.name} src={asset('thumbs/'+l.id+'-hero.webp')}/>}
 <div className="caption"><div className="kicker"><i/>{custom?'LOCAL　/　仅在本机':l.code+'　/　'+l.subtitle}</div><h1>{custom|| (l.id==='BASE'?paints[color][0]:l.name)}</h1><div className="meta">{custom?'本地 UV 试贴':l.id==='BASE'?'原厂色 · 车身对照':l.id==='Grid'?'UV 分区检查':l.id==='Alloy'?'绯红车身　×　香槟金车顶':'丰川祥子　×　华境 S'}</div></div>
 <div className="toolgroup"><button className="controls-button" disabled={!mounted||fail||!!busy} aria-pressed={drawer} onClick={()=>{panel(false);setDrawer(!drawer)}}><CarFront/>车控</button><button className="icon" title="重置视角" onClick={()=>{setMode('orbit');go('front');tune(1,0);setSteer(0);api.current?.steer(0)}}><RotateCcw/></button><button className="icon" aria-pressed={auto} title="自动环绕" onClick={rotate}>{auto?<Pause/>:<Rotate3d/>}</button><button title="调整灯光和转向" className="icon" aria-pressed={settings} onClick={()=>{setDrawer(false);panel(!settings)}}><SlidersHorizontal/></button><button className="icon" title="全屏" onClick={toggle}>{full?<Minimize/>:<Maximize/>}</button></div>
 {drawer&&<CarControls look={go} state={systems} onChange={setSystems} speed={km} angle={angle} seat={id=>{go(id);setDrawer(false)}} close={()=>setDrawer(false)}/>}
 {settings&&<section className="settings"><div className="row"><strong>光照与转向</strong><button aria-label="关闭调整" onClick={()=>panel(false)}><X/></button></div>{[['亮度',lum,.4,1.95],['光源方位',sun,-3.14,3.14],['方向盘',steer,-1,1]].map(([n,v,m,x],i)=><label key={n}>{n}<input type="range" value={v} min={m} max={x} step=".01" onChange={e=>{let a=+e.target.value;i===0?tune(a,sun):i===1?tune(lum,a):(setSteer(a),api.current?.steer(a))}}/><output>{(+v).toFixed(2)}</output></label>)}<button onClick={()=>{tune(1,0);setSteer(0);api.current?.steer(0)}}>恢复默认</button><button aria-pressed={vinyl} onClick={()=>{api.current?.vinyl(!vinyl);vinylOn(!vinyl)}}>后三角窗贴花　{vinyl?'显示':'隐藏'}</button><div className="study"><strong>车身检查</strong><div>{checks.map(v=><button key={v.id} aria-pressed={angle===v.id} onClick={()=>{if(mode!=='orbit')setMode('orbit');go(v.id);panel(false)}}>{v.name}</button>)}</div><button aria-pressed={striped} onClick={()=>{stripes(!striped);panel(false)}}>{striped?'恢复车漆':'开启反射条纹'}</button></div><button onClick={copyLink} title="包含涂装、场景、预设视角、灯光和门窗状态" disabled={!!custom}>{custom?'本机图片无法分享':shared||'复制这套配置的链接'}</button><div className="upload"><label>试贴本机图片<input hidden type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{const f=e.target.files?.[0];e.target.value='';if(!f)return
 try{const b=await createImageBitmap(f);const valid=b.width===b.height&&b.width<=4096;b.close();if(!valid)throw Error()
 warn('');setCustom(f.name.slice(0,16));await api.current?.preview(f);panel(false)
 }catch{warn('请选择 4096 像素以内的正方形 UV 图。')}}}/></label><a download href={asset('textures/UV_Outline.svg')}>下载 UV 模板</a></div></section>}
 <div className="scenes">{scenes.map((p,i)=><button key={p.id} onClick={()=>scene(i)} aria-pressed={i===env} title={p.name}><span>{p.name}</span><b style={{backgroundImage:'url('+asset('hdr/'+p.hdr+'.webp')+')',filter:p.filter}}>{i===env&&<Check/>}</b></button>)}</div>
 {striped&&<button className="end-study" onClick={()=>stripes(false)}>反射条纹　×</button>}
 {busy&&!fail&&<div className="loading"><LoaderCircle/>{busy}</div>}
 {error&&<button className="message" onClick={()=>fail?location.reload():warn('')}>{error} {fail?'重新加载':'×'}</button>}
 {vrMsg&&<button className="message" onClick={()=>setVr('')}>{vrMsg}　×</button>}
 {!custom&&l.id==='BASE'&&<div className="paints">{paints.map(([n,col],i)=><button aria-label={n} key={n} title={n} aria-pressed={i===color} style={{background:col}} onClick={()=>{setColor(i);api.current?.livery(l,col)}}/>)}</div>}
 <div className="modes">{(['orbit','walk','ride'] as const).map((m,i)=><button aria-pressed={mode===m} key={m} onClick={()=>setMode(m)}>{[<Move3d/>,<Footprints/>,<CarFront/>][i]}{['环视','步行','试驾'][i]}</button>)}</div>
 {mode!=='orbit'&&<div className="drive"><strong>{mode==='ride'?!systems.power?'请先启动':openPanels(systems)?'请关门盖':(km<0?'R  ':'D  ')+Math.abs(km)+' km/h':'步行'}</strong><span>{mode==='ride'?'W 前进 · S 倒车 · A / D 转向 · 空格刹车 · C 切视角 · R 复位':'W A S D 移动 · 拖动视线'}</span><div>{(mode==='ride'?['KeyA','KeyW','KeyS','KeyD','Space']:['KeyA','KeyW','KeyS','KeyD']).map((k,i)=><button key={k} aria-label={['左','前','后','右','制动'][i]} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);api.current?.hold(k,true)}} onLostPointerCapture={()=>api.current?.hold(k,false)}>{[<ArrowLeft/>,<ArrowUp/>,<ArrowDown/>,<ArrowRight/>,'刹'][i]}</button>)}</div></div>}
 <div className="angles">{views.filter(v=>!checks.includes(v)&&(!cabin(v.id)||(v.id==='driver'&&!cabin(angle)))).map(v=><button key={v.id} aria-pressed={angle===v.id&&mode!=='walk'} onClick={()=>go(v.id)}>{v.name}</button>)}</div>
 {mode!=='walk'&&cabin(angle)&&<div className="interiorTabs">{views.filter(v=>cabin(v.id)).map(v=><button key={v.id} onClick={()=>go(v.id)} aria-pressed={v.id===angle}>{v.name}</button>)}</div>}
 {mode==='orbit'&&<div className="hint"><Mouse/>{cabin(angle)?'拖动环顾 · 按住右键放大 · 点击中控换屏':'双击开关门盖 · 拖动旋转 · 滚轮缩放 · 右键平移'}</div>}
 </main>
 <footer><div className="foot-title"><strong>车身涂装</strong><button className="stock" aria-pressed={!custom&&l.id==='BASE'} onClick={()=>select(liveries.findIndex(v=>v.id==='BASE'))}>原厂漆 · 5 色</button><span>{String(idx+1).padStart(2,'0')} / {String(liveries.length).padStart(2,'0')}</span><div/><button title="上一款" onClick={()=>select((idx+liveries.length-1)%liveries.length)}><ChevronLeft/></button><button title="下一款" onClick={()=>select((idx+1)%liveries.length)}><ChevronRight/></button></div>
 <div className="swatches" onWheel={e=>{if(Math.abs(e.deltaY)>Math.abs(e.deltaX))e.currentTarget.scrollLeft+=e.deltaY}}>{liveries.map((v,i)=><button key={v.id} aria-pressed={!custom&&idx===i} onClick={e=>{select(i);e.currentTarget.scrollIntoView({inline:'nearest',block:'nearest',behavior:'smooth'})}}><div><img src={asset('thumbs/'+v.id+'.webp')} alt=""/>{!custom&&idx===i&&<b><Check/></b>}</div><span>{v.name}</span></button>)}</div></footer>
 </div>{page===1&&<Gallery/>}{page===2&&<Compare idx={idx} open={i=>{select(i);visit(0);setMode('orbit');go('front')}}/>}
 </div>
}
