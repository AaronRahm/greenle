import * as THREE from './vendor/three.module.js';
import { COURSES, EXPERIENCE } from './tuning.js';
const radians=THREE.MathUtils.degToRad;
const surface=(lat,lon,radius=3.45)=>new THREE.Vector3(Math.cos(radians(lat))*Math.sin(radians(lon))*radius,Math.sin(radians(lat))*radius,Math.cos(radians(lat))*Math.cos(radians(lon))*radius);

// Sample all relief on the sphere so the map closes cleanly at the date line.
const islands=[
  [27,-47,27],[14,-28,19],[-7,-52,21],[-23,-43,12],[39,-12,12],
  [-36,4,14],[-48,16,9],[-13,12,5],[-8,18,3],[8,58,12],[23,78,19],
  [13,108,27],[-15,124,32],[-42,105,16],[42,148,17],[24,174,11],
  [-14,-156,23],[-35,-130,19],[23,-112,21],[3,-98,9]
].map(([lat,lon,size])=>({center:surface(lat,lon,1),radius:2*Math.sin(radians(size)/2)}));
function terrain(v) {
  const {x,y,z}=v;
  const ripple=k=>(Math.sin(k*(x+.7*y))*Math.cos(k*(z-.6*y))+
    Math.sin(k*(z+.8*x))*Math.cos(k*(y-.5*x)))*.5;
  const hills=ripple(13),detail=ripple(33),crags=ripple(71);
  const warp=.105*hills+.052*detail+.018*crags;
  const ice=Math.abs(y)-.844+warp*.44;
  let coast=ice;
  for(const island of islands)coast=Math.max(coast,island.radius-v.distanceTo(island.center)+warp);
  const ridge=Math.max(0,1-Math.abs(Math.sin(8*x+4*z-3*y+1.6*hills+.6*detail))*1.8);
  const height=coast>0 ? .035+Math.min(1,coast*9)*(.085+.045*hills+.03*detail+
    ridge*(.23+.16*crags+.12*detail)) : 0;
  return {coast,height,ice,hills,detail};
}

