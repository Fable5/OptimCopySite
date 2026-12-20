import * as T from 'three'

// Analytic studio environment. A curved strip, softbox, dark flag and
// reflected sweep surround the glass; only the reflected light moves.
export function spheres(low){
  const sphere=new T.SphereGeometry(1,low?32:64,low?24:48)
  return [0x009bff,0xfb006e,0xffcb02].map((ink,i)=>{
    const mat=new T.ShaderMaterial({
      uniforms:{ink:{value:new T.Color(ink)},phase:{value:i}},
      vertexShader:`
        varying vec3 N, eye;
        void main(){
          N=normalMatrix*normal;
          vec4 pos=modelViewMatrix*vec4(position,1.);
          eye=-pos.xyz;
          gl_Position=projectionMatrix*pos;
        }`,
      fragmentShader:`
        varying vec3 N, eye;
        uniform vec3 ink;
        uniform float phase;
        float gauss(float x,float s){return exp(-x*x/s);}
        void main(){
          vec3 n=normalize(N),v=normalize(eye);
          float mu=max(0.,dot(n,v));
          vec3 r=reflect(-v,n);
          float side=dot(n,normalize(vec3(-.72,.83,.08)));
          float sweep=r.y-.27*sin(3.*r.x+phase)-.19*r.z;
          float strip=gauss(sweep-.55,.033)*smoothstep(.0,.85,-r.x+.34);
          float rim=pow(1.-mu,2.1);
          float edge=pow(1.-mu,.67);
          float key=pow(max(0.,dot(r,normalize(vec3(-.66,.72,.24)))),12.);
          float bounce=gauss(sweep+.68,.018)*smoothstep(-.4,.8,r.x);
          float band=gauss(mu-.43-.19*sin(n.x*3.+phase),.021);
          vec3 body=ink*(.04+.72*edge+.25*side*side+.48*max(-side,0.));
          body*=.65+.35*smoothstep(-.45,.65,sweep);
          body+=ink*(.82*band+.55*key+.56*bounce);
          vec3 sheen=mix(ink,vec3(.82,.93,1.),.54+.23*sin(phase+n.y*3.));
          body+=sheen*(strip*.53+key*.44+rim*.68);
          body+=vec3(.94,.97,1.)*(pow(key,5.)*.67+rim*.2);
          body+=mix(ink,ink.brg,.16)*gauss(sweep+.53,.012)*.4;
          gl_FragColor=vec4(body,1.);
          #include <colorspace_fragment>
        }`
    })
    return new T.Mesh(sphere,mat)
  })
}
