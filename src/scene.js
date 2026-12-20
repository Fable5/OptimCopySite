import * as T from 'three'
import { cards } from './cards.js'
import { spheres } from './spheres.js'
import { waves } from './waves.js'
import { studio } from './lighting.js'
import { ease, pose } from './motion.js'

export function start(canvas,mark){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false})
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.setClearColor(0x080808)
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,1,1000)
  const small=matchMedia('(max-width:930px), (max-aspect-ratio:11/10)')
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const low=navigator.hardwareConcurrency<=4 || (navigator.deviceMemory||8)<=4
  const objects={...cards(mark,renderer,low),balls:spheres(low),layers:[],key:studio(scene)}
  scene.add(...objects.pair,...objects.balls)
  const stage=canvas.parentElement
  const pointer=new T.Vector2(),target=new T.Vector2(),mouse=new T.Vector2(),ray=new T.Raycaster()
  let w,h,ratio,cap,paused=reduced.matches,frame=0,last=0,time=0,age=paused?2:0
  let nextTurn=14,flip=0,from=0,dest=0,turn=1,frames=0,total=0
  function resize(){
    if (!stage.clientWidth || !stage.clientHeight) return
    w=stage.clientWidth
    h=stage.clientHeight
    const mobile=small.matches
    const cardWidth=mobile?Math.min(w*.67,h*.61):Math.min(w*.337,h*.542)
    const dist=285
    camera.position.z=dist
    camera.focalPx=dist*cardWidth/90
    camera.cx=w*(mobile?.50:.728)
    camera.cy=h*(mobile?.49:.533)
    camera.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*camera.focalPx)))
    camera.setViewOffset(w,h,w/2-camera.cx,h/2-camera.cy,w,h)
    cap=Math.min(low?1.35:2,Math.max(1.5,devicePixelRatio),Math.sqrt(4e6/(w*h)))
    ratio=cap
    renderer.setPixelRatio(ratio)
    renderer.setSize(w,h,false)
    for(const g of objects.layers){
      g.children.forEach(o=>{o.geometry.dispose();o.material.dispose()})
      scene.remove(g)
    }
    objects.layers=[false,true].map(left=>waves(left,mobile,camera,w,h,low))
    scene.add(...objects.layers)
    request()
  }
  function request(){
    if(!frame && !document.hidden && !canvas.hidden) frame=requestAnimationFrame(render)
  }
  function render(now){
    frame=0
    const dt=last?Math.min(.1,(now-last)/1000):0
    last=now
    if(!w || !h) return
    if(!paused){
      time+=dt
      age+=dt
      pointer.lerp(target,1-Math.exp(-dt*4.8))
    }
    if(!paused && time>=nextTurn && !document.querySelector('dialog[open]')) rotate()
    turn=Math.min(1,turn+dt/1.65)
    flip=from+(dest-from)*ease(turn)
    pose(objects,camera,time,flip,pointer,small.matches,1-Math.pow(1-Math.min(1,age/1.85),4))
    renderer.render(scene,camera)
    if(!canvas.hasAttribute('data-ready')) canvas.dataset.ready=''
    if(age>2 && !paused && dt){
      total+=dt
      if(++frames===60){
        const next=total>1.36?Math.max(Math.min(cap,.85),ratio-.2):total<1.04?Math.min(cap,ratio+.1):ratio
        if(next!==ratio) renderer.setPixelRatio(ratio=next)
        frames=total=0
      }
    }
    if(!paused||turn<1) request()
    else last=0
  }
  function rotate(){
    if(turn<1)return
    nextTurn=time+16
    from=dest
    dest++
    if(dest===3){dest=1;from=0}
    turn=paused?1:0
    request()
  }
  function setPause(stop){
    paused=stop
    canvas.dataset.paused=String(paused)
    if(paused){turn=1;age=2}
    request()
  }
  function hit(e){
    const box=canvas.getBoundingClientRect()
    mouse.set((e.clientX-box.left)*2/w-1,1-(e.clientY-box.top)*2/h)
    ray.setFromCamera(mouse,camera)
    return ray.intersectObjects(objects.pair,true).length>0
  }
  window.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch')return
    target.set(2*e.clientX/innerWidth-1,1-2*e.clientY/innerHeight)
    if(e.target===canvas) canvas.style.cursor=hit(e)?'pointer':'default'
  })
  document.documentElement.addEventListener('pointerleave',()=>target.set(0,0))
  canvas.addEventListener('click',e=>{if(hit(e))rotate()})
  canvas.addEventListener('keydown',e=>{
    if(e.key!=='Enter' && e.key!==' ') return
    e.preventDefault()
    if(e.repeat) return
    if(e.key==='Enter') rotate()
    else setPause(!paused)
  })
  reduced.onchange=()=>setPause(reduced.matches)
  document.addEventListener('visibilitychange',()=>{
    cancelAnimationFrame(frame)
    frame=last=0
    request()
  })
  setPause(paused)
  resize()
  new ResizeObserver(()=>{if(w!==stage.clientWidth || h!==stage.clientHeight) resize()}).observe(stage)
}
