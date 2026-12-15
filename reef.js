import * as THREE from './vendor/three.module.js';
import { createFishSchool } from './fish-school.js';

const TAU = 2*Math.PI;
const water = `
  void main(){
    vec3 d=normalize(ray);
    float a=atan(d.x,-d.z);
    float h=d.y;
    vec3 sea=mix(vec3(.018,.16,.31),vec3(.016,.57,.68),smoothstep(-.09,.19,h));
    sea=mix(sea,vec3(.42,.94,.87),smoothstep(.16,.51,h));
    float x=a-.48*h+.014*sin(7.*a+time*.22);
    float light=pow(.5+.5*cos(x+.26),9.);
    float waves=sin(21.*x+.19*time)+.72*sin(39.*x-.22*time)+.44*cos(92.*x+time*.33);
    float shafts=pow(clamp(.52+.23*waves,0.,1.),3.);
    sea += vec3(.41,.6,.48)*(.37+shafts)*(.32+.68*light)*smoothstep(-.07,.26,h);
    // Broken glints on the underside of the surface.
    vec2 uv = d.xz/max(.07,h);
    float shimmer=sin(uv.x*4.+sin(uv.y*3.+time*.5))+cos(uv.y*5.+time*.44);
    sea += vec3(.34,.46,.43)*smoothstep(.8,1.87,shimmer)*smoothstep(.12,.36,h);
    gl_FragColor=vec4(sea,1.);
  }`;

export function createReef(ctx) {
  const {surroundings, sky, random, batch} = ctx;
  sky(water);
  const rock = batch(new THREE.DodecahedronGeometry(),{shadow:true});
  const wall = batch(new THREE.DodecahedronGeometry());
  // Leave open water between outcrops, with receding silhouettes of the reef.
  for(let i=0;i<48;i++) {
    const a=i*TAU/48, r=34+random()*19;
    const h=2+random()*4+Math.pow(Math.cos(a*4+.8),6)*8;
    wall([r*Math.sin(a),-2,-r*Math.cos(a)],[3+random()*5,h,4],0x143352,a);
  }
  gardens(ctx,rock);
  kelp(ctx);
  bubbles(ctx);
  const fish = createFishSchool(surroundings,random);
  const rays = mantaPair(ctx);
  return {update(elapsed) {
    fish.update(elapsed);
    rays(elapsed);
  }};
}

