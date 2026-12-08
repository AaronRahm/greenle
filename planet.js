import * as THREE from './vendor/three.module.js';
import { COURSES, EXPERIENCE } from './tuning.js';
const radians=THREE.MathUtils.degToRad;
const surface=(lat,lon,radius=3.45)=>new THREE.Vector3(Math.cos(radians(lat))*Math.sin(radians(lon))*radius,Math.sin(radians(lat))*radius,Math.cos(radians(lat))*Math.cos(radians(lon))*radius);
export function createPlanet(markerHost,onSelect) {
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x102b3c);
  const camera=new THREE.PerspectiveCamera(43,1,.1,150);camera.position.set(0,1,EXPERIENCE.planetDistance);camera.lookAt(0,0,0);
  scene.add(new THREE.HemisphereLight(0xc1e8ed,0x153245,2.3));
  const sun=new THREE.DirectionalLight(0xffe4bd,3);sun.position.set(-6,8,9);scene.add(sun);
  const globe=new THREE.Group();scene.add(globe);
  function land(lat,lon) {
    const coast=Math.sin(lon*.17+lat*.1)*.10+Math.sin(lat*.38-lon*.23)*.045;
    return Math.max(1-((lon+39)/43)**2-((lat-12)/40)**2,1-((lon-119)/39)**2-((lat+14)/51)**2,1-((lon+135)/32)**2-((lat+38)/27)**2,1-((lon-3)/18)**2-((lat+48)/20)**2)+coast;
  }
  const geometry=new THREE.SphereGeometry(3.4,120,80),p=geometry.attributes.position,colors=[];
  for(let i=0;i<p.count;i++) {
    const v=new THREE.Vector3().fromBufferAttribute(p,i).normalize();
    const lat=Math.asin(v.y)*180/Math.PI,lon=Math.atan2(v.x,v.z)*180/Math.PI,l=land(lat,lon);
    const snow=lat>56+3*Math.sin(lon*.06)||lat<-70;
    let c;
    if(snow){v.multiplyScalar(3.46+.05*Math.sin(lon*.13)*Math.cos(lat));c=new THREE.Color(0xcce1df);}
    else if(l>0){v.multiplyScalar(3.43+Math.min(.15,l*.14));c=new THREE.Color(l<.12?0xb9b88b:l>.65?0x709a79:0x8aab7d);}
    else{v.multiplyScalar(3.4);c=new THREE.Color(l>-.12?0x4da8ab:0x286f8b);c.multiplyScalar(.95+.04*Math.sin(lat*.7+lon*.3));}
    p.setXYZ(i,v.x,v.y,v.z);colors.push(c.r,c.g,c.b);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  globe.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.94,flatShading:true})));
  const atmosphere=new THREE.Mesh(new THREE.SphereGeometry(3.58,48,32),new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,side:THREE.BackSide,blending:THREE.AdditiveBlending,
    vertexShader:'varying vec3 normalView;varying vec3 positionView;void main(){vec4 p=modelViewMatrix*vec4(position,1.);normalView=normalize(normalMatrix*normal);positionView=p.xyz;gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec3 normalView;varying vec3 positionView;void main(){float edge=pow(1.-abs(dot(normalize(normalView),normalize(positionView))),3.);gl_FragColor=vec4(.32,.71,.8,edge*.38);}'
  }));globe.add(atmosphere);
  const dummy=new THREE.Object3D(),up=new THREE.Vector3(0,1,0);
  const trees=new THREE.InstancedMesh(new THREE.ConeGeometry(.045,.20,5),new THREE.MeshStandardMaterial({color:0x3d705f,flatShading:true}),160);
  let count=0,seed=3187;
  const random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;count<160&&i<2000;i++){
    const lat=random()*98-49,lon=random()*360-180;if(land(lat,lon)<.2)continue;
    dummy.position.copy(surface(lat,lon,3.57));dummy.quaternion.setFromUnitVectors(up,dummy.position.clone().normalize());dummy.scale.setScalar(.65+(i%7)/10);dummy.updateMatrix();trees.setMatrixAt(count++,dummy.matrix);
  }trees.count=count;globe.add(trees);
  const clouds=new THREE.Group();globe.add(clouds);
  const cloudMat=new THREE.MeshStandardMaterial({color:0xe9f3e7,transparent:true,opacity:.47,roughness:1});
  const cloudGeometry=new THREE.IcosahedronGeometry(.14,1);
  for(let i=0;i<55;i++){
    const cloud=new THREE.Mesh(cloudGeometry,cloudMat),lat=Math.sin(i*3.2)*47,lon=i*13.7+60;
    cloud.position.copy(surface(lat,lon,3.67));cloud.scale.set(1.5+(i%3)*.6,.5,1);cloud.quaternion.setFromUnitVectors(up,cloud.position.clone().normalize());clouds.add(cloud);
  }
  const stars=[];
  for(let i=0;i<370;i++){const a=i*2.399,y=Math.sin(i*7.3);stars.push(Math.cos(a)*35, y*30,Math.sin(a)*35-16);}
  const starsGeometry=new THREE.BufferGeometry();starsGeometry.setAttribute('position',new THREE.Float32BufferAttribute(stars,3));
  scene.add(new THREE.Points(starsGeometry,new THREE.PointsMaterial({color:0xd4ddd4,size:.055,transparent:true,opacity:.55})));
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
  function resize(w,h){camera.aspect=w/h;camera.updateProjectionMatrix();}
  return {scene,camera,resize,spin(delta){yaw+=delta;velocity=delta*2;},drag(dx,dy){yaw+=dx*.006;pitch=THREE.MathUtils.clamp(pitch+dy*.003,-.65,.65);velocity=dx*.025;},
    select(id){selected=id;const c=COURSES.find(c=>c.id===id);yaw=-radians(c.lon)*.7;pitch=radians(c.lat)*.25;velocity=0;},
    update(dt,{distance=EXPERIENCE.planetDistance,motion=true,interactive=false,dragging=false}={}){
      if(motion)elapsed+=dt;if(interactive&&!dragging){yaw+=velocity*dt;velocity*=Math.exp(-dt*3);}
      globe.rotation.set(pitch,yaw,0);clouds.rotation.y=elapsed*.008;
      camera.position.set(0,1,distance);camera.lookAt(0,-.8,0);globe.updateMatrixWorld(true);camera.updateMatrixWorld(true);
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