function nightSky() {
  const canvas=document.createElement('canvas');
  canvas.width=1600;canvas.height=1000;
  const ctx=canvas.getContext('2d'),sky=ctx.createRadialGradient(800,390,175,800,390,850);
  sky.addColorStop(0,'#20576a');sky.addColorStop(.43,'#102e43');sky.addColorStop(1,'#081626');
  ctx.fillStyle=sky;ctx.fillRect(0,0,1600,1000);
  for(let i=1;i<=850;i++){
    const x=(i*.618034%1)*1600,y=(i*.414214%1)*1000,r=.45+(i%11)*.09;
    ctx.fillStyle=i%5?'#c5f0ff':'#ffe1aa';
    ctx.globalAlpha=.15+(i%17)*.035;
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    if(i%37===0){ctx.fillRect(x-3,y-.5,6,1);ctx.fillRect(x-.5,y-3,1,6);}
  }
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}
export function createPlanet(markerHost,onSelect) {
  const scene=new THREE.Scene();scene.background=nightSky();
  const camera=new THREE.PerspectiveCamera(43,1,.1,150);camera.position.set(0,1,EXPERIENCE.planetDistance);camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xc1e8ed,0x658fa6,1.6));
  const sun=new THREE.DirectionalLight(0xffe4bd,3.4);sun.position.set(-7,8,6);scene.add(sun);
  const rim=new THREE.DirectionalLight(0x7ae1ff,2.2);rim.position.set(4,1,-4);scene.add(rim);
  const globe=new THREE.Group();scene.add(globe);
  const geometry=new THREE.IcosahedronGeometry(1,43),p=geometry.attributes.position,colors=[];
  const deep=new THREE.Color(0x17558a),lagoon=new THREE.Color(0x23c9bc);
  const meadow=new THREE.Color(0x9bbb56),forest=new THREE.Color(0x277956);
  const v=new THREE.Vector3(),c=new THREE.Color();
  for(let i=0;i<p.count;i++) {
    v.fromBufferAttribute(p,i).normalize();
    const {coast,height,ice,hills,detail}=terrain(v);
    if(ice>0||height>.29)c.setHex(height>.16?0xf5fcfc:0xa7dced);
    else if(coast<=0)c.copy(deep).lerp(lagoon,Math.exp(coast*15)).multiplyScalar(1+.18*hills+.09*detail);
    else if(coast<.036)c.setHex(0xf0cc87);
    else if(height>.19)c.setHex(0x79837b);
    else c.copy(meadow).lerp(forest,THREE.MathUtils.clamp(.48+hills*.77+detail*.35,0,1));
    v.multiplyScalar(3.4+height);
    p.setXYZ(i,v.x,v.y,v.z);colors.push(c.r,c.g,c.b);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  globe.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,flatShading:true})));
  const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(3.58,48,32),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,
    vertexShader:'varying vec3 normalView;varying vec3 positionView;void main(){vec4 p=modelViewMatrix*vec4(position,1.);normalView=normalize(normalMatrix*normal);positionView=p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec3 normalView;varying vec3 positionView;void main(){float edge=pow(1.-abs(dot(normalize(normalView),normalize(positionView))),3.);gl_FragColor=vec4(.32,.71,.8,edge*.38);}'
  }));globe.add(atmosphere);
  const dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
  const trees=new THREE.InstancedMesh(new THREE.ConeGeometry(.069,.24,6),new THREE.MeshStandardMaterial({flatShading:true}),700);
  let count=0,seed=3187;
  const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;count<700&&i<6500;i++){
    const direction=surface(random()*104-52,random()*360-180,1);
    const {coast,height,hills}=terrain(direction);
    if(coast<.045||height>.19||hills<-.12)continue;
    const size=.56+random()*.64;
    dummy.quaternion.setFromUnitVectors(up,direction);
    dummy.position.copy(direction).multiplyScalar(3.4+height+.075*size);
    dummy.scale.setScalar(size);dummy.updateMatrix();
    trees.setColorAt(count,c.setHex(random()<.13?0xe5a542:random()<.5?0x195841:0x348355));
    trees.setMatrixAt(count++,dummy.matrix);
  }trees.count=count;globe.add(trees);
  // Each bank drifts as one silhouette. Share a single draw call for all the puffs.
  const clouds=new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1,1),
    new THREE.MeshStandardMaterial({color:0xf5f8ee,flatShading:true,roughness:1}),24*5);
  for(let i=0;i<24;i++){
    const lat=random()*108-54,lon=i*137.5,size=.65+random()*.6;
    for(let j=-2;j<=2;j++){
      const direction=surface(lat+1.25*Math.sin(i+j),lon+j*size*2.35,1);
      dummy.quaternion.setFromUnitVectors(up,direction);
      dummy.position.copy(direction).multiplyScalar(3.79+.09*Math.cos(j*1.55));
      const puff=size*(1-.22*Math.abs(j))*(.83+.36*random());
      dummy.scale.set(.26*puff,.13*puff,.16*puff);dummy.updateMatrix();
      clouds.setMatrixAt(i*5+j+2,dummy.matrix);
    }
  }
  globe.add(clouds);
  const markers=COURSES.map(course=>{
    const position=surface(course.lat,course.lon,3.58),button=document.createElement('button');
    button.className='planet-pin';button.dataset.course=course.id;button.setAttribute('aria-label',`Select ${course.name}`);
    button.innerHTML=`<span class="pin-dot"></span><span>${course.name}</span>`;button.style.setProperty('--course-color',course.color);
    button.onclick=()=>onSelect(course.id);markerHost.append(button);
    const ring=new THREE.Mesh(new THREE.TorusGeometry(.1,.018,8,32),new THREE.MeshBasicMaterial({color:course.color}));
    ring.position.copy(position);ring.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),position.clone().normalize());globe.add(ring);
    return {button,ring,position,course};
  });
  let yaw=0,pitch=.06,velocity=0,elapsed=0,selected='pines';
  const point=new THREE.Vector3(),normal=new THREE.Vector3(),towardCamera=new THREE.Vector3();
  function resize(w,h){
    // Reserve the card tray below the globe and the title above it on narrow screens.
    const top=w<980?120:24,bottom=h<=650?220:296;
    camera.zoom=THREE.MathUtils.clamp(Math.min(w-36,h-top-bottom)/(.61*h),.5,1);
    camera.setViewOffset(w,h,0,(bottom-top)/2,w,h);
  }
  return {scene,camera,resize,spin(delta){yaw+=delta;velocity=delta*2;},drag(dx,dy){yaw+=dx*.006;pitch=THREE.MathUtils.clamp(pitch+dy*.003,-.65,.65);velocity=dx*.025;},
    select(id){selected=id;const c=COURSES.find(c=>c.id===id);yaw=-radians(c.lon)*.7;pitch=radians(c.lat)*.25;velocity=0;},
    update(dt,{distance=EXPERIENCE.planetDistance,motion=true,interactive=false,dragging=false}={}){
      if(motion)elapsed+=dt;if(interactive&&!dragging){yaw+=velocity*dt;velocity*=Math.exp(-dt*3);}
      globe.rotation.set(pitch,yaw,0);clouds.rotation.y=elapsed*.008;
      camera.position.set(0,1,distance);camera.lookAt(0,0,0);globe.updateMatrixWorld(true);camera.updateMatrixWorld(true);
      for(const m of markers){
        point.copy(m.position).applyMatrix4(globe.matrixWorld);normal.copy(point).normalize();towardCamera.copy(camera.position).sub(point).normalize();
        const facing=normal.dot(towardCamera)>.12;point.project(camera);
        m.button.hidden=!interactive||!facing;
        m.button.style.left=`${(point.x+1)*innerWidth/2}px`;m.button.style.top=`${(1-point.y)*innerHeight/2}px`;
        m.button.classList.toggle('selected',selected===m.course.id);
        m.ring.scale.setScalar(selected===m.course.id?1.12+Math.sin(elapsed*2)*.1:1);
      }
    }
  };
}
