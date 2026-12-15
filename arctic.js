import * as THREE from './vendor/three.module.js';

const TAU = 2 * Math.PI;

// Colour the night sky directly in display space, like the painted Pinehaven
// ridges. The lower hem of each curtain is brighter than its long streaks.
const polarNight = `
  float hash(vec2 p) {
    vec3 p3 = fract(p.xyx * vec3(.1031,.1030,.0973));
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x+p3.y)*p3.z);
  }
  vec3 curtain(float a, float h, float t, float base, vec3 hem) {
    float fold = sin(a*5. + t) + .43*sin(a*13. - t) + .15*sin(a*24.+t);
    float edge = base + .031*fold;
    float y = h-edge;
    float x = a + .03*fold - .19*y + .008*t;
    float threads = .62 + .16*sin(x*74.+t) + .13*sin(x*218.) + .09*sin(x*412.-t);
    float light = smoothstep(-.010, .008, y) * exp(-max(y,0.)*19.);
    float glow = exp(-abs(y)*34.);
    vec3 colour = mix(hem, vec3(.5,.2,.96), smoothstep(.012,.113,y));
    return colour * (threads*light + .21*glow);
  }
  void main() {
    vec3 d = normalize(ray);
    float a = atan(d.x,-d.z);
    float h = d.y;
    vec3 sky = mix(vec3(.98,.61,.62), vec3(.24,.28,.55), smoothstep(.0,.117,h));
    sky = mix(sky,vec3(.026,.058,.18),smoothstep(.07,.214,h));
    vec2 cell = vec2(a,h)*108.;
    vec2 id = floor(cell);
    float seed = hash(id);
    vec2 star = .17 + .66*vec2(hash(id+7.),hash(id+12.));
    float size = .055 + .105*pow(seed,12.);
    float shine = 1.-smoothstep(.0,size,length(fract(cell)-star));
    sky += vec3(.86,.94,1.) * shine * step(.87,seed) * smoothstep(.06,.135,h);
    sky += curtain(a+.65,h,time*.075,.174,vec3(.07,.5,.77))*.72;
    sky += curtain(a,h,time*.116,.12,vec3(.045,1.,.65)) * (.79+.23*sin(4.*a+.3));
    float moon = distance(d,normalize(vec3(-.316,.156,-1.)));
    sky += vec3(.43,.54,.67) * exp(-moon*23.);
    sky = mix(sky,vec3(1.,.98,.86),1.-smoothstep(.022,.0236,moon));
    gl_FragColor = vec4(sky,1.);
  }`;

// A continuous ring of ridges, with a snow line broken up by the spurs
// running down each peak. Lower saddles frame the moon and the first flag.
function mountains(world, random) {
  const positions = [], colours = [];
  function face(a,b,c,tint) {
    positions.push(...a,...b,...c);
    const {r,g,b:blue} = new THREE.Color(tint);
    for (let i=0; i<3; i++) colours.push(r,g,blue);
  }
  const point = (a, r, h) => [Math.sin(a)*r, h, -Math.cos(a)*r];
  const mix = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t);
  for (const [radius,count,base,lit,dark,snow,ice] of [
    [126,42,.115,0x7776ae,0x636190,0xf7cada,0xb6a4d3],
    [83,28,.099,0x435185,0x2d3968,0xbcdffa,0x728ac0],
    [52,36,.064,0x253960,0x19294d,0x7296c9,0x445b8d]
  ]) {
    const step = TAU/count;
    const saddles = Array.from({length:count}, (_,i)=>
      point(i*step,radius,radius*(.018+base*random()*.43)));
    for (let i=0; i<count; i++) {
      const a=(i+.27+random()*.5)*step;
      const gap = Math.abs(Math.sin(a+.306))<.125;
      const top = point(a,radius,radius*base*(.86+random()*.77)*(gap ? .65 : 1));
      const left=saddles[i], right=saddles[(i+1)%count];
      const foot=point(a+(random()-.5)*step*.83,radius*.77,-3);
      const low=point(i*step,radius*.84,-4), end=point((i+1)*step,radius*.84,-4);
      const ridge=mix(top,foot,.31+random()*.21);
      for(const [edge,floor,shade,cap] of [[left,low,lit,snow],[right,end,dark,ice]]) {
        const line=mix(top,edge,.48+random()*.35);
        const crevice=mix(top,mix(edge,foot,.4),.23+random()*.18);
        face(top,line,crevice,cap);
        face(top,crevice,ridge,cap);
        face(line,edge,foot,shade);
        face(line,foot,crevice,shade);
        face(foot,ridge,crevice,shade);
        face(edge,floor,foot,shade);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  world.add(new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
    side:THREE.DoubleSide,vertexColors:true,fog:false,toneMapped:false
  })));
}

