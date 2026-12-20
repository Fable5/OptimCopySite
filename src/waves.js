import * as T from 'three'

// A narrow veil just behind a paper edge. The depth buffer clips it against
// the nearer sheets and the cards, leaving the rest of the hero untouched.
function mist(line, camera, ref, layer, left, clock) {
  const steps=line.length-1
  const geo=new T.PlaneGeometry(1,1,steps,1)
  const position=geo.attributes.position
  const z=-117+layer*10
  const scale=(camera.position.z-z)/camera.focalPx
  const reach=ref*(layer===1 ? .19 : .083)
  for(let j=0;j<=steps;j++){
    const tangent=line[Math.min(j+1,steps)].clone().sub(line[Math.max(0,j-1)]).normalize()
    const inward=new T.Vector2(tangent.y,-tangent.x).lerp(new T.Vector2(left?.48:-.6,-1),.76)
    for(let k=0;k<2;k++){
      const p=line[j].clone().addScaledVector(inward,k?-.025*ref:reach)
      position.setXYZ(j+k*(steps+1),(p.x-camera.cx)*scale,(camera.cy-p.y)*scale,z)
    }
  }
  const material=new T.ShaderMaterial({
    transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true,
    uniforms:{
      clock,
      tint:{value:new T.Color(layer===1?(left?0x508bb0:0xad4273):0xba9986)},
      density:{value:layer===1 ? (left ? .22 : .32) : .14}
    },
    vertexShader:`
      uniform float clock;
      varying vec2 coord;
      void main(){
        coord=uv;
        vec3 p=position;
        p.xy+=vec2(1.7,1.15)*sin(p.x*.023+p.y*.029+clock+p.z*.034);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform float clock, density;
      uniform vec3 tint;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise2(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=coord*vec2(10.,3.);
        p+=vec2(.38*sin(clock),.25*cos(clock));
        float drift=noise2(p);
        p.y+=1.3*drift;
        float wisp=.52*drift+.33*noise2(p*2.2)+.15*noise2(p*5.1);
        float depth=1.-smoothstep(.06,.97,coord.y);
        float envelope=smoothstep(.0,.15,coord.y)*depth*depth
          *smoothstep(.0,.1,coord.x)*smoothstep(.0,.1,1.-coord.x);
        float alpha=density*envelope*(.16+1.5*wisp*wisp);
        gl_FragColor=vec4(tint,alpha);
        #include <colorspace_fragment>
      }`
  })
  return new T.Mesh(geo,material)
}

