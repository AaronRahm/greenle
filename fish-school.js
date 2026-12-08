import * as THREE from './vendor/three.module.js';
import { TUNING as T } from './tuning.js';

// A continuous, shaped body and webbed fins replace the old primitive assembly.
// The same deformation moves the skin, fins, eyes, and gill detail together.
const varieties = [
  { depth:1, width:1, back:0x246783, flank:0x94cbd0, belly:0xe2e6ce, stripe:0xebc367, fin:0x719ea0, tip:0xe8c578, pattern:0 },
  { depth:1.18, width:.82, back:0x24597f, flank:0x4ba4bd, belly:0xb7d8c9, stripe:0x1e526b, fin:0x3698b0, tip:0xf0ce72, pattern:1 },
  { depth:1.12, width:.91, back:0x956e60, flank:0xe4ae77, belly:0xf0dbc0, stripe:0x735b51, fin:0xd99b66, tip:0xf4ce92, pattern:2 }
];
// x, height above the spine, thickness. Nonuniform cubic tangents give a rounded
// forehead, full shoulders, a narrower abdomen and a slender caudal peduncle.
const stations = [
  [-.98,.008,.006],[-.86,.052,.037],[-.70,.096,.060],[-.51,.190,.104],
  [-.27,.305,.156],[0,.365,.183],[.26,.348,.176],[.47,.285,.153],
  [.65,.202,.123],[.80,.123,.089],[.93,.066,.054],[1.015,.029,.024],[1.04,0,0]
];
function profile(x, variant) {
  let i=0;while(i<stations.length-2&&x>stations[i+1][0])i++;
  const a=stations[i],b=stations[i+1],prev=stations[Math.max(0,i-1)],next=stations[Math.min(stations.length-1,i+2)];
  const dx=b[0]-a[0],t=THREE.MathUtils.clamp((x-a[0])/dx,0,1);
  const sample=k=>Math.max(0,(2*t**3-3*t*t+1)*a[k]+(t**3-2*t*t+t)*dx*(b[k]-prev[k])/(b[0]-prev[0])
    +(-2*t**3+3*t*t)*b[k]+(t**3-t*t)*dx*(next[k]-a[k])/(next[0]-a[0]));
  return {h:sample(1)*variant.depth,w:sample(2)*variant.width,cy:.018-.025*Math.max(0,x)};
}
function surfaceZ(x,y,variant) {
  const p=profile(x,variant),ny=(y-p.cy)/(p.h*(y<p.cy?.83:1)||.001);
  return p.w*Math.sqrt(Math.max(0,1-ny*ny));
}
function geometryBuilder() {
  const positions=[],uv=[],flex=[],colors=[],indices=[];
  return {
    vertex(x,y,z,u=0,v=0,f=0,color=0xffffff){
      const id=positions.length/3,c=new THREE.Color(color);
      positions.push(x,y,z);uv.push(u,v);flex.push(f);colors.push(c.r,c.g,c.b);return id;
    },
    triangle(a,b,c){indices.push(a,b,c);},
    finish(){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      g.setAttribute('finFlex',new THREE.Float32BufferAttribute(flex,1));
      g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
    }
  };
}
function bodyGeometry(variant) {
  const builder=geometryBuilder(),lengthSteps=64,ringSteps=36;
  for(let i=0;i<=lengthSteps;i++) {
    const x=-.98+i/lengthSteps*2.02,p=profile(x,variant);
    for(let j=0;j<=ringSteps;j++) {
      const theta=j/ringSteps*Math.PI*2,sy=Math.sin(theta);
      builder.vertex(x,p.cy+sy*p.h*(sy<0?.83:1),Math.cos(theta)*p.w,i/lengthSteps,j/ringSteps);
    }
  }
  for(let i=0;i<lengthSteps;i++)for(let j=0;j<ringSteps;j++) {
    const a=i*(ringSteps+1)+j,b=a+ringSteps+1;
    builder.triangle(a,b,a+1);builder.triangle(a+1,b,b+1);
  }
  return builder.finish();
}
function finGeometry(variant) {
  const b=geometryBuilder();
  function membrane(root,edge,columns=32,flutter=()=>0) {
    const rows=7,grid=[];
    for(let i=0;i<=columns;i++) {
      const u=i/columns,a=root(u),c=edge(u),line=[];
      for(let j=0;j<=rows;j++) {
        const v=j/rows;
        line.push(b.vertex(THREE.MathUtils.lerp(a[0],c[0],v),THREE.MathUtils.lerp(a[1],c[1],v),
          THREE.MathUtils.lerp(a[2],c[2],v)+Math.sin(v*Math.PI)*Math.sin(u*Math.PI)*.012,u,v,flutter(u,v)));
      }grid.push(line);
    }
    for(let i=0;i<columns;i++)for(let j=0;j<rows;j++) {
      b.triangle(grid[i][j],grid[i+1][j],grid[i][j+1]);
      b.triangle(grid[i][j+1],grid[i+1][j],grid[i+1][j+1]);
    }
  }
  // A curved, forked tail, rooted over the peduncle rather than a detached cone.
  membrane(u=>[-.88,(u-.5)*.09+.014,0],u=>[-1.18-.34*Math.abs(u*2-1)**.72,(u-.5)*.73+.014,0],40);
  // Dorsal and anal fins grow from the body's actual upper/lower profile.
  for(const side of [1,-1]) {
    const xAt=u=>.52-u*1.22;
    const root=u=>{const x=xAt(u),p=profile(x,variant);return [x,p.cy+side*p.h*(side<0?.83:1),0];};
    membrane(root,u=>{
      const [x,y]=root(u),envelope=Math.sin(Math.PI*u)**.72;
      const height=envelope*(side===1?.19:.12)*(1+.12*Math.sin(u*26*Math.PI));
      return [x-.09*envelope,y+side*height,0];
    },48);
  }
  // Paired pectoral fins: swept, curved membranes with a soft flutter at the tips.
  for(const side of [-1,1]) {
    membrane(u=>{const x=.34,y=-.035+(u-.5)*.025;return [x,y,side*surfaceZ(x,y,variant)];},u=>{
      const spread=Math.sin(Math.PI*u)**.65;
      return [.30-.57*spread,-.04-.17*u,side*(.14+.24*spread)*variant.width];
    },28,(u,v)=>side*Math.sin(u*Math.PI)*v*v);
    membrane(u=>[.05,-.28*variant.depth,side*.065],u=>[-.13-.10*Math.sin(Math.PI*u),(-.29-.14*Math.sin(Math.PI*u))*variant.depth,side*(.07+.08*Math.sin(Math.PI*u))],16,(u,v)=>side*.3*Math.sin(u*Math.PI)*v*v);
  }
  return b.finish();
}
function detailGeometry(variant) {
  const b=geometryBuilder();
  const onSkin=(x,y,side,raise=.002)=>[x,y,side*(surfaceZ(x,y,variant)+raise)];
  function line(points,side,width,color) {
    const curve=new THREE.CatmullRomCurve3(points.map(([x,y])=>new THREE.Vector3(x,y,0))),ids=[];
    for(let i=0;i<=32;i++) {
      const p=curve.getPoint(i/32),t=curve.getTangent(i/32),n=new THREE.Vector2(-t.y,t.x).multiplyScalar(width);
      ids.push([b.vertex(...onSkin(p.x+n.x,p.y+n.y,side),0,0,0,color),b.vertex(...onSkin(p.x-n.x,p.y-n.y,side),0,0,0,color)]);
    }
    for(let i=0;i<32;i++){b.triangle(ids[i][0],ids[i+1][0],ids[i][1]);b.triangle(ids[i][1],ids[i+1][0],ids[i+1][1]);}
  }
  for(const side of [-1,1]) {
    // Flush iris, pupil and catchlight follow the cheek, avoiding floating eyes.
    const eyeX=.707,eyeY=.058*variant.depth,rings=[0,.022,.033,.044,.049],eyeColors=[0x102732,0x102732,0xc8b27a,0xe8d19a,0x41616a],ids=[];
    for(let r=0;r<rings.length;r++) {
      const ring=[];
      for(let j=0;j<=32;j++) {
        const theta=j/32*Math.PI*2,x=eyeX+Math.cos(theta)*rings[r],y=eyeY+Math.sin(theta)*rings[r];
        const bulge=.004+.009*(1-rings[r]/.049);
        ring.push(b.vertex(...onSkin(x,y,side,bulge),0,0,0,eyeColors[r]));
      }ids.push(ring);
    }
    for(let r=0;r<rings.length-1;r++)for(let j=0;j<32;j++) {
      b.triangle(ids[r][j],ids[r+1][j],ids[r][j+1]);b.triangle(ids[r][j+1],ids[r+1][j],ids[r+1][j+1]);
    }
    const glint=b.vertex(...onSkin(eyeX+.009,eyeY+.012,side,.016),0,0,0,0xf5f2dc);
    for(let j=0;j<16;j++) {
      const point=theta=>onSkin(eyeX+.009+Math.cos(theta)*.006,eyeY+.012+Math.sin(theta)*.006,side,.016);
      b.triangle(glint,b.vertex(...point(j/16*Math.PI*2),0,0,0,0xf5f2dc),b.vertex(...point((j+1)/16*Math.PI*2),0,0,0,0xf5f2dc));
    }
    const gill=[[.52,.22],[.41,.15],[.36,.02],[.40,-.12],[.49,-.19]].map(([x,y])=>[x,y*variant.depth]);
    line(gill,side,.0045,0x3e6365);
    line(gill.map(([x,y])=>[x+.018,y]),side,.002,0xb6cbb9);
    line([[1.02,-.014],[.96,-.030],[.88,-.039],[.83,-.030]],side,.0035,0x465953);
    // Fine lateral line, visible as a subtle seam rather than a painted cartoon outline.
    line([[-.73,.02],[-.34,.045],[.05,.07],[.30,.08]],side,.0018,0x668f8d);
  }
  return b.finish();
}
const deformation = `
  attribute float swimPhase;
  attribute float finFlex;
  uniform float fishTime;
  uniform float tailRate;
  varying vec3 vFishPoint;
  varying vec2 vFishUV;
  float bodyBend(float x) {
    float weight=1.-smoothstep(-1.5,.55,x);
    return sin(fishTime*tailRate+swimPhase+x*2.65)*weight*weight*.22;
  }
`;
function swimMaterial(material,time,part,variant) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.fishTime=time;shader.uniforms.tailRate={value:T.fishTailRate};
    shader.vertexShader=deformation+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
      objectNormal.x-=(bodyBend(position.x+.005)-bodyBend(position.x-.005))/.01*objectNormal.z;
    `);
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      vFishPoint=position;vFishUV=uv;
      transformed.z+=bodyBend(position.x);
      transformed.y+=sin(fishTime*tailRate*1.25+swimPhase)*finFlex*.065;
    `);
    shader.fragmentShader='varying vec3 vFishPoint; varying vec2 vFishUV;\n'+shader.fragmentShader;
    if(part==='body') {
      for(const key of ['back','flank','belly','stripe'])shader.uniforms[key]={value:new THREE.Color(variant[key])};
      shader.uniforms.pattern={value:variant.pattern};shader.uniforms.bodyDepth={value:variant.depth};
      shader.fragmentShader='uniform vec3 back;uniform vec3 flank;uniform vec3 belly;uniform vec3 stripe;uniform float pattern;uniform float bodyDepth;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float y=vFishPoint.y/bodyDepth;
        vec3 skin=mix(flank,back,smoothstep(.04,.31,y));
        skin=mix(skin,belly,1.-smoothstep(-.28,-.065,y));
        float face=1.-smoothstep(.40,.70,vFishPoint.x);
        float stripeWeight=(1.-smoothstep(.018,.045,abs(y-.025)))*face;
        if(pattern<.5)skin=mix(skin,stripe,stripeWeight*.8);
        if(pattern>.5&&pattern<1.5){float band=1.-smoothstep(.035,.085,abs(vFishPoint.x-.62+y*.17));skin=mix(skin,stripe,band*.65);}
        if(pattern>1.5){float bars=pow(.5+.5*cos(vFishPoint.x*19.+y*2.5),12.);skin=mix(skin,stripe,bars*.35*face);}
        float row=floor(vFishUV.y*32.);
        vec2 scaleUV=vec2(fract(vFishUV.x*44.+mod(row,2.)*.5),fract(vFishUV.y*32.));
        float arc=abs(length((scaleUV-.5)*vec2(1.1,1.7))-.49);
        float scales=(1.-smoothstep(.025,.075,arc))*face;
        skin*=1.-scales*.10;
        skin+=vec3(.035)*scales*smoothstep(-.1,.2,y);
        diffuseColor.rgb*=skin;
      `);
    } else if(part==='fin') {
      shader.uniforms.finColor={value:new THREE.Color(variant.fin)};shader.uniforms.tipColor={value:new THREE.Color(variant.tip)};
      shader.fragmentShader='uniform vec3 finColor;uniform vec3 tipColor;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
        float rays=pow(.5+.5*cos(vFishUV.x*3.14159*48.),12.);
        vec3 fin=mix(finColor,tipColor,smoothstep(.55,.98,vFishUV.y));
        fin*=.9+.24*rays;
        diffuseColor.rgb*=fin;
        diffuseColor.a*=mix(.90,.67,vFishUV.y)+rays*.12;
      `);
    }
  };
  material.customProgramCacheKey=()=>`reef-fish-${part}-v1`;
  return material;
}

