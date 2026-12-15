import * as THREE from './vendor/three.module.js';
import { TUNING as T } from './tuning.js';
import { height, grainDirection, H } from './physics.js';

import { createEnvironment } from './environments.js';

// Original procedural scenery: warm light, graphic silhouettes and layered haze.
// Everything is local geometry; no downloaded scenery or background images.
export function createScenery(canvas, existingRenderer, theme = 'forest') {
  const palettes = {
    forest: {fog:0xe08256, density:.011, sky:0xd6d6f0, bounce:0x514135, sun:0xffc886, green:0x609850, high:0x9ccb62, collar:0x425e39, rough:0xb48837},
    underwater: {fog:0x08799b, density:.020, sky:0xace8ff, bounce:0x185780, sun:0xfff4d3, green:0x358471, high:0x69b288, collar:0x216360, rough:0xbdd7b5},
    arctic: {fog:0x637fba, density:.012, sky:0x91b6ff, bounce:0x21254d, sun:0xd6f7ff, green:0x548f86, high:0x88bdab, collar:0x4b8292, rough:0xb3d2f5}
  };
  const palette=palettes[theme], surfaceTime={value:0};
  let seed = T.scenerySeed;
  const random = () => { seed = (1664525 * seed + 1013904223) >>> 0; return seed / 4294967296; };
  const mix = THREE.MathUtils.lerp;
  const smooth = THREE.MathUtils.smoothstep;
  const renderer = existingRenderer ?? new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.VSMShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = T.exposure;
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(palette.fog, palette.density);
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 240);
  scene.add(new THREE.HemisphereLight(palette.sky, palette.bounce, T.skyIntensity));
  const sun = new THREE.DirectionalLight(palette.sun, theme === 'arctic' ? 2.1 : T.sunIntensity);
  if(theme==='forest') sun.position.set(-18,22,-39);
  else sun.position.set(-32,26,-30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 110 });
  sun.shadow.bias = -0.00012;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 4;
  sun.shadow.blurSamples = 8;
  scene.add(sun);

  function landHeight(x, z) {
    const cx = THREE.MathUtils.clamp(x, -8, 8), cz = THREE.MathUtils.clamp(z, -11, 11);
    const distance = Math.hypot(x - cx, z - cz);
    const hills = -0.5 + Math.sin(x * 0.12) * 1.4 + Math.cos(z * 0.13) * 0.9;
    // Carry the edge slope a little way into the rough. The original
    // putting surface and the mesh used for pointer aiming stay unchanged.
    const extension = Math.exp(-distance*.88);
    return mix(height(cx+(x-cx)*extension, cz+(z-cz)*extension), hills, smooth(distance, 0, 18));
  }

  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = grainCanvas.height = 512;
  const ctx = grainCanvas.getContext('2d'), nap=grainDirection();
  ctx.fillStyle = '#eeeede'; ctx.fillRect(0, 0, 512, 512);
  // Every short blade leans along the same nap used by the rolling model.
  for (let i = 0; i < 6500; i++) {
    const shade = 170 + Math.floor(random() * 75);
    const x = random() * 512, y = random() * 512, length=5+random()*9;
    ctx.strokeStyle = `rgb(${shade},${shade},${shade})`;ctx.lineWidth=.8;
    ctx.beginPath();ctx.moveTo(x,y);
    ctx.quadraticCurveTo(x+nap.x*length*.35,y+nap.z*length*.35,x+nap.x*length,y+nap.z*length);ctx.stroke();
    ctx.strokeStyle='rgba(255,255,245,.4)';ctx.lineWidth=.5;
    ctx.beginPath();ctx.moveTo(x+.7,y);ctx.lineTo(x+nap.x*length+.7,y+nap.z*length);ctx.stroke();
  }
  const grain = new THREE.CanvasTexture(grainCanvas);
  grain.wrapS = grain.wrapT = THREE.RepeatWrapping;
  grain.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  function turf(width, length, segments, putting) {
    const geometry = new THREE.PlaneGeometry(width, length, segments, segments);
    geometry.rotateX(-Math.PI / 2);
    const p = geometry.attributes.position, uv=geometry.attributes.uv, colors = [];
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      uv.setXY(i,x/1.4,-z/1.4);
      p.setY(i, putting ? height(x, z) : landHeight(x, z) - 0.025);
      const edge = Math.sqrt((x / 7.9) ** 2 + (z / 10.8) ** 2);
      const greenColor = new THREE.Color(palette.green);
      greenColor.lerp(new THREE.Color(palette.high), smooth(x, -5, 6) * 0.35);
      // Curved bands show the changing surface orientation, even without contours.
      const band = Math.sin((z + x * 0.16 + Math.max(0, x - 1.3) ** 2 * 0.09) * Math.PI / 1.15);
      greenColor.multiplyScalar(band > 0 ? 1.035 : 0.94);
      const collar = new THREE.Color(palette.collar);
      const rough = new THREE.Color(palette.rough).multiplyScalar(0.91 + Math.sin(x * 1.6 + z) * 0.06);
      if (putting) {
        greenColor.lerp(collar, smooth(edge, 0.89, 0.94));
        greenColor.lerp(rough, smooth(edge, .965, 1.009));
      } else {
        const coverage = smooth(edge, 1.04, 1.58);
        greenColor.copy(rough).lerp(collar, coverage * (0.25 + 0.2 * Math.sin(x * 0.2 + z * 0.17)));
      }
      colors.push(greenColor.r, greenColor.g, greenColor.b);
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();
    const material = new THREE.MeshStandardMaterial({ vertexColors: true, map: grain, bumpMap: grain, bumpScale: T.grassBumpScale, roughness: 1 });
    // Cut the actual opening in both turf layers so a sinking ball is visible
    // inside the cup rather than being hidden by an unbroken ground plane.
    material.onBeforeCompile = shader => {
      shader.uniforms.cupCentre={value:new THREE.Vector2(H.cup.x,H.cup.z)};
      shader.uniforms.cupRadius={value:T.cupRadius};
      shader.vertexShader='varying vec2 vCupXZ;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvCupXZ=position.xz;');
      shader.uniforms.surfaceTime=surfaceTime;
      shader.fragmentShader='varying vec2 vCupXZ; uniform float surfaceTime; uniform vec2 cupCentre; uniform float cupRadius;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(distance(vCupXZ,cupCentre)<cupRadius) discard;');
      // Intersecting ripples focus the light, especially on the sand beyond the green.
      if (theme === 'underwater') shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec2 p = vCupXZ * 2.6;
        float t = surfaceTime * .44;
        p += .58 * sin(p.yx * 1.15 + t) + .25 * cos(p * 1.7 - t);
        float ripple = sin(p.x + t) + cos(p.y - t) + .64 * sin(p.x + p.y + t);
        float caustic = 1. - smoothstep(.0, .26, abs(ripple));
        float fringe = smoothstep(4., 11., length(vCupXZ));
        outgoingLight *= 1. + (.065 + .31 * fringe) * caustic;
        #include <opaque_fragment>`);
    };
    material.customProgramCacheKey=()=> 'turf-cup-'+theme;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    return mesh;
  }
  const ground = turf(130, 130, 180, false);
  scene.add(ground);
  const green = turf(16, 22, 160, true);
  scene.add(green);

  const environment=createEnvironment(scene,theme,landHeight,random,H.rotation,surfaceTime);
  const rate=theme==='forest' ? T.windSpeed : 1;
  function update(dt,motion) {
    if(motion) surfaceTime.value+=dt*rate;
    environment.update(surfaceTime.value);
    return surfaceTime.value;
  }
  return {renderer,scene,camera,green,dispose:()=>disposeScene(scene),update};
}

export function disposeScene(scene) {
  const geometries=new Set(),materials=new Set(),textures=new Set();
  scene.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);
    for(const m of [o.material,o.customDepthMaterial].flat().filter(Boolean))materials.add(m);
    if(o.shadow?.map)o.shadow.map.dispose();
    if(o.shadow?.mapPass)o.shadow.mapPass.dispose();
  });
  for(const m of materials){for(const value of Object.values(m))if(value?.isTexture)textures.add(value);m.dispose();}
  textures.forEach(t=>t.dispose());geometries.forEach(g=>g.dispose());scene.clear();
}