function lodges({world, time, ground, batch}) {
  const block = batch(new THREE.BoxGeometry(),{shadow:true});
  const light = batch(new THREE.BoxGeometry(),{material:new THREE.MeshBasicMaterial({toneMapped:false})});
  const roofs = 0x442737, timber = 0xa05b41, snow = 0xdaf4ff;
  const chimneys = [], glows = [];
  function lodge(x,z,yaw,scale) {
    const floor=ground(x,z)+.62;
    const place = (u,y,v)=>[
      x+scale*(u*Math.cos(yaw)+v*Math.sin(yaw)),
      floor+scale*y,
      z+scale*(v*Math.cos(yaw)-u*Math.sin(yaw))
    ];
    function box(u,y,v,w,h,d,color,roll=0,emit=false) {
      (emit ? light : block)(place(u,y,v),[w*scale,h*scale,d*scale],color,yaw,roll);
    }
    box(0,-.46,0,5.6,1,4.4,0x394059);
    box(0,1.11,0,5.3,2.25,4,timber);
    // Shorter timbers close the triangular gables beneath the roof.
    for(let i=0;i<11;i++) box(0,2.26+i*.19,0,5.35-i*.48,.22,4,i%2?0x854534:timber);
    for(const side of [-1,1]) {
      const u=side*1.48, slope=-side*.68;
      box(u,3.24,0,4.08,.22,5.25,roofs,slope);
      box(u,3.45,0,4.21,.32,5.35,snow,slope);
      box(side*2.63,1.11,2,.19,2.38,.21,roofs);
      box(side*1.56,1.31,2,1.31,1.24,.17,roofs);
      glows.push(place(side*1.56,1.31,2.22));
      box(side*1.56,.72,2.13,1.46,.12,.33,snow);
      for (const offset of [-.29,.29]) {
        for (const row of [1.06,1.57]) {
          box(side*1.56+offset,row,2.101,.49,.43,.05,0xffbc55,0,true);
          box(side*2.66,row,offset,.05,.43,.49,0xffc25c,0,true);
        }
      }
    }
    box(0,1,2,.99,2,.22,roofs);
    box(0,1.4,2.12,.53,.62,.03,0xffda8b,0,true);
    box(0,2.25,2.42,1.77,.18,.99,snow);
    box(0,3.19,2,.88,.88,.17,roofs);
    box(0,3.19,2.11,.61,.61,.08,0xffcf72,0,true);
    glows.push(place(0,3.19,2.22));
    for(let i=0;i<3;i++) box(0,-.1-.21*i,2.47+.36*i,1.95,.2,.4,timber);
    box(1.84,3.65,-.65,.62,2.64,.66,roofs);
    box(1.84,4.93,-.65,.8,.16,.78,snow);
    chimneys.push(place(1.84,4.98,-.65));
  }
  lodge(10,-18,-.73,1);
  lodge(-22,9,1.92,.78);
  lodge(8,27,-2.56,.67);

  // A few amber lamps lead out of the snow and up to the cabin.
  for(const [x,z] of [[5.2,-14.4],[5.69,-12.84],[9.93,-11.2],[12.65,-12.1],[-17,7.8],[-15,9.4],[7,21]]) {
    const y=ground(x,z)-.41;
    block([x,y+.63,z],[.12,1.41,.12],roofs);
    block([x,y+1.35,z],[.39,.09,.39],roofs);
    light([x,y+1.56,z],[.23,.35,.23],0xffce70);
    glows.push([x,y+1.56,z]);
    block([x,y+1.8,z],[.42,.15,.42],snow);
  }
  const halos = new THREE.BufferGeometry().setFromPoints(glows.map(p=>new THREE.Vector3(...p)));
  world.add(new THREE.Points(halos,new THREE.ShaderMaterial({
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
    vertexShader:`void main(){
      vec4 view=modelViewMatrix*vec4(position,1.);
      view.z+=.22;
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(1850./max(1.,-view.z),1.,110.);
    }`,
    fragmentShader:`void main(){
      float halo = max(0.,1.-2.*length(gl_PointCoord-.5));
      gl_FragColor=vec4(1.,.48,.14,halo*halo*.48);
    }`
  })));
  // Wisps of woodsmoke expand and fade as they drift away from the roof.
  const puffs = new THREE.BufferGeometry().setFromPoints(chimneys.flatMap(p =>
    Array.from({length:12},()=>new THREE.Vector3(...p))));
  const smoke = new THREE.Points(puffs,new THREE.ShaderMaterial({
    uniforms:{time},depthWrite:false,transparent:true,
    vertexShader:`uniform float time; varying float opacity;
      void main(){
        float seed = float(gl_VertexID)/12.;
        float rise = fract(seed+time*.126);
        vec3 p = position + vec3(rise*rise*2.6+.12*sin(18.*seed+time),rise*3.8,0.);
        vec4 view = modelViewMatrix*vec4(p,1.);
        opacity = .24*(1.-rise);
        gl_Position = projectionMatrix*view;
        gl_PointSize = (13.+rise*59.)*13./max(1.,-view.z);
      }`,
    fragmentShader:`varying float opacity;
      void main(){
        float a = 1.-smoothstep(.12,.5,length(gl_PointCoord-.5));
        gl_FragColor=vec4(.8,.84,1.,a*opacity);
      }`
  }));
  smoke.frustumCulled=false;
  world.add(smoke);
}

