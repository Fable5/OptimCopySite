import * as T from 'three'
import { paperMaps, paper } from './paper.js'

function print(mark, back, width, anisotropy) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = Math.round(width / 1.8)
  const c = canvas.getContext('2d')
  c.scale(width/1800,canvas.height/1000)
  c.fillStyle = '#fff'
  c.fillRect(0,0,1800,1000)
  function label(msg,x,y,size,weight,tracking) {
    c.font = weight+' '+size+'px Onest'
    c.letterSpacing = tracking+'px'
    c.fillStyle = '#151414'
    c.fillText(msg,x,y)
  }
  if (!back) {
    c.drawImage(mark,232,335,360,332)
    label('OptimCopy',635,543,188,780,-10)
    label('ТИПОГРАФИЯ',652,647,52,580,22)
  } else {
    // Bleed the three process inks past the trim on the right.
    for(const [x,y,r,color] of [[1690,195,389,'#fbdc20'],[1500,637,377,'#e31a75'],[1780,952,423,'#0093dd']]){
      c.fillStyle=color
      c.beginPath()
      c.arc(x,y,r,0,Math.PI*2)
      c.fill()
    }
    label('OptimCopy',136,270,112,760,-6)
    label('+7 (495) 973-42-27',140,476,76,600,-2)
    label('zakaz@optimcopy.ru',140,574,72,490,-1)
    label('optimcopy.ru',140,666,72,490,-1)
    label('Москва, Бибиревская ул.,',140,827,60,480,-1)
    label('17Б, офис 5',140,902,60,480,-1)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = anisotropy
  return map
}

export function cards(mark,renderer,low) {
  const maps = paperMaps()
  const occluder = { value:new T.Matrix4() }
  const inks = [false,true].map(side=>print(mark,side,low?1536:2304,Math.min(8, renderer.capabilities.getMaxAnisotropy())))
  const shape = new T.Shape()
  const w=44.91,h=24.91,r=1.65
  shape.moveTo(-w+r,-h)
  shape.lineTo(w-r,-h)
  shape.absarc(w-r,-h+r,r,-Math.PI/2,0)
  shape.lineTo(w,h-r)
  shape.absarc(w-r,h-r,r,0,Math.PI/2)
  shape.lineTo(-w+r,h)
  shape.absarc(-w+r,h-r,r,Math.PI/2,Math.PI)
  shape.lineTo(-w,-h+r)
  shape.absarc(-w+r,-h+r,r,Math.PI,Math.PI*1.5)
  const core = new T.ExtrudeGeometry(shape, {depth:.36,bevelThickness:.09,bevelSize:.09,bevelSegments:3,curveSegments:8})
  core.translate(0,0,-.18)
  // Pull the caps into a separate UV layout. Each side has a unique print.
  const face = new T.ShapeGeometry(shape,8)
  const {uv,position} = face.attributes
  for(let i=0;i<position.count;i++) uv.setXY(i,position.getX(i)/90+.5,position.getY(i)/50+.5)
  const edge = new T.MeshStandardMaterial({color:0xc2bdbb,roughness:.88})
  core.setDrawRange(core.groups[1].start,core.groups[1].count)
  const pair = [0,1].map(index=>{
    const card = new T.Group()
    card.add(new T.Mesh(core,edge))
    for(let i=0;i<2;i++){
      const side = new T.Mesh(face,paper(inks[(i+index)%2],maps,index?occluder:null))
      side.rotation.x = i*Math.PI
      side.position.z = i?-.271:.271
      card.add(side)
    }
    return card
  })
  return {pair,occluder}
}