export function createFishSchool(scene,random) {
  const time={value:0},dummy=new THREE.Object3D(),batches=[];
  for(let variety=0;variety<varieties.length;variety++) {
    const variant=varieties[variety],count=Math.floor(T.fishCount/3)+(variety<T.fishCount%3?1:0);
    const fish=Array.from({length:count},(_,i)=>({
      // Loose three-dimensional formations replace the previous rows of identical ovals.
      school:variety,along:(random()-.5)*10,across:(random()-.5)*3.2,
      y:(random()-.5)*1.7,phase:random()*Math.PI*2,size:T.fishSize*(.76+random()*.48)
    }));
    const phases=new THREE.InstancedBufferAttribute(new Float32Array(fish.map(f=>f.phase)),1);
    const body=bodyGeometry(variant),fins=finGeometry(variant),details=detailGeometry(variant);
    const skin=swimMaterial(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.43,metalness:.12,emissive:variant.flank,emissiveIntensity:.07}),time,'body',variant);
    const membrane=swimMaterial(new THREE.MeshStandardMaterial({color:0xffffff,side:THREE.DoubleSide,roughness:.60,transparent:true,depthWrite:false}),time,'fin',variant);
    const markings=swimMaterial(new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),time,'detail',variant);
    const meshes=[[body,skin],[fins,membrane],[details,markings]].map(([geometry,material])=>{
      geometry.setAttribute('swimPhase',phases);
      const mesh=new THREE.InstancedMesh(geometry,material,count);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;scene.add(mesh);return mesh;
    });
    batches.push({fish,meshes});
  }
  return {update(elapsed){
    time.value=elapsed;
    for(const {fish,meshes} of batches) {
      fish.forEach((f,i)=>{
        const a=elapsed*T.fishCruiseRate+f.school*Math.PI*2/3-.20;
        const centerX=Math.sin(a)*13,centerZ=-12+Math.cos(a)*4-f.school*.8;
        const heading=Math.atan2(-Math.sin(a)*4,Math.cos(a)*13),c=Math.cos(heading),s=Math.sin(heading);
        const along=f.along+Math.sin(elapsed*.35+f.phase)*.20;
        const across=f.across+Math.sin(elapsed*.28+f.phase)*.18;
        dummy.position.set(centerX+c*along-s*across,3.05+f.school*.25+f.y+Math.sin(elapsed*.65+f.phase)*.10,centerZ+s*along+c*across);
        dummy.rotation.set(0,-heading+Math.sin(elapsed*.4+f.phase)*.035,Math.cos(elapsed*.65+f.phase)*.025);
        dummy.scale.setScalar(f.size);dummy.updateMatrix();
        for(const mesh of meshes)mesh.setMatrixAt(i,dummy.matrix);
      });
      for(const mesh of meshes)mesh.instanceMatrix.needsUpdate=true;
    }
  }};
}
