import * as THREE from './vendor/three.module.js';
import { EXPERIENCE } from './tuning.js';

const ease=(t,a,b)=>THREE.MathUtils.smoothstep(t,a,b);

// A transparent sky dissolves from the live forest to the real course globe.
// Streak length and colour change as the tracking camera gains altitude.
function atmosphere(){
  const sky=new THREE.Scene();
  const uniforms={time:{value:0},aspect:{value:1}};
  sky.add(new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({
    uniforms,transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 vUv;
      void main(){vUv=uv;gl_Position=vec4(position.xy,.999,1.);}`,
    fragmentShader:`
      varying vec2 vUv;
      uniform float time, aspect;
      float hash(vec2 v){return fract(sin(dot(v,vec2(35.652,84.531)))*5773.553);}
      float stars(vec2 p,float speed,float stretch){
        p.y+=time*speed;
        vec2 cell=floor(p);
        vec2 d=fract(p)-.16-.68*vec2(hash(cell),hash(cell+7.37));
        d.y/=stretch;
        return (1.-smoothstep(.0,.041,length(d)))*smoothstep(.28,1.,hash(cell+2.617));
      }
      void main(){
        float t=time;
        float h=vUv.y;
        vec2 p=(vUv-.5)*vec2(aspect,1.);
        float night=smoothstep(.30,.67,t+.155*(h-.45));
        vec3 dawn=mix(vec3(1.,.71,.46),vec3(.18,.54,.68),smoothstep(0.,.96,h));
        vec3 color=mix(dawn,vec3(.024,.069,.155),night);
        color+=vec3(.97,.35,.16)*exp(-18.*dot(p+vec2(.31,.21),p+vec2(.31,.21)))*(1.-night);
        float glow=exp(-7.*abs(h+4.6*(t-.52)+.2*p.x));
        color+=glow*vec3(.11,.32,.42);
        float tail=1.+5.*sin(3.14159*smoothstep(.41,.74,t));
        vec2 pos=mat2(.992,.124,-.124,.992)*p;
        color+=(stars(pos*21.,48.,tail)*.72+stars(pos*39.,22.,1.)*.36)*night;
        float opacity=smoothstep(.09,.26,t)*(1.-smoothstep(.58,.80,t));
        gl_FragColor=vec4(color,opacity);
      }`
  })));
  return {sky,uniforms};
}

function makeRocket() {
  const ship=new THREE.Group();
  const paint=color=>new THREE.MeshStandardMaterial({color,flatShading:true,roughness:.52});
  const cream=paint(0xffedc5),orange=paint(0xe04724),teal=paint(0x116964),metal=paint(0x183847),gold=paint(0xffaf40);
  const add=(geometry,mat,y,z=0)=>{
    const m=new THREE.Mesh(geometry,mat);
    m.position.set(0,y,z);ship.add(m);return m;
  };
  function hull(points,mat){
    add(new THREE.LatheGeometry(points.map(([r,y])=>new THREE.Vector2(r,y)),24),mat,0);
  }
  hull([[.34,-1.06],[.485,-.4],[.50,.29],[.47,.65],[.405,.9]],cream);
  hull([[.407,.895],[.326,1.16],[.216,1.4],[.072,1.61],[0,1.66]],orange);
  hull([[.425,.845],[.409,.906]],gold);
  hull([[.373,-.937],[.407,-.801]],teal);
  hull([[.32,-1.197],[.32,-1.02]],gold);
  hull([[.314,-1.42],[.219,-1.19],[.23,-1.16]],metal);
  hull([[.333,-1.443],[.313,-1.377]],orange);
  // Swept, bevelled stabilisers spaced around the fuselage.
  const wing=new THREE.Shape();
  wing.moveTo(.29,-1.08);wing.lineTo(.77,-1.52);wing.lineTo(.79,-.99);
  wing.quadraticCurveTo(.77,-.56,.435,-.21);wing.lineTo(.29,-1.08);
  const fins=new THREE.ExtrudeGeometry(wing,{depth:.105,bevelThickness:.018,bevelSize:.026,bevelSegments:2});
  for(let n=0;n<4;n++){
    const fin=add(fins,orange,0);fin.rotation.y=n*Math.PI/2;
  }
  // Brass porthole, recessed sea-glass window, and a curved catchlight.
  add(new THREE.TorusGeometry(.232,.051,8,32),gold,.29,.479);
  add(new THREE.TorusGeometry(.195,.022,8,32),metal,.29,.492);
  add(new THREE.SphereGeometry(.19,24,15),paint(0x176584),.29,.495).scale.z=.43;
  add(new THREE.TorusGeometry(.125,.015,6,14,1.35),new THREE.MeshBasicMaterial({color:0xbfffff}),.29,.56).rotation.z=1.34;
  const stud=new THREE.SphereGeometry(.021,8,6);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6;
    add(stud,metal,.29+.235*Math.sin(a),.531).position.x=.235*Math.cos(a);
  }
  const flames=[];
  for(const [radius,length,color,opacity] of [[.32,1.83,0xff6331,.7],[.274,1.38,0xffb735,.94],[.18,.91,0xfff5bd,1]]){
    const flame=add(new THREE.ConeGeometry(radius,length,12).translate(0,length/2,0),
      new THREE.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false,toneMapped:false}),-1.41);
    flame.rotation.x=Math.PI;flame.renderOrder=flames.length+1;flames.push(flame);
  }
  const light=new THREE.PointLight(0xff9445,5,3);
  light.position.set(0,-1.72,.33);ship.add(light);
  return {ship,flames,light};
}

export function createFlight(){
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(40,1,.1,60);
  camera.position.z=12;
  const {sky,uniforms}=atmosphere();
  const {ship,flames,light}=makeRocket();
  const sun=new THREE.DirectionalLight(0xffe2ac,3.65);
  sun.position.set(-4,5,3);
  const rim=new THREE.DirectionalLight(0x91dfff,3.15);
  rim.position.set(3,2,-4);
  scene.add(ship,sun,rim,new THREE.HemisphereLight(0xfdeed8,0x799abb,1.8));
  const rock=new THREE.IcosahedronGeometry(1,1);
  // Layers of sunlit clouds pass at different distances from the camera.
  const clouds=Array.from({length:15},(_,i)=>{
    const group=new THREE.Group(),mat=new THREE.MeshStandardMaterial({color:0xffeed0,flatShading:true,transparent:true});
    for(let j=0;j<6;j++){
      const puff=new THREE.Mesh(rock,mat),size=1+Math.sin(j*2.35+i)*.39;
      puff.position.set(j*1.18-2.95,.51*Math.sin(j+i),0);
      puff.scale.set(1.39*size,size*.8,size);
      group.add(puff);
    }
    group.position.set((i%2?-1:1)*(4.1+Math.sin(i)*1.7),0,-1-(i%4)*2.6);
    scene.add(group);
    return {group,mat};
  });
  const smoke=Array.from({length:54},(_,i)=>{
    const puff=new THREE.Mesh(rock,new THREE.MeshBasicMaterial({color:i%3?0xffe5bb:0xffb76d,transparent:true,depthWrite:false}));
    scene.add(puff);return puff;
  });
  let t=0;
  function pose(time,aspect){
    const climb=ease(time,0,.255),turn=ease(time,.29,.88);
    return {
      x:aspect*(-.125*Math.sin(turn*Math.PI)+6.6*turn**4),
      y:-6+climb*5.95+.145*Math.sin(time*16)+turn*3.76,
      tilt:.045*Math.sin(time*13)-turn*1.29,
      size:1.13-.34*climb+.14*Math.sin(turn*Math.PI)-.71*turn**3
    };
  }
  return {
    advance(dt){t=Math.min(1,t+dt/EXPERIENCE.launchDuration);return t;},
    render(renderer,aspect){
      camera.aspect=aspect;camera.updateProjectionMatrix();
      uniforms.time.value=t;uniforms.aspect.value=aspect;
      const {x,y,tilt,size}=pose(t,aspect);
      ship.position.set(x,y,0);ship.rotation.set(.09*Math.cos(t*12),.22*Math.sin(t*17),tilt,'ZXY');
      ship.scale.setScalar(size);
      flames.forEach((f,i)=>{f.scale.y=.94+.13*Math.sin(t*151+i);});
      light.intensity=5+Math.sin(t*165)*2;
      clouds.forEach(({group,mat},i)=>{
        group.position.y=10+(i*3.25)-(t-.058)*(96+i%3*17);
        mat.opacity=ease(t,.11,.2)*(1-ease(t,.41,.56));
        group.visible=mat.opacity>.01&&Math.abs(group.position.y)<13;
      });
      smoke.forEach((puff,i)=>{
        const age=(t*5.6+i/54)%1;
        const p=pose(t-.15*age,aspect);
        const back=p.size*(2.15+age*9);
        const spread=age*(1.8-1.25*ease(t,.12,.4));
        puff.position.set(p.x+Math.sin(p.tilt)*back+spread*Math.sin(i*7.7),
          p.y-Math.cos(p.tilt)*back+spread*Math.cos(i*2.15),-1+Math.sin(i*3.7)*.6);
        puff.scale.setScalar(p.size*(.12+age*.92));
        puff.material.opacity=.7*(1-age)*(1-ease(t,.74,.92));
      });
      const clear=renderer.autoClear;
      renderer.autoClear=false;
      renderer.render(sky,camera);
      renderer.clearDepth();
      renderer.render(scene,camera);
      renderer.autoClear=clear;
    },
    dispose(){
      const resources=new Set();
      for(const root of [scene,sky])root.traverse(object=>{
        if(object.isMesh){resources.add(object.geometry);resources.add(object.material);}
      });
      for(const resource of resources)resource.dispose();
    }
  };
}
