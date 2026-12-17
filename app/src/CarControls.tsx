import {X,Power,Lightbulb,TriangleAlert} from 'lucide-react'
import {all,doors,openPanels,type Controls,type Media} from './systems'
import {useState} from 'react'
import {views,cabin} from './config/assets'
type Props={state:Controls,onChange:(s:Controls)=>void,close:()=>void,speed:number,angle:string,seat:(v:string)=>void,look:(v:string)=>void}
export function CarControls({state:s,onChange,close,speed,angle,seat,look}:Props){
 const [tab,set]=useState(0)
 const busy=Math.abs(speed)>0
 const apply=(patch:Partial<Controls>)=>onChange({...s,...patch})
 return <aside className="dashboard" aria-label="车控面板">
 <div className="master"><strong>车辆控制 <small>1.4.1</small></strong>
 <button disabled={busy} aria-pressed={s.power} onClick={()=>apply({power:!s.power})}><Power/>{s.power?'已启动':'启动'}</button><button aria-label="关闭车控" onClick={close}><X/></button></div>
 <div className="subnav">{['开合','灯光','座舱'].map((l,i)=><button key={l} aria-pressed={tab===i} onClick={()=>set(i)}>{l}</button>)}</div>
 {tab===0&&<>
 {(['doors','windows'] as const).map((k,i)=><section key={k}>
 <div><b>{i?'车窗':'车门'}</b><button disabled={!i&&busy} onClick={()=>apply({[k]:all(!Object.values(s[k]).every(Boolean))})}>{Object.values(s[k]).every(Boolean)?'全部关闭':'全部打开'}</button></div>
 <div className="choice">{doors.map((d,j)=><button key={d} aria-label={['左前','右前','左后','右后'][j]+(i?'车窗':'车门')} disabled={!i&&busy} aria-pressed={s[k][d]} onClick={()=>apply({[k]:{...s[k],[d]:!s[k][d]}})}>{['左前','右前','左后','右后'][j]}<i/></button>)}</div></section>)}
 <div className="choice triple">{(['bonnet','hatch','shade'] as const).map((d,i)=><button key={d} disabled={i<2&&busy} aria-pressed={s[d]} onClick={()=>{apply({[d]:!s[d]});if(d==='shade'&&!busy&&angle!=='shadeView')look('shadeView');if(d==='bonnet'&&!s[d])look('front');if(d==='hatch'&&!s[d])look('back')}}>{['前盖','尾门','遮阳帘'][i]}<i/></button>)}</div>
 <div className="part-readout" aria-live="polite"><span>{Object.values(s.doors).filter(Boolean).length} / 4 门开启</span><span>{s.bonnet&&s.hatch?'前后盖开启':s.bonnet?'前盖开启':s.hatch?'尾门开启':'前后盖关闭'}</span><span>帘 · {s.shade?'遮光':'透光'}</span></div>
 <p>{busy?'停车后可开门、开盖或熄火。':openPanels(s)?'门盖已打开，关闭后可行驶。':s.shade?'遮阳帘已展开。':'天窗透光，点遮阳帘可遮光。'}</p>
 <div className="choice twins"><button disabled={busy} onClick={()=>{apply({doors:all(true),bonnet:true,hatch:true});seat('front')}}>六门全开</button><button disabled={busy} onClick={()=>{apply({doors:all(false),windows:all(false),bonnet:false,hatch:false,shade:false});if(angle==='shadeView')look('front')}}>全部复位</button></div>
 </>}
 {tab===1&&<>
 <section><div><b>前照灯与尾灯</b></div>
 <div className="choice">{(['off','auto','low','high'] as const).map((k,i)=><button key={k} disabled={!s.power} aria-pressed={s.lights===k} onClick={()=>apply({lights:k})}>{['关灯','自动','近光','远光'][i]}</button>)}</div></section>
 <div className="choice twins"><button className="hazard" aria-pressed={s.hazard} onClick={()=>apply({hazard:!s.hazard})}><TriangleAlert/>双闪</button>
 <button aria-pressed={s.cabin} onClick={()=>apply({cabin:!s.cabin})}><Lightbulb/>阅读灯</button></div>
 <p>{s.power?'切到雾夜，比较远近光在路面的范围。制动时尾灯会变亮。':'启动车辆可调节前照灯。双闪和阅读灯仍可用。'}</p>
 </>}
 {tab===2&&<>
 <section><div><b>切换座位</b></div><div className="choice seats">{views.filter(v=>cabin(v.id)&&v.id!=='lounge'&&v.id!=='shadeView').map(v=><button key={v.id} aria-pressed={v.id===angle} onClick={()=>seat(v.id)}>{v.name}</button>)}</div></section>
 <section><div><b>中控屏</b></div>
 <div className="choice triple">{(['home','map','player'] as Media[]).map((m,i)=><button key={m} disabled={!s.power} aria-pressed={s.media===m} onClick={()=>apply({media:m})}>{['主页','环道','短片'][i]}</button>)}</div></section>
 <p>拖动环顾，长按鼠标右键放大。点击车内中控屏也能切换内容。</p>
 </>}
 </aside>
}


