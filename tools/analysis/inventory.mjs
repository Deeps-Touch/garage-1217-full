import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { MeshoptDecoder } from 'meshoptimizer'
import fs from 'node:fs'
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder})
const base='E:/Blender All/工程/'
const srcs={
 'aito-m9':base+'1217_车库与赛道实验室/app/public/models/cars/aito-m9.glb',
 'aito-m7':base+'1217_车库与赛道实验室/app/public/models/cars/aito-m7.glb',
 'xiaomi-yu7':base+'1217_车库与赛道实验室/app/public/models/cars/xiaomi-yu7.glb',
 'maextro-s800':base+'1217_车库与赛道实验室/app/public/models/cars/maextro-s800.glb',
 'maextro-v800':base+'1217_车库与赛道实验室/app/public/models/cars/maextro-v800.glb',
 'xiaomi-su7-ultra':base+'1217_车库模型图鉴/assets-src/extras/xiaomi-su7-ultra/source/xiaomi_su7_ultra_nurburgring.glb',
 'xiaomi-skynomad':base+'1217_车库模型图鉴/assets-src/extras/xiaomi-skynomad/source/Xiaomi_SkyNomad_N90_Explorer_2026_Owner_Build_Sketchfab.glb',
 'lamborghini-aventador':base+'1217_车库模型图鉴/assets-src/extras/lamborghini-aventador/source/lamborghini_aventador_lp750-4_sv.glb',
 'mercedes-s580':base+'1217_车库模型图鉴/assets-src/extras/mercedes-s580/source/2021_mercedes-benz_s-class_maybach.glb',
 'amg-w14':base+'1217_车库模型图鉴/assets-src/extras/amg-w14/source/f1_2023_mercedes_amg_w14_e_performance_s1.glb',
 'porsche-992-gt3r':base+'1217_车库模型图鉴/assets-src/extras/porsche-992-gt3r/source/porsche_992_gt3_r.glb',
}
const out={}
for(const [id,src] of Object.entries(srcs)){
 const doc=await io.read(src); const root=doc.getRoot(); const nodes=root.listNodes(); const mats=root.listMaterials();
 let tris=0,meshCount=0; const groups={}
 for(const n of nodes){ const mesh=n.getMesh(); if(!mesh)continue; meshCount++; let t=0; for(const p of mesh.listPrimitives()){const idx=p.getIndices();t+=idx?idx.getCount()/3:p.getAttribute('POSITION').getCount()/3} tris+=t
  const nm=n.getName()||''; let g='other'; if(/interior|seat|cabin|dashboard|cockpit|console|steer|headrest|armrest|airbag|backseat|bench|rear.*seat/i.test(nm)) g='interior'; if(/glass|window|windshield|windscreen/i.test(nm))g='glass'; if(/wheel|tyre|tire|rim|brake|caliper|rotor|disc/i.test(nm)) g='wheel'; if(/door|hatch|tailgate|bonnet|hood|trunk|roof/i.test(nm))g='bodyPart'; if(!groups[g])groups[g]=[]; if(groups[g].length<15)groups[g].push(`${nm} (${Math.round(t)}t)`)
 }
 for(const [g,arr] of Object.entries(groups))console.log(`\n[${id}] ${g} ${arr.length}:\n  `+arr.join('\n  '))
 console.log(`[${id}] meshes=${meshCount} tris=${Math.round(tris)} mats=${mats.length} materials: ${mats.slice(0,18).map(m=>m.getName()).join(', ')}`)
 out[id]={src,meshes:meshCount,tris:Math.round(tris),materials:mats.map(m=>m.getName()),groups}
}
fs.writeFileSync('../../reports/models-inventory.json',JSON.stringify(out,null,1))
