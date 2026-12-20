import * as T from 'three'

// A tile of pressed fibres. Derivatives of the same height field control
// light scatter, grain and gloss so the texture stays fixed to the sheet.
export function paperMaps(){
  const n=512, count=n*n
  let seed=873
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5
  const heights=Float32Array.from({length:count},rand)
  const at=(x,y)=>(x&511)+((y&511)<<9)
  for(let i=0;i<45000;i++){
    const x=rand()*n, y=rand()*n, a=rand()*6.28, strength=rand()*.83
    for(let k=0;k<8;k++) heights[at(x+k*Math.cos(a),y+k*Math.sin(a))]+=strength
  }
  const normals=new Uint8Array(count*4), rough=new Uint8Array(count*4)
  for(let i=0;i<count;i++){
    const x=i%n,y=i>>9
    const u=heights[at(x-1,y)]-heights[at(x+1,y)]
    const v=heights[at(x,y-1)]-heights[at(x,y+1)]
    const scale=126/Math.hypot(u,v,1.3)
    normals.set([128+u*scale,128+v*scale,128+1.3*scale,255],i*4)
    rough.set([0,Math.min(255,215+heights[i]*33),0,255],i*4)
  }
  return [normals,rough].map(data=>{
    const tex=new T.DataTexture(data,n,n)
    tex.wrapS=tex.wrapT=T.RepeatWrapping
    tex.repeat.set(2.42,1.35)
    tex.generateMipmaps=true
    tex.magFilter=T.LinearFilter
    tex.minFilter=T.LinearMipmapLinearFilter
    tex.needsUpdate=true
    return tex
  })
}

export function paper(map,[normalMap,roughnessMap],shadow){
  const mat=new T.MeshStandardMaterial({map,normalMap,roughnessMap,normalScale:new T.Vector2(.62,.62),roughness:.98})
  mat.customProgramCacheKey=()=>shadow?'lower':'upper'
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='varying vec3 worldPos;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      #include <project_vertex>
      worldPos = (modelMatrix * vec4(position,1.)).xyz;`)
    if(shadow) shader.uniforms.blocker=shadow
    shader.fragmentShader='varying vec3 worldPos; uniform mat4 blocker;\n'+shader.fragmentShader
      .replace('#include <map_fragment>', 'diffuseColor *= texture2D(map,vMapUv,-.58);')
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float varnish = 1.-smoothstep(.72,.93,min(diffuseColor.r,min(diffuseColor.g,diffuseColor.b)));
        roughnessFactor = mix(roughnessFactor, .43, varnish);
      `).replace('#include <opaque_fragment>',`
        // Large softbox falloff and a slight cool bounce at the far edge.
        float falloff = clamp(.52 + (worldPos.x-worldPos.y)*.006,0.,1.);
        outgoingLight *= mix(vec3(.898,.895,.883),vec3(.57,.58,.605),falloff);
        float fibre=texture2D(roughnessMap,vRoughnessMapUv,-.36).g-.84;
        outgoingLight=min(outgoingLight,vec3(.895))*(1.+fibre*.58);
        outgoingLight*=1.-.18*smoothstep(.495,.5,abs(vMapUv.y-.5));
        ${shadow?`
          // Project the upper sheet into its own local frame along the key light.
          vec3 q=(blocker*vec4(worldPos,1.)).xyz;
          vec3 ray=mat3(blocker)*vec3(-.18,.35,1.);
          float t=-q.z/max(.08,abs(ray.z))*sign(ray.z);
          vec2 b=abs(q.xy+t*ray.xy)-vec2(43.4,23.4);
          float d=length(max(b,0.))+min(max(b.x,b.y),0.)-1.6;
          float width=1.+abs(t)*.32;
          float occ=(1.-smoothstep(-width,width*1.5,d))*smoothstep(0.,2.,t);
          outgoingLight*=1.-occ*.87;
        `:''}
        #include <opaque_fragment>`)
  }
  return mat
}
