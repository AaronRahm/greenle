import * as THREE from './vendor/three.module.js';
import { TUNING as T } from './tuning.js';
import { height, grainDirection, H } from './physics.js';

import { createEnvironment } from './environments.js';

// Original procedural scenery: warm light, graphic silhouettes and layered haze.
// Everything is local geometry; no downloaded scenery or background images.
export function createScenery(canvas, existingRenderer, theme = 'forest') {
  const palettes = {
    forest: {fog:0xc4b19b, density:.009, sky:0xc8dfec, bounce:0x454c31, sun:0xffd5a0, horizon:0xf56e29, zenith:0x33667a, green:0x769653, high:0x9bab60, collar:0x4b6840, rough:0x8c8d4c, ridges:[0xbe9c91,0x8b8b91,0x5d7c7d]},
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
  sun.position.set(-32, 26, -30);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 110 });
  sun.shadow.bias = -0.00012;
  sun.shadow.normalBias = 0.025;
  sun.shadow.radius = 4;
  sun.shadow.blurSamples = 8;
  scene.add(sun);

  if (theme === 'forest') addForestSky(scene, palette, sun, random);

  function landHeight(x, z) {
    const cx = THREE.MathUtils.clamp(x, -8, 8), cz = THREE.MathUtils.clamp(z, -11, 11);
    const distance = Math.hypot(x - cx, z - cz);
    const hills = -0.5 + Math.sin(x * 0.12) * 1.4 + Math.cos(z * 0.13) * 0.9;
    // Carry the edge slope a little way into the snow or sand. The original
    // putting surface and the mesh used for pointer aiming stay unchanged.
    const extension = theme === 'forest' ? 0 : Math.exp(-distance*.88);
    return mix(height(cx+(x-cx)*extension, cz+(z-cz)*extension), hills, smooth(distance, 0, 18));
  }

  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = grainCanvas.height = 512;
  const ctx = grainCanvas.getContext('2d'), nap=grainDirection();
  ctx.fillStyle = '#eeeede'; ctx.fillRect(0, 0, 512, 512);
  // Every short blade leans along the same nap used by the rolling model.
  // Four random samples per blade preserve the existing forest's seeded layout.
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
        greenColor.lerp(rough, theme==='forest' ? smooth(edge, .99, 1.04) : smooth(edge, .965, 1.009));
      } else {
        const coverage = theme === 'forest' ? 1 : smooth(edge, 1.04, 1.58);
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

  const dispose=()=>disposeScene(scene);
  if(theme !== 'forest') {
    const environment=createEnvironment(scene,theme,landHeight,random,H.rotation,surfaceTime);
    return {renderer,scene,camera,green,dispose,update(dt,motion){
      if(motion) surfaceTime.value+=dt;
      environment.update(surfaceTime.value);
      return surfaceTime.value;
    }};
  }

  // One wind field drives tree crowns, their shadow maps, and the long grass.
  const windTime = { value: 0 }, windStrength = { value: T.windStrength };
  function windy(material, grass = false) {
    material.onBeforeCompile = shader => {
      shader.uniforms.windTime = windTime;
      shader.uniforms.windStrength = windStrength;
      shader.vertexShader = `uniform float windTime; uniform float windStrength;\n${shader.vertexShader}`;
      shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vec3 root=vec3(0.);
        #ifdef USE_INSTANCING
          root=instanceMatrix[3].xyz;
        #endif
        float gust=sin(windTime*.8+root.x*.21+root.z*.13)+.35*sin(windTime*1.7+root.z*.3);
        float flex=${grass ? 'pow(max(position.y,0.),1.5)*1.1' : 'pow(max(position.y,0.)/10.,1.8)'};
        transformed.x+=gust*windStrength*flex;
        transformed.z+=cos(windTime*.7+root.x*.17)*windStrength*flex*.38;
      `);
    };
    material.customProgramCacheKey = () => grass ? 'grass-wind-v1' : 'forest-wind-v1';
    return material;
  }
  const treeMaterial = windy(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true }));
  const treeDepth = windy(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  const trunkMaterial = windy(new THREE.MeshStandardMaterial({ color: 0x62503b, roughness: 1, flatShading: true }));

  function combine(parts) {
    const positions = [], normals = [], colors = [];
    for (const [source, color] of parts) {
      const g = source.index ? source.toNonIndexed() : source.clone();
      const p = g.attributes.position, n = g.attributes.normal;
      const c = new THREE.Color(color);
      for (let i = 0; i < p.count; i++) {
        positions.push(p.getX(i), p.getY(i), p.getZ(i));
        normals.push(n.getX(i), n.getY(i), n.getZ(i));
        colors.push(c.r, c.g, c.b);
      }
      g.dispose(); source.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return g;
  }
  const pineParts = [];
  for (let layer = 0; layer < 6; layer++) {
    const radius = 2.2 - layer * 0.30;
    const g = new THREE.ConeGeometry(radius, 3.1 - layer * 0.16, 9, 1);
    const vertices = g.attributes.position;
    for (let j=0;j<vertices.count;j++) {
      const x=vertices.getX(j), z=vertices.getZ(j), a=Math.atan2(z,x);
      const branch=0.86+0.18*Math.sin(a*5+layer*1.7)+0.09*Math.cos(a*3-layer);
      vertices.setX(j,x*branch); vertices.setZ(j,z*branch);
      if(Math.hypot(x,z)>.1) vertices.setY(j,vertices.getY(j)+.13*Math.sin(a*7+layer));
    }
    g.computeVertexNormals();
    g.rotateY(layer * 0.63); g.translate(0.08 * Math.sin(layer), 3.2 + layer * 1.08, 0);
    pineParts.push([g, [0x355448, 0x416450, 0x496c52, 0x527958, 0x60845e, 0x729466][layer]]);
  }
  const pineGeometry = combine(pineParts);
  const trunkGeometry = new THREE.CylinderGeometry(0.10, 0.25, 8.4, 7);
  trunkGeometry.translate(0, 4.2, 0);
  const trees = [
    [-10, -5, 0.72], [-9.5, 1, 0.65], [-12, -10, 0.85], [11, -5, 0.85],
    [12, 3, 0.95], [-12, 10, 1.05], [13, 11, 0.8], [4, -17, 0.9]
  ];
  for (let i = 0; i < 124; i++) {
    const a = random() * Math.PI * 2, radius = 18 + random() * 37;
    const x = Math.cos(a) * radius, z = Math.sin(a) * radius;
    // Keep the initial camera corridor clear.
    if (z > 6 && z < 20 && Math.abs(x) < 6) continue;
    trees.push([x, z, 0.5 + random() * 0.60]);
  }
  const crowns = new THREE.InstancedMesh(pineGeometry, treeMaterial, trees.length);
  const trunks = new THREE.InstancedMesh(trunkGeometry, trunkMaterial, trees.length);
  crowns.castShadow = true; crowns.receiveShadow = true; trunks.castShadow = true;
  crowns.customDepthMaterial = trunks.customDepthMaterial = treeDepth;
  const dummy = new THREE.Object3D();
  trees.forEach(([x, z, scale], i) => {
    dummy.position.set(x, landHeight(x, z), z);
    dummy.rotation.set(0, random() * Math.PI * 2, 0);
    dummy.scale.set(scale, scale * (0.95 + random() * 0.2), scale);
    dummy.updateMatrix(); crowns.setMatrixAt(i, dummy.matrix); trunks.setMatrixAt(i, dummy.matrix);
    crowns.setColorAt(i, new THREE.Color().setScalar(0.80 + random() * 0.28));
  });
  scene.add(crowns, trunks);

  // Loose, amber broadleaf crowns break up the conifer silhouettes.
  const aspenParts = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.IcosahedronGeometry(1.1 + random() * 0.45, 1);
    g.scale(0.8, 1.1, 0.75);
    g.translate(Math.sin(i * 2.4) * 0.85, 3.9 + i * 0.27, Math.cos(i * 2.4) * 0.7);
    aspenParts.push([g, [0xc39a42, 0xd9ad4e, 0xe7b65c][i % 3]]);
  }
  const aspens = [[-8.6, -9, 1], [-12, -2, 1.2], [10, -11, 1.1], [14, -13, 1.25], [-16, 6, 1], [16, 7, 1.1]];
  const goldenCrowns = new THREE.InstancedMesh(combine(aspenParts), treeMaterial, aspens.length);
  const goldenTrunks = new THREE.InstancedMesh(trunkGeometry, new THREE.MeshStandardMaterial({ color: 0xb5b097, roughness: 1 }), aspens.length);
  goldenCrowns.castShadow = true; goldenCrowns.receiveShadow = true; goldenCrowns.customDepthMaterial = treeDepth;
  goldenTrunks.castShadow = true;
  aspens.forEach(([x,z,s],i) => {
    dummy.position.set(x, landHeight(x,z), z); dummy.rotation.set(0, i, 0); dummy.scale.set(s,s,s); dummy.updateMatrix();goldenCrowns.setMatrixAt(i,dummy.matrix);
    dummy.scale.set(s*0.45,s*0.74,s*0.45);dummy.updateMatrix();goldenTrunks.setMatrixAt(i,dummy.matrix);
  });
  scene.add(goldenCrowns, goldenTrunks);

  const rocks = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x939184, flatShading: true, roughness: 1 }), 40);
  rocks.castShadow = rocks.receiveShadow = true;
  for (let i = 0; i < 40; i++) {
    const a = random() * Math.PI * 2, r = 13 + random() * 16;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, s = 0.2 + random() * 0.7;
    dummy.position.set(x, landHeight(x,z)+s*.2, z);dummy.rotation.set(random(),random()*6,random());dummy.scale.set(s*1.4,s*.6,s);dummy.updateMatrix();rocks.setMatrixAt(i,dummy.matrix);
  }
  scene.add(rocks);

  const blade = new THREE.BufferGeometry();
  blade.setAttribute('position', new THREE.Float32BufferAttribute([-.045,0,0, .045,0,0, .04,.42,0, -.03,0,.03, .03,0,-.03, .1,.32,.08],3));
  blade.computeVertexNormals();
  const grassMaterial = windy(new THREE.MeshStandardMaterial({ color: 0xa8a660, side: THREE.DoubleSide, roughness: 1 }), true);
  const grass = new THREE.InstancedMesh(blade, grassMaterial, 2200);
  grass.receiveShadow = true;
  for (let i=0;i<2200;i++) {
    const a=random()*Math.PI*2, r=1.04+random()*.65;
    const x=Math.cos(a)*8.3*r,z=Math.sin(a)*11.3*r;
    dummy.position.set(x,landHeight(x,z),z);dummy.rotation.set(0,random()*6.28,0);
    const scale=.55+random()*.8;dummy.scale.setScalar(scale);dummy.updateMatrix();grass.setMatrixAt(i,dummy.matrix);
    grass.setColorAt(i,new THREE.Color().setScalar(.75+random()*.4));
  }
  scene.add(grass);

  const leafGeometry = new THREE.BufferGeometry();
  leafGeometry.setAttribute('position',new THREE.Float32BufferAttribute([0,.11,0, -.05,0,0, 0,-.10,.025, 0,.11,0, 0,-.10,.025, .05,0,0],3));
  leafGeometry.computeVertexNormals();
  const leaves = new THREE.InstancedMesh(leafGeometry,new THREE.MeshStandardMaterial({ color:0xe4b454,side:THREE.DoubleSide,roughness:1 }),T.leafCount);
  leaves.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  leaves.frustumCulled=false;
  const leafSeeds=Array.from({length:T.leafCount},()=>({x:random()*30-15,z:random()*25-13,y:.8+random()*5,speed:.45+random()*.55,phase:random()*6.28,scale:.5+random()*.6}));
  scene.add(leaves);
  let elapsed=0;
  function update(dt, motion) {
    if(motion) elapsed+=dt*T.windSpeed;
    windTime.value=elapsed;
    leafSeeds.forEach((leaf,i)=>{
      const x=((leaf.x+elapsed*leaf.speed+15)%30)-15;
      const z=leaf.z+Math.sin(elapsed*.23+leaf.phase)*1.2;
      dummy.position.set(x,landHeight(x,z)+leaf.y+Math.sin(elapsed*.8+leaf.phase)*.35,z);
      dummy.rotation.set(elapsed*.9+leaf.phase,elapsed*.6+leaf.phase,Math.sin(elapsed*1.6+leaf.phase));
      dummy.scale.setScalar(leaf.scale);dummy.updateMatrix();leaves.setMatrixAt(i,dummy.matrix);
    });
    leaves.instanceMatrix.needsUpdate=true;
    return elapsed;
  }
  return { renderer, scene, camera, green, update, dispose };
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

function addForestSky(scene, palette, sun, random) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(210, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { sunDirection: { value: sun.position.clone().normalize() }, horizon:{value:new THREE.Color(palette.horizon)}, zenith:{value:new THREE.Color(palette.zenith)} },
    vertexShader: `varying vec3 vDirection;
      void main(){vDirection=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 vDirection; uniform vec3 sunDirection; uniform vec3 horizon; uniform vec3 zenith;
      void main(){
        vec3 d=normalize(vDirection);

        vec3 col=mix(horizon,zenith,smoothstep(-.03,.8,d.y));
        float facing=max(0.,dot(d,sunDirection));
        col+=vec3(.39,.21,.055)*pow(facing,18.);
        col=mix(col,vec3(1.,.89,.62),smoothstep(.9990,.9995,facing));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  }));
  scene.add(sky);

  // Mountain ridges wrap the scene so orbiting never reveals a flat backdrop.
  for (const [radius, baseHeight, color, phase] of [
    [156, 36, palette.ridges[0], 1.5], [113, 26, palette.ridges[1], 0.4], [77, 17, palette.ridges[2], 2.1]
  ]) {
    const positions = [], colors = [], count = 96;
    const peaks = Array.from({ length: count + 1 }, (_, i) => {
      const a = i / count * Math.PI * 2;
      return baseHeight * (0.65 + 0.22 * Math.sin(a * 5 + phase) + 0.17 * Math.sin(a * 9) + random() * 0.22);
    });
    peaks[count] = peaks[0];
    for (let i = 0; i < count; i++) {
      const a = i / count * Math.PI * 2, b = (i + 1) / count * Math.PI * 2;
      const left = [Math.sin(a) * radius, peaks[i], Math.cos(a) * radius];
      const right = [Math.sin(b) * radius, peaks[i + 1], Math.cos(b) * radius];
      const middle=(a+b)/2;
      const foot=[Math.sin(middle)*radius*.78,-8,Math.cos(middle)*radius*.78];
      const previousFoot=[Math.sin(middle-Math.PI*2/count)*radius*.78,-8,Math.cos(middle-Math.PI*2/count)*radius*.78];
      const lit=new THREE.Color(color).multiplyScalar(0.98+random()*.04);
      const shade=new THREE.Color(color).multiplyScalar(0.91+random()*.04);
      positions.push(...left,...right,...foot, ...previousFoot,...left,...foot);
      for(let j=0;j<3;j++)colors.push(lit.r,lit.g,lit.b);
      for(let j=0;j<3;j++)colors.push(shade.r,shade.g,shade.b);
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    scene.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false })));
  }
}
