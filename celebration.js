import * as THREE from './vendor/three.module.js';
import { EXPERIENCE } from './tuning.js';
export function createCelebration(scene,color) {
  const mesh=new THREE.InstancedMesh(new THREE.PlaneGeometry(.055,.09),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false}),EXPERIENCE.confettiCount);
  mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
  const dummy=new THREE.Object3D(),origin=new THREE.Vector3();
  const particles=Array.from({length:EXPERIENCE.confettiCount},(_,i)=>{
    const angle=i*2.39996,s=.35+(i%11)/11*.85;
    mesh.setColorAt(i,new THREE.Color([color,'#fff0c6','#ffffff','#9dcba4'][i%4]));
    return {vx:Math.cos(angle)*s,vz:Math.sin(angle)*s,vy:1.6+(i%13)/13*1.6,spin:i*.7};
  });
  let age=10;
  return {burst(x,y,z){origin.set(x,y,z);age=0;mesh.visible=true;},clear(){age=10;mesh.visible=false;},update(dt,motion=true){
    age+=dt;if(age>2.6){mesh.visible=false;return;}
    mesh.material.opacity=Math.min(1,(2.6-age)*1.5);
    particles.forEach((p,i)=>{const t=age,spread=motion?1:.35;
      dummy.position.set(origin.x+p.vx*t*spread,origin.y+p.vy*t-1.7*t*t,origin.z+p.vz*t*spread);
      dummy.rotation.set(p.spin+t*5,p.spin+t*3,p.spin+t*2);dummy.scale.setScalar(Math.min(1,t*12));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    });mesh.instanceMatrix.needsUpdate=true;
  }};
}
