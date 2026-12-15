import * as THREE from './vendor/three.module.js';
import { createReef } from './reef.js';
import { createArctic } from './arctic.js';
import { createPinehaven } from './pinehaven.js';

const themes = {
  forest: {build:createPinehaven, fill:0xffceda, intensity:.72},
  underwater: {build:createReef, fill:0xffede5, intensity:1.64},
  arctic: {build:createArctic, fill:0xffceda, intensity:1.12}
};

// When the camera backs into the scenery, fade only the foreground props.
// In perspective, 1 / gl_FragCoord.w is the distance along the view axis.
// A short dithered transition keeps opaque materials and their depth sorting.
function clearSightline(material) {
  const compile = material.onBeforeCompile.bind(material);
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => 'clear-view-' + key;
  material.onBeforeCompile = (shader,renderer) => {
    compile(shader,renderer);
    shader.fragmentShader = shader.fragmentShader.replace(/void main\s*\(\s*\)\s*\{/, `
      void main() {
        float cutoff = max(1.,length(cameraPosition.xz)-7.8);
        float depth = 1./gl_FragCoord.w;
        if(depth < cutoff+2.) {
          float grain = fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
          if(smoothstep(cutoff,cutoff+2.,depth) <= grain) discard;
        }
    `);
  };
}

// Build in course coordinates so the first view is composed along -Z. Keep
// the real terrain (including each hole's undulations) under every prop.
export function createEnvironment(scene, theme, landHeight, random, rotation, time) {
  const surroundings = new THREE.Group(), world = new THREE.Group();
  world.rotation.y = -rotation;
  surroundings.add(world);
  scene.add(surroundings);
  // Soft reflected light lifts the near sides of the flag, trees and coral.
  const style = themes[theme];
  const fill = new THREE.DirectionalLight(style.fill,style.intensity);
  fill.position.set(6,3,10);
  world.add(fill);
  const c = Math.cos(rotation), s = Math.sin(rotation);
  const ground = (x,z) => landHeight(c*x - s*z, s*x + c*z);
  const batches = [];
  const transform = new THREE.Object3D();

  // Keep individual colours and orientations, but submit each repeated shape
  // in one draw call. Only nearby objects need a pass through the shadow map.
  function batch(geometry, {shadow=false, receive=shadow, material, depth, fade=true} = {}) {
    const entries = [];
    batches.push({geometry, entries, shadow, receive, material, depth, fade});
    return ([x,y,z], [w,h,d], color, yaw=0, roll=0, pitch=0) => {
      transform.position.set(x,y,z);
      transform.scale.set(w,h,d);
      if (yaw.isQuaternion) transform.quaternion.copy(yaw);
      else transform.rotation.set(pitch,yaw,roll,'YXZ');
      transform.updateMatrix();
      entries.push([transform.matrix.clone(), color]);
    };
  }

  // The sky follows the eye so the horizon stays fixed when zooming.
  function sky(fragmentShader) {
    const dome = new THREE.Mesh(new THREE.SphereGeometry(200,48,24), new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: {time},
      vertexShader: `varying vec3 ray;
        void main() {
          ray = position;
          gl_Position = projectionMatrix * vec4(mat3(modelViewMatrix)*position, 1.);
        }`,
      fragmentShader: 'varying vec3 ray; uniform float time;\n' + fragmentShader
    }));
    dome.renderOrder = 5;
    world.add(dome);
  }

  const environment = style.build({world, surroundings, random, ground, time, batch, sky});
  surroundings.traverse(object=>{
    if(object.isInstancedMesh || object.isPoints) clearSightline(object.material);
  });
  for (const {entries, geometry, shadow, receive, material, depth, fade} of batches) {
    const mesh = new THREE.InstancedMesh(geometry, material ??
      new THREE.MeshStandardMaterial({roughness:.9, flatShading:true}), entries.length);
    entries.forEach(([matrix,color],i) => {
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i, new THREE.Color(color));
    });
    mesh.castShadow = shadow;
    mesh.receiveShadow = receive;
    if(depth) mesh.customDepthMaterial=depth;
    if(fade) clearSightline(mesh.material);
    world.add(mesh);
  }
  environment.update(0);
  return environment;
}