// Each sheet follows a custom cut line. Bend across the sheet in depth,
// keeping the silhouette in frame even on very wide screens.
export function waves(left, mobile, camera, width, height, low){
  const group = new T.Group()
  const ref = mobile?width:Math.min(height,width*.72)
  const curves = left ? [
    [-.11,.48, .016,.69, -.048,.935, .112,.902, .239,.875, .199,.972,.369,1.04],
    [-.10,.51, .01,.721, -.028,.94, .102,.921, .228,.90, .178,1.008,.364,1.053],
    [-.11,.55, .013,.78, -.03,.958, .096,.94, .205,.926, .181,1.02,.36,1.09],
    [-.11,.603, .007,.804, -.024,.966, .088,.96, .18,.95, .18,1.05,.34,1.12],
    [-.11,.68, -.022,.85, -.009,.991, .088,.984, .183,.977, .16,1.06,.33,1.19]
  ] : [
    [.35,1.21, .539,.59, .764,1.12, .832,.66, .89,.238, .95,.57, 1.042,.132],
    [.36,1.235, .60,.59, .769,1.166, .866,.68, .94,.302, .966,.62, 1.084,.112],
    [.39,1.23, .62,.65, .803,1.21, .887,.706, .94,.39, .985,.65, 1.101,.187],
    [.44,1.23, .633,.71, .852,1.23, .908,.75, .942,.46, 1.04,.63, 1.11,.35],
    [.49,1.21, .67,.78, .88,1.245, .94,.79, .98,.55, 1.07,.61, 1.13,.49],
    [.515,1.27, .70,.814, .90,1.28, .967,.85, .993,.685, 1.10,.7, 1.16,.52]
  ]
  const inks=left?[0x005088,0x009fea,0xfee020,0xa00449,0xeb006f]:
    [0x880039,0xf00869,0xb3004e,0xffd21a,0x0071b9,0x00b0f3]
  const clock={value:0}
  const steps=low?72:144, rows=low?10:22
  const lines=curves.map(points=>{
    const segments=[]
    for(let i=0;i<points.length-2;i+=6){
      const ps=[]
      for(let j=i;j<=i+6;j+=2){
        let x=points[j], y=points[j+1]
        if(mobile){
          x=left?x*1.35:1-(1-x)*1.1
          y=left?1-(1-y)*1.65:1-(1-y)*.91
        }
        ps.push(new T.Vector2(x*width,y*height))
      }
      segments.push(new T.CubicBezierCurve(...ps))
    }
    const path=new T.CurvePath()
    segments.forEach(s=>path.add(s))
    return path.getSpacedPoints(steps)
  })
  lines.forEach((line,i)=>{
    if(i===1 || (!low && i===3)) group.add(mist(line,camera,ref,i,left,clock))
    const geo=new T.PlaneGeometry(1,1,steps,rows)
    const {position,uv}=geo.attributes
    for(let j=0;j<=steps;j++){
      const tangent=line[Math.min(steps,j+1)].clone().sub(line[Math.max(j-1,0)]).normalize()
      const outward=new T.Vector2(-tangent.y,tangent.x).lerp(new T.Vector2(left?-.55:.6,1),.59)
      const next=lines[i+1]
      let gap=ref*.17
      if(next){
        gap=Math.min(...next.map(p=>p.distanceTo(line[j])))
      }
      for(let k=0;k<=rows;k++){
        const d=(k/rows)**1.45*.45*ref
        const pt=line[j].clone().addScaledVector(outward,d)
        // Keep the entire fold inside its own depth band, clear of the mist.
        const z=-112+i*10+2.3*Math.sin(j/steps*17+i*.4)-2.1*Math.cos(d/ref*27+j/steps*10)
        const scale=(camera.position.z-z)/camera.focalPx
        const idx=j+k*(steps+1)
        position.setXYZ(idx,(pt.x-camera.cx)*scale,(camera.cy-pt.y)*scale,z)
        uv.setXY(idx,d/ref,gap/ref)
      }
    }
    geo.computeVertexNormals()
    const material=new T.ShaderMaterial({
      side:T.DoubleSide,
      uniforms:{clock,tone:{value:new T.Color(inks[i])}},
      vertexShader:`
        uniform float clock;
        varying vec2 cut;
        varying vec3 pos, surface;
        void main(){
          cut=uv;
          surface=normal;
          pos=position;
          pos.xy+=vec2(1.7,1.15)*sin(position.x*.023+position.y*.029+clock+position.z*.034);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
        }`,
      fragmentShader:`
        varying vec2 cut;
        varying vec3 pos, surface;
        uniform vec3 tone;
        void main(){
          vec3 n=normalize(surface)*sign(surface.z);
          float l=max(.0,dot(n,normalize(vec3(-.56,.86,.54))));
          float d=cut.x;
          float ao=smoothstep(-.002,.049,cut.y-d);
          float fold=.7+.31*sin(pos.x*.075-pos.y*.043+pos.z*.12);
          float edge=1.-smoothstep(.0,.0019,d);
          float noise=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
          vec3 color=tone*(.47+.88*l)*(.43+.72*fold)*(.09+.91*ao);
          color+=edge*(tone*.42+vec3(.035));
          color*=1.+noise*.071;
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`
    })
    group.add(new T.Mesh(geo,material))
  })
  group.userData.clock=clock
  return group
}
