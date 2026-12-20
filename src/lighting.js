import * as T from 'three'
export function studio(scene){
  scene.add(new T.HemisphereLight(0xfffaff,0xeeeaff,1.21))
  const key=new T.DirectionalLight(0xfffcf9,2.38)
  key.position.set(-.65,.85,1.25)
  const fill=new T.DirectionalLight(0xf8fbff,.7)
  fill.position.set(.9,-.35,.8)
  const rim=new T.DirectionalLight(0xfffafa,2.2)
  rim.position.set(1,1,-.45)
  scene.add(key,fill,rim)
  return key
}
