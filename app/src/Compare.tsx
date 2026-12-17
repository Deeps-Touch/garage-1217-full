import {useState} from 'react'
import {asset,liveries as motion} from './config/assets'
import {Download,ArrowRight,ArrowLeftRight} from 'lucide-react'
import stills from './config/stills.json'
const liveries=[...motion,...stills]
type Score={score?:string,keep?:string,edit?:string}
const store='huajingS.review.v1'
const sources:Record<string,string>={Subaru:'安和昴',Asuka:'明日香',Tianyi:'洛天依',Miku:'初音未来',Azur:'PI_005',Nocturne:'PI_057',Scarlet:'PI_058',Alloy:'实车双色',G:'原稿 + PI_059',H:'PI_003',I:'PI_036',J:'PI_059 / 061',A:'PI_040',B:'PI_056',C:'PI_035',D:'PI_017',E:'PI_035',F:'PI_040',Plus:'原稿',V00:'原稿',BASE:'原厂',Grid:'棋盘'}
const initial=():Record<string,Score>=>{try{return JSON.parse(localStorage.getItem(store)||'{}')||{}}catch{return {}}}
export function Compare({idx,open}:{idx:number,open:(i:number)=>void}){
 const [pair,setPair]=useState(()=>location.hash==='#still-review'?[motion.length,motion.length+1]:[idx,idx===0?1:0]),[angle,view]=useState(0),[data,save]=useState(initial),[alert,message]=useState('')
 const [cycle,round]=useState(''),[pic,subject]=useState(''),[min,threshold]=useState(''),[large,zoom]=useState('')
 const filtered=liveries.map((l,i)=>({l,i})).filter(({l})=>(!cycle||l.code.startsWith(cycle))&&(!pic||sources[l.id]===pic)&&(!min||Number(data[l.id]?.score||0)>=Number(min)))
 function update(id:string,v:Score){
  const next={...data,[id]:{...data[id],...v}};save(next)
  try{localStorage.setItem(store,JSON.stringify(next))}catch{message('当前浏览器限制本地存储，请在离开前导出。')}
 }
 function download(){
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(liveries.map(l=>({id:l.id,name:l.name,...data[l.id]})),null,2)],{type:'application/json'}));a.download='HuajingS-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
 }
 async function restore(f:File){
  try{
   const list=JSON.parse(await f.text());if(!Array.isArray(list))throw Error()
   const next={...data};let count=0
   for(const item of list){
    if(!liveries.some(l=>l.id===item?.id))continue
    const s:Score={};if(/^(10|[1-9])$/.test(item.score))s.score=String(item.score)
    for(const k of ['keep','edit'] as const)if(typeof item[k]==='string')s[k]=item[k].slice(0,600)
    if(Object.keys(s).length){next[item.id]={...next[item.id],...s};count++}
   }
   save(next);localStorage.setItem(store,JSON.stringify(next));message('已合并 '+count+' 条评审记录。')
  }catch{message('未能读取记录，请选择本页导出的 JSON。')}
 }
 return <div className="gallery compare"><div className="gal-head"><div><small>HUÁJÌNG S　 /　 DESIGN REVIEW</small><h1>同角度对比</h1></div><button className="primary" onClick={download}><Download/>导出评审</button></div>
 <div className="compare-tabs">{['左侧','右侧','前斜','后斜','机盖','尾门','后三角窗'].map((n,i)=><button key={n} aria-pressed={i===angle} onClick={()=>view(i)}>{n}</button>)}<button title="交换位置" onClick={()=>setPair([pair[1],pair[0]])}><ArrowLeftRight/></button></div>
 <div className="duo">{pair.map((i,n)=>{
 const l=liveries[i],d=data[l.id]||{}
 return <article key={n}><div className="row"><select aria-label={'方案 '+(n+1)} value={i} onChange={e=>setPair(pair.map((v,k)=>k===n?+e.target.value:v))}>{liveries.map((v,k)=><option key={v.id} value={k}>{v.code}　{v.name}</option>)}</select>{i<motion.length?<button onClick={()=>open(i)}>进入 3D <ArrowRight/></button>:<button onClick={()=>zoom(l.id)}>静态大图 <ArrowRight/></button>}</div>
 <button className="inspect" aria-label={'查看大图 '+l.name} onClick={()=>zoom(l.id)}><img alt={l.name} src={asset('proofs/'+l.id+'-'+angle+'.webp')}/></button>
 <div className="row grade"><label>喜欢程度　<select aria-label={l.name+'评分'} value={d.score||''} onChange={e=>update(l.id,{score:e.target.value})}><option value="">未评</option>{Array.from({length:10},(_,k)=><option key={k} value={k+1}>{k+1} / 10</option>)}</select></label><small>{l.subtitle}</small></div>
 {(['keep','edit'] as const).map((k,j)=><label className="feedback" key={k}>{j?'想修改':'想保留'}<input aria-label={l.name+(j?'想修改':'想保留')} value={d[k]||''} maxLength={600} placeholder={j?'例如，门把手附近的装饰再少一点':'例如，保留后门的脸部比例'} onChange={e=>update(l.id,{[k]:e.target.value})}/></label>)}
 </article>})}</div>
 <div className="filters"><strong>替换右侧方案</strong>
 <select aria-label="轮次" value={cycle} onChange={e=>round(e.target.value)}><option value="">全部轮次</option><option value="V00">原稿与延展</option><option value="01">第一轮</option><option value="02">第二轮</option><option value="03">第三轮</option><option value="04">第四轮</option><option value="05">角色车贴</option></select>
 <select aria-label="主图" value={pic} onChange={e=>subject(e.target.value)}><option value="">全部主图</option>{[...new Set(Object.values(sources))].map(p=><option key={p}>{p}</option>)}</select>
 <select aria-label="最低评分" value={min} onChange={e=>threshold(e.target.value)}><option value="">全部评分</option>{Array.from({length:10},(_,k)=><option key={k} value={k+1}>{k+1} 分及以上</option>)}</select></div>
 <div className="picks">{filtered.map(({l,i})=><button aria-pressed={i===pair[1]} onClick={()=>setPair([pair[0],i])} key={l.id}><img alt="" src={asset('thumbs/'+l.id+'.webp')}/>{l.name}　{data[l.id]?.score||'–'}</button>)}{!filtered.length&&<p>暂无匹配方案，可放宽筛选条件。</p>}</div>
 {large&&<button autoFocus className="review-zoom" onClick={()=>zoom('')} onKeyDown={e=>{if(e.key==='Escape')zoom('')}} title="点击关闭大图"><img alt={large} src={asset('proofs/'+large+'-'+angle+'.webp')}/><span>点按关闭　×</span></button>}
 <div className="review-bottom">设计预览，不能直接下料。评审只保存在当前浏览器，可导出 JSON 带到其他设备。<label>导入评审<input hidden type="file" accept=".json" onChange={e=>{const f=e.target.files?.[0];if(f)restore(f);e.target.value=''}}/></label></div><p role="status">{alert}</p>
 </div>
}
