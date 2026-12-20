const { sin,cos,PI }=Math
export const ease=t=>t*t*t*(10+t*(-15+6*t))
export function pose({pair,occluder,balls,layers,key},camera,time,flip,pointer,mobile,enter){
  const u=time*PI/8
  const gap=Math.sin(flip%1*PI)**2
  const drift=sin(u)
  const lift=cos(2*u)
  const {x,y}=pointer
  const intro=1-enter
  const rocking=(1-cos(u))**3/8
  pair.forEach((card,i)=>{
    const dir=i?-1:1
    const z=dir*(13+31*Math.abs(Math.sin(flip*PI))+1.6*drift)
    const s=(camera.position.z-z)/camera.position.z
    const offset=i? (mobile?7:9):-6
    card.position.set((offset*(1-intro*.57)+dir*1.7*drift + x*dir*1.7)*s,
      dir*(22.4-14*intro+1.0*lift+2*gap+rocking*1.5+3.4*(1-cos(flip*PI))*.5)*s+y*dir*1.5,z)
    card.rotation.set(
      (i?.26:-.235)+y*.105+.062*drift+dir*rocking*.23+flip*PI,
      (i?-.058:.12)+x*.095+dir*.045*sin(u+.7)-dir*rocking*.22,
      (i?.205:-.245)*(1-intro*.68)+dir*.035*drift+dir*.1*rocking,'ZYX')
  })
  pair[0].updateMatrixWorld()
  occluder.value.copy(pair[0].matrixWorld).invert()
  const orbit=mobile?[[ -58,25,6.7,-56 ],[48,50,9.3,75],[-45,-34,6.1,62]]:
    [[-55,35,8.9,-59],[42,36,10.8,79],[-49,-31,6.8,62]]
  balls.forEach((ball,i)=>{
    const [bx,by,r,z]=orbit[i]
    const s=1-z/camera.position.z
    ball.scale.setScalar(r*s)
    ball.position.set((bx+cos(u+i)*1.8+x*z*.043)*s,(by+sin(u*2+i)*1.9+y*z*.045-3*intro)*s,z)
    ball.material.uniforms.phase.value=u*2+i*1.5+x*.43
  })
  layers.forEach(g=>g.userData.clock.value=u)
  key.position.x=-.65+.14*sin(u)+x*.12
}