function snowfall({world, random, time}) {
  const flakes = Array.from({length:540},()=>new THREE.Vector3(
    random()*46-23,random()*13,random()*46-23));
  const geometry=new THREE.BufferGeometry().setFromPoints(flakes);
  const snow = new THREE.Points(geometry,new THREE.ShaderMaterial({
    uniforms:{time}, transparent:true, depthWrite:false,
    vertexShader:`uniform float time; varying float opacity;
      void main(){
        vec3 p = position;
        float speed = .32 + .18*sin(position.z);
        p.y = mod(p.y-speed*time,13.);
        p.x += .72*sin(.55*time+position.y)+.28*sin(1.2*time+position.x);
        vec4 view = modelViewMatrix*vec4(p,1.);
        opacity = .77*smoothstep(2.,7.,-view.z)*smoothstep(.45,2.,p.y);
        gl_PointSize = clamp(45./max(1.,-view.z),1.4,5.);
        gl_Position = projectionMatrix*view;
      }`,
    fragmentShader:`varying float opacity;
      void main(){gl_FragColor=vec4(.95,1.,1.,opacity*(1.-smoothstep(.1,.5,length(gl_PointCoord-.5))));}`
  }));
  world.add(snow);
}

export function createArctic(ctx) {
  const {world, ground, random, batch, sky} = ctx;
  sky(polarNight);
  mountains(world,random);
  const trunk = batch(new THREE.CylinderGeometry(.69,1,1,6),{shadow:true});
  const skirt = new THREE.ConeGeometry(1,1,11,3);
  const p=skirt.attributes.position;
  for(let i=0;i<p.count;i++) {
    const x=p.getX(i), z=p.getZ(i), y=p.getY(i), r=.5-y;
    const a=Math.atan2(x,z);
    const span=1-.18*Math.sin(Math.PI*r)+.09*Math.sin(5*a);
    p.setXYZ(i,x*span,y+r*r*(.07*Math.cos(4*a)+.04*Math.sin(3*a)),z*span);
  }
  const bough = batch(skirt,{shadow:true});
  const forest = batch(new THREE.ConeGeometry(1,1,6));
  const drift = batch(new THREE.DodecahedronGeometry(),{shadow:true});
  const glacier = batch(new THREE.CylinderGeometry(.8,1,1,6));
  const shades=[0x133747,0x193d55,0x125059,0x1a3550];
  function fir(x,z,h) {
    const y = ground(x,z)-.32;
    const w = h*(.17+random()*.065), yaw=random()*TAU;
    const tint=shades[Math.floor(random()*shades.length)];
    trunk([x,y+h*.24,z],[.046*h,h*.56,.046*h],0x382534);
    // Stagger the skirts and their overhanging snow caps, leaving dark eaves.
    for (let i=0;i<4;i++) {
      const size=w*(1-i*.196), base=y+h*(.14+.19*i);
      const turn=yaw+i*.63, height=h*(.46-.05*i);
      bough([x,base+height*.5,z],[size,height,size],tint,turn);
      bough([x,base+height*.61,z],[size*.95,height*.95,size*.95],
        i<2?0x8ab2d3:0xb4d7ec,turn+.04);
    }
  }
  // Group trees on headlands, leaving clear views through to the peaks.
  for(const [cx,cz,h] of [
    [-14,-12,8],[-10,-16,5.8],[-6.6,-20,4.4],[15.5,-18,6.2],[20,-8,9],
    [-20,1,7],[-20,15,8],[-6,19,6],[15,12,6],[16,3,4.5]
  ]) {
    fir(cx,cz,h);
    for(let i=0;i<7;i++) {
      const a=random()*TAU,r=1.4+random()*3.3;
      const x=cx+r*Math.cos(a), z=cz+r*Math.sin(a);
      if(Math.hypot(x,z)>14) fir(x,z,h*(.29+random()*.54));
    }
  }
  for(let i=0;i<126;i++) {
    const a=i/126*TAU, r=14.9+random()*9, x=Math.sin(a)*r, z=-Math.cos(a)*r;
    const size=.26+random()*1.35;
    drift([x,ground(x,z)-size*.16,z],[size*1.52,size*.52,size],
      i%3 ? 0xd3edff : 0x7298b8, a, random()*.26);
  }
  // A narrow strip of distant forest gives the ice cliffs a sense of scale.
  for(let i=0;i<430;i++){
    const a=TAU*(i+random())/430,r=27+random()*6;
    const x=Math.sin(a)*r,z=-Math.cos(a)*r;
    const h=2.8+random()*2.6+1.1*Math.sin(8*a);
    forest([x,ground(x,z)+h*.5-.7,z],[h*.19,h,h*.19],0x1e3450,a);
  }
  // Broken blue ice shelves run below the distant tree line.
  for(let i=0;i<108;i++){
    const a=i/108*TAU,r=34+random()*6,x=Math.sin(a)*r,z=-Math.cos(a)*r;
    const h=2.7+random()*2.7-1.37*Math.cos(a*6);
    const w=1.1+random()*2.5, lean=(random()-.5)*.65;
    glacier([x,h/2-2.8,z],[w,h,3],i%2?0x409bbb:0x60c9de,a,lean);
    glacier([x-Math.cos(a)*h*.5*Math.sin(lean),h-2.8,z+Math.sin(a)*h*.5*Math.sin(lean)],
      [w*.84,.29,2.52],0xc0edff,a,lean);
  }
  lodges(ctx);
  snowfall(ctx);
  // All Arctic animation uses the shared time uniform.
  return {update() {}};
}