// A broken stone bridge at the edge of the reef, colonised by a garden of
// branching corals, sponges and broad overlapping plates.
function gardens(ctx,rock) {
  const {batch,ground,random} = ctx;
  const shelf = batch(new THREE.IcosahedronGeometry(1,1),{shadow:true});
  const branch = batch(new THREE.CylinderGeometry(.65,1,1,5),{shadow:true});
  const sponge = batch(new THREE.CylinderGeometry(1,.61,1,9),{shadow:true});
  const joint = batch(new THREE.IcosahedronGeometry(1));
  const up=new THREE.Vector3(0,1,0);
  function fan(x,y,z,h,yaw,tint) {
    function stem(start,angle,size,depth) {
      const u=size*Math.sin(angle);
      const end = new THREE.Vector3(start.x+u*Math.cos(yaw),start.y+size*Math.cos(angle),
        start.z-u*Math.sin(yaw)+(random()-.5)*size*.45);
      const delta=end.clone().sub(start), middle=start.clone().lerp(end,.5);
      const length=delta.length(), width=size*.24;
      const q=new THREE.Quaternion().setFromUnitVectors(up,delta.normalize());
      branch(middle.toArray(),[width,length*1.12,width],tint,q);
      const tip=width*(depth ? .93 : 1.12);
      joint(end.toArray(),[tip,tip,tip],depth?tint:0xffbe76);
      if(depth) {
        stem(end,angle*.72-.28-random()*.54,size*(.62+.22*random()),depth-1);
        stem(end,angle*.72+.28+random()*.54,size*(.62+.22*random()),depth-1);
      }
    }
    const root = new THREE.Vector3(x,y,z);
    stem(root,random()*.3-.15,h*.415,3);
    for(const side of [-1,1]) {
      stem(root,side*1.03,h*.33,3);
    }
  }
  function plates(x,y,z,size) {
    const color = random()>.45?0xf77158:0xef953c;
    for(let i=0;i<6;i++) {
      const a=i*2.4,r=size*(.44+random()*.27)*(1.-i*.062);
      const center=[x+Math.cos(a)*size*.29,y+size*i*.15,z+Math.sin(a)*size*.29];
      shelf(center,[r,.145*size,r*.79],color,a,.23);
      shelf([center[0],center[1]+size*.04,center[2]],[r*1.02,.075*size,r*.83],0xffbd62,a,.23);
    }
  }
  function tubes(x,y,z,size) {
    const color=random()>.45?0xc159df:0xff9039;
    for (let i=0;i<6;i++) {
      const a=i*2.4,h=size*(.53+random()*.54), w=.18*h, lean=.1+random()*.49;
      const center = d => [x+Math.cos(a)*(.24*size+d*Math.sin(lean)),y+d*Math.cos(lean),
        z-Math.sin(a)*(.24*size+d*Math.sin(lean))];
      sponge(center(h*.5),[w,h,w],color,a,-lean);
      sponge(center(h),[w*1.12,h*.096,w*1.12],color===0xc159df?0xfba5fa:0xffcf62,a,-lean);
      sponge(center(h*1.051),[w*.81,.01,w*.81],0x361742,a,-lean);
    }
  }
  // Rocks along an arch follow an ellipse, with the ends buried in the sand.
  for (const [cx,cz,scale,turn] of [[-11,-23,1,.24],[19,16,.86,.87]]) {
    const nearFace = -Math.sign(cz)*scale*1.12;
    for (let i=0;i<=16;i++) {
      const a=i*Math.PI/16, u=Math.cos(a)*6.65*scale;
      const x=cx+u*Math.cos(turn),z=cz-u*Math.sin(turn);
      const y=(Math.sin(a)*7.2-.23)*scale;
      const w=(1.4+random()*.69)*scale;
      rock([x,y,z],[w,1.54*scale,2*scale],i%3?0x24546a:0x225068,turn,a);
      if (i%2===0) plates(x+nearFace*Math.sin(turn),y+.71*scale,z+nearFace*Math.cos(turn),scale*1.3);
      if (i>1&&i<15&&i%2===1) fan(x,y+scale,z,scale*1.7,turn,0xff6056);
    }
  }
  const tints=[0xff453f,0xfc5e86,0xf88c32,0xff6248];
  for(let i=0;i<37;i++) {
    const a=(i+.24*random())*TAU/37;
    const r=15.8+random()*4,x=Math.sin(a)*r,z=-Math.cos(a)*r;
    const size=(.98+random()*.91)*(i===0 ? .48 : 1);
    const y=ground(x,z);
    rock([x,y,z],[size*1.34,size*.71,size],i%2?0x21576d:0x387878,a,.2);
    const top=y+size*.48;
    if(i%3!==1) fan(x,top,z,size*1.19,-a+.4,tints[i%4]);
    else tubes(x,top,z,size);
    const dx=Math.cos(a)*size*.72,dz=Math.sin(a)*size*.72;
    plates(x+dx,top-size*.31,z+dz,size*.77);
    if(i%3!==1) tubes(x-dx,top-size*.29,z-dz,size*.75);
    for(let j=0;j<4;j++) {
      const px=x+random()*4-2,pz=z+random()*4-2,s=.2+random()*.78;
      rock([px,ground(px,pz),pz],[s,s*.66,s*.78],0x326b77,a);
    }
  }
}

