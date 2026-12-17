export const scenes=[
 {id:'studio',name:'白棚',hdr:'studio_small_09',yaw:1.18,exposure:1.12,env:1.17,key:'#fffaf3',rim:'#d9e4f9',power:2.2,sky:1,filter:'none'},
 {id:'beach',name:'海滩',hdr:'secluded_beach',yaw:1.01,exposure:1.04,env:.86,key:'#fff4da',rim:'#badffa',power:2.05,sky:1,filter:'none'},
 {id:'dusk',name:'落日',hdr:'zwartkops_straight_sunset',yaw:1.66,exposure:1.06,env:.85,key:'#ffcc9a',rim:'#ff8755',power:2.7,sky:.85,filter:'sepia(.5) saturate(1.8)'},
 {id:'bund',name:'外滩',hdr:'shanghai_bund',yaw:1.46,exposure:.93,env:.44,key:'#b7d8ff',rim:'#ff3b79',power:1.6,sky:.44,filter:'none'},
 {id:'neon',name:'霓虹',hdr:'neon_photostudio',yaw:1.03,exposure:1.03,env:.65,key:'#70aaff',rim:'#ff2c79',power:2.45,sky:.41,filter:'saturate(1.5) brightness(.75)'},
 {id:'midnight',name:'月夜',hdr:'rogland_moonlit_night',yaw:-2.35,exposure:.78,env:.24,key:'#86b2ff',rim:'#afcaff',power:1.45,sky:.086,filter:'brightness(.45) hue-rotate(170deg)'},
 {id:'fog',name:'雾夜',hdr:'rogland_moonlit_night',yaw:-1.16,exposure:.89,env:.18,key:'#98c1d5',rim:'#a8c7e2',power:.88,sky:.061,filter:'brightness(.7) saturate(.45) hue-rotate(143deg)'}
]
export type ScenePreset=typeof scenes[number]
