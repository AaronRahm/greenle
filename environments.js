import * as THREE from './vendor/three.module.js';
import { createFishSchool } from './fish-school.js';

// All scenery is original, local geometry. Ambient motion never affects physics.
export function createEnvironment(scene, theme, landHeight, random) {
  const dummy=new THREE.Object3D();
  const mat=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.85,flatShading:true,...extra});
  const scatter=(geometry,material,count,position)=>{
    const mesh=new THREE.InstancedMesh(geometry,material,count);
    mesh.castShadow=true;mesh.receiveShadow=true;
    for(let i=0;i<count;i++){position(dummy,i);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
    scene.add(mesh);return mesh;
  };
  const ring=()=>{const a=random()*Math.PI*2,r=1.2+random()*2.6;return {x:Math.cos(a)*9*r,z:Math.sin(a)*12*r};};
  if(theme==='underwater') {
    scatter(new THREE.IcosahedronGeometry(1,1),mat(0x548d95),68,d=>{const {x,z}=ring();d.position.set(x,landHeight(x,z),z);d.rotation.set(random(),random()*6,random());d.scale.set(1+random()*2,.5+random()*1.2,1+random()*2);});
    const coralColors=[0xec9785,0xd7a26e,0x9a90c2,0x689c9e];
    for(let color=0;color<4;color++) {
      scatter(new THREE.CapsuleGeometry(.16,1,3,6),mat(coralColors[color]),80,(d,i)=>{
        const cluster=Math.floor(i/8),a=cluster*2.4+color,r=15+cluster*1.3;
        const x=Math.cos(a)*r+(random()-.5)*2,z=Math.sin(a)*r+(random()-.5)*2;
        d.position.set(x,landHeight(x,z)+.5,z);d.rotation.set((random()-.5)*.8,random()*6,(random()-.5)*.8);d.scale.setScalar(.6+random()*1.3);
      });
    }
    const kelpRoots=Array.from({length:64},()=>{const p=ring();return {...p,y:landHeight(p.x,p.z),h:1+random()*3.2,phase:random()*6};});
    const kelp=new THREE.InstancedMesh(new THREE.PlaneGeometry(.25,1,1,8),mat(0x317d6d,{side:THREE.DoubleSide}),kelpRoots.length);
    kelp.geometry.translate(0,.5,0);kelp.frustumCulled=false;scene.add(kelp);
    const fishSchool=createFishSchool(scene,random);
    const bubbles=new THREE.InstancedMesh(new THREE.SphereGeometry(.05,8,6),new THREE.MeshBasicMaterial({color:0xc4ffff,transparent:true,opacity:.24,wireframe:true}),85);
    const bubbleSeeds=Array.from({length:85},()=>({x:random()*34-17,z:random()*34-17,y:random()*10,s:random()+.4}));
    bubbles.frustumCulled=false;scene.add(bubbles);
    return {update(time){
      kelpRoots.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(.08*Math.cos(time*.6+p.phase),p.phase,.17*Math.sin(time*.7+p.phase));dummy.scale.set(1,p.h,1);dummy.updateMatrix();kelp.setMatrixAt(i,dummy.matrix);});kelp.instanceMatrix.needsUpdate=true;
      fishSchool.update(time);
      bubbleSeeds.forEach((p,i)=>{dummy.position.set(p.x+Math.sin(time*.4+i)*.2,(p.y+time*p.s*.35)%12,p.z);dummy.rotation.set(0,time*.1,0);dummy.scale.setScalar(p.s);dummy.updateMatrix();bubbles.setMatrixAt(i,dummy.matrix);});bubbles.instanceMatrix.needsUpdate=true;
    }};
  }
  scatter(new THREE.IcosahedronGeometry(1,0),mat(0xc4dfe9),90,(d,i)=>{
    const {x,z}=ring(),scale=1+random()*3;d.position.set(x,landHeight(x,z)+scale*.2,z);d.rotation.set(random()*.4,random()*6,random()*.2);d.scale.set(scale*1.2,scale*(i%3===0?2:.5),scale);
  });
  scatter(new THREE.ConeGeometry(1,3,5),mat(0x88b7cb,{metalness:.15,roughness:.45}),55,d=>{const{x,z}=ring();d.position.set(x,landHeight(x,z)+.7,z);d.rotation.set(0,random()*6,(random()-.5)*.3);d.scale.set(.7,1+random()*2,.7);});
  const auroraTime={value:0};
  for(let layer=0;layer<3;layer++) {
    const geometry=new THREE.PlaneGeometry(100,12,100,12);
    const positions=geometry.attributes.position;
    for(let i=0;i<positions.count;i++){const x=positions.getX(i);positions.setZ(i,Math.sin(x*.06+layer)*7);}
    const ribbon=new THREE.Mesh(geometry,new THREE.ShaderMaterial({
      transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,
      uniforms:{time:auroraTime,layer:{value:layer}},
      vertexShader:'varying vec2 vUv; uniform float time; uniform float layer; void main(){vUv=uv;vec3 p=position;p.y+=sin(p.x*.06+time*.2+layer)*2.;p.z+=sin(p.x*.1-time*.13)*2.;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader:'varying vec2 vUv;uniform float time;uniform float layer;void main(){float ray=.55+.45*sin(vUv.x*160.+sin(vUv.x*31.+time*.2)*4.);float fade=sin(vUv.x*3.14159)*pow(sin(vUv.y*3.14159),1.8);vec3 col=mix(vec3(.1,.85,.64),vec3(.42,.25,.8),vUv.y);gl_FragColor=vec4(col,fade*ray*.38);}'
    }));ribbon.position.set(-12,17+layer*3,-60-layer*8);ribbon.rotation.y=.12;scene.add(ribbon);
  }
  const snowCount=220, snowPositions=new Float32Array(snowCount*3), seeds=[];
  for(let i=0;i<snowCount;i++)seeds.push({x:random()*60-30,y:random()*15,z:random()*60-30,s:.2+random()*.4});
  const snowGeometry=new THREE.BufferGeometry();snowGeometry.setAttribute('position',new THREE.BufferAttribute(snowPositions,3));
  const snow=new THREE.Points(snowGeometry,new THREE.PointsMaterial({color:0xe5f5ff,size:.045,transparent:true,opacity:.7,depthWrite:false}));snow.frustumCulled=false;scene.add(snow);
  return {update(time){auroraTime.value=time;seeds.forEach((p,i)=>{snowPositions[i*3]=p.x+Math.sin(time*.2+i)*.7;snowPositions[i*3+1]=((p.y-time*p.s)%15+15)%15;snowPositions[i*3+2]=p.z;});snowGeometry.attributes.position.needsUpdate=true;}};
}