// Each tapered blade curves along a folded midrib. Only the upper portion
// bends with the current, so the roots stay fixed to the seabed.
function kelp({batch, random, ground, time}) {
  const blade = new THREE.PlaneGeometry(1,1,2,12);
  const p=blade.attributes.position;
  for(let i=0;i<p.count;i++){
    const x=p.getX(i), t=p.getY(i)+.5;
    const width=.04+Math.pow(Math.sin(Math.PI*t),.62);
    p.setXYZ(i,x*width+.38*Math.sin(6*t),t,(x===0 ? .19 : 0)*width+.4*Math.sin(t*8));
  }
  blade.computeVertexNormals();
  const material=new THREE.MeshStandardMaterial({side:THREE.DoubleSide,flatShading:true});
  material.onBeforeCompile=shader=>{
    shader.uniforms.time=time;
    shader.vertexShader='uniform float time;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float phase = instanceMatrix[3].x*.64 + instanceMatrix[3].z*.45 + time*.61;
      transformed.x += 1.37*position.y*sin(phase-position.y*3.);
      transformed.z += .7*position.y*cos(phase-position.y*4.);
      vColor *= .43 + position.y*.79;
    `);
  };
  const plant=batch(blade,{material});
  const tints=[0x21967d,0x4dcc91,0x20868a,0x86c161,0x2db5a1];
  for(let i=0;i<54;i++){
    const a=TAU*i/54;
    const r=i%2?14.5+random()*2:21+random()*4;
    const height=i%2 ? .46+random()*.88 : 1.7+random()*5.6;
    for(let j=0;j<9;j++){
      const x=Math.sin(a)*r+random()*1.6-.8,z=-Math.cos(a)*r+random()*1.6-.8;
      const h=height*(.43+random()*.69), w=h*.063+.12;
      plant([x,ground(x,z)-.14,z],[w,h,w],tints[j%5],random()*TAU,(random()-.5)*.73);
    }
  }
}

function bubbles({world,random,ground,time}) {
  const points=[];
  for(let i=0;i<19;i++) {
    const a=(i+.43)*TAU/19, r=11+random()*6;
    const x=Math.sin(a)*r,z=-Math.cos(a)*r;
    for(let j=0;j<14;j++) points.push(new THREE.Vector3(
      x+random()*.74,ground(x,z)+random()*11,z+random()*.74));
  }
  const geometry=new THREE.BufferGeometry().setFromPoints(points);
  const streams=new THREE.Points(geometry,new THREE.ShaderMaterial({
    transparent:true, depthWrite:false, uniforms:{time},
    vertexShader:`uniform float time; varying float opacity;
      void main() {
        vec3 p = position;
        float seed=fract(sin(position.z*27.)*93.);
        p.y=mod(p.y+time*(.29+.19*seed),11.);
        p.x+=.18*sin(p.y*2.+seed*6.)+.03*p.y;
        vec4 view=modelViewMatrix*vec4(p,1.);
        opacity=smoothstep(1.,3.,p.y)*smoothstep(4.,12.,-view.z);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((45.+seed*148.)/max(1.,-view.z),2.,18.);
      }`,
    fragmentShader:`varying float opacity;
      void main(){
        vec2 v=gl_PointCoord-.5;
        float r=length(v);
        float rim=smoothstep(.29,.44,r)*(1.-smoothstep(.43,.5,r));
        float glint=1.-smoothstep(.02,.18,length(v+vec2(.14,.22)));
        gl_FragColor=vec4(.74,1.,.98,opacity*(rim*.36+glint*.91+.035*step(r,.45)));
      }`
  }));
  world.add(streams);
}

// Sweep a tapered cross-section from the ray's back to its wingtips. The
// wave travels outwards from the shoulders while the tail trails the body.
function mantaPair({world,time}) {
  const positions=[], colours=[];
  function face(a,b,c,color) {
    positions.push(...a,...b,...c);
    const {r,g,b:blue}=new THREE.Color(color);
    for(let i=0;i<3;i++) colours.push(r,g,blue);
  }
  const back=0x142c51, wing=0x103657, belly=0x729192;
  for(const side of [-1,1]) {
    let last;
    // span, leading edge, trailing edge, thickness
    for(const [span,front,rear,h] of [[0,1.45,-1.44,.43],[.53,1.34,-1.22,.36],
      [1.18,.93,-.91,.22],[1.9,.42,-.94,.14],[2.74,-.22,-1.02,.09],[3.78,-1.26,-1.32,.01]]) {
      const z=span*side;
      const next=[[front,0,z],[(front+rear)*.5,h,z],[rear,0,z],[(front+rear)*.5,-h*.7,z]];
      if(last) for(let j=0;j<4;j++) {
        const k=(j+1)%4, tint=j<2 ? (j===0?wing:back) : (span<2?belly:wing);
        face(last[j],last[k],next[j],tint);
        face(next[j],last[k],next[k],tint);
      }
      last=next;
    }
    // Paired curved head fins and a fine whip-like tail.
    const tip=[1.91,.07,side*.32], root=[1.03,.08,side*.61], bend=[1.73,-.13,side*.58];
    face(root,bend,tip,wing);
    face(root,[1.44,-.1,side*.26],tip,back);
    face([-1.02,0,side*.17],[-1.16,.11,0],[-3.84,.19,0],back);
    face([-1.02,0,side*.17],[-1.16,-.09,0],[-3.84,.19,0],back);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  const gliders = [1,.68].map((size,index)=>{
    const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide,vertexColors:true});
    material.onBeforeCompile=shader=>{
      shader.uniforms.time=time;
      shader.uniforms.offset={value:index*1.7};
      shader.vertexShader='varying vec3 local; uniform float time; uniform float offset;\n'+shader.vertexShader;
      shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        local=position;
        float span=abs(position.z)*.265;
        float beat=sin(time*1.26+offset-span*1.9);
        transformed.y+=span*span*beat*1.42;
        transformed.z*=1.-.1*span*beat*beat;
        transformed.z+=smoothstep(1.4,3.84,-position.x)*.45*sin(time+position.x);
      `);
      // The paired rows of gill slits show as a ray banks over the green.
      shader.fragmentShader='varying vec3 local;\n'+shader.fragmentShader;
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        float wing = abs(local.z);
        float gills = smoothstep(.19,.28,wing)*(1.-smoothstep(.61,.72,wing));
        float u = local.x-.3*wing*wing;
        gills *= step(.06,u)*step(u,.94)*step(local.y,-.05);
        diffuseColor.rgb *= 1.-.84*gills*pow(.5+.5*cos(u*36.),3.);
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.005,.037,.078),smoothstep(.4,1.94,wing));
      `);
    };
    const mesh=new THREE.Mesh(geometry,material);
    mesh.scale.setScalar(size);
    world.add(mesh);
    return mesh;
  });
  return elapsed=>gliders.forEach((ray,i)=>{
    const a=.48-elapsed*.053+i*.205,r=27+i*3;
    ray.position.set(r*Math.sin(a),6.74+i*.95+.55*Math.sin(elapsed*.49+i),-r*Math.cos(a));
    ray.rotation.set(.21+.18*Math.cos(elapsed*.33+i), Math.PI-a,.06*Math.sin(elapsed*.5),'YXZ');
  });
}
