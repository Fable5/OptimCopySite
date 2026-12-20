import * as T from 'three'
import {OBB} from 'three/addons/math/OBB.js'
import {pose} from './src/motion.js'
const pair=[new T.Group(),new T.Group()]
const stub={pair,occluder:{value:new T.Matrix4()},balls:[],layers:[],key:new T.DirectionalLight()}
const dim=new T.Vector3(45,25,.27)
const boxes=pair.map(()=>new OBB())
let errors=0,poses=0
for(const mobile of [false,true])for(const x of [-1,0,1])for(const y of [-1,0,1]){
 for(let t=0;t<16;t+=.2){
  for(let f=0;f<=100;f+=2){
    pose(stub,{position:{z:285}},t,f*.01,{x,y},mobile,Math.min(1,t/.5))
    pair.forEach((card,i)=>{
      const box=boxes[i]
      box.center.copy(card.position)
      box.halfSize.copy(dim)
      box.rotation.setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(card.quaternion))
    })
    poses++
    if(boxes[0].intersectsOBB(boxes[1])){
      if(errors++<3) console.log({mobile,x,y,t,f})
    }
  }
 }
}
console.log({errors,poses})
if(errors)process.exitCode=1
