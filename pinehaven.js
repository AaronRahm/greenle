import * as THREE from './vendor/three.module.js';
import { TUNING as T } from './tuning.js';

const TAU = Math.PI * 2;
const {sin, cos} = Math;

// Warm bands in display space, with long, broken cloud edges passing the sun.
const sunset = `
  float cloud(float a, float h, float level, float speed) {
    float x = a - time*speed;
    float bank = .58*sin(x*9.) + .27*sin(x*21.) + .16*cos(x*39.) + .09*sin(x*93.);
    float y = h - level - .009*sin(6.*x) - .003*cos(x*13.);
    return smoothstep(0.,.002,.011*(bank+.26) - abs(y));
  }
  void main() {
    vec3 d=normalize(ray);
    float a=atan(d.x,-d.z), h=d.y;
    vec3 light=normalize(vec3(-.173,.117,-1.));
    float r=distance(d,light);
    vec3 sky=mix(vec3(1.,.69,.36),vec3(.94,.29,.23),smoothstep(.04,.235,h));
    sky=mix(sky,vec3(.32,.15,.35),smoothstep(.21,.43,h));
    sky += vec3(.24,.28,.06)*exp(-r*3.8);
    sky += vec3(.35,.23,.18)*exp(-r*12.);
    sky=mix(sky,vec3(1.,.99,.78),1.-smoothstep(.039,.0405,r));
    float high=cloud(a+.3,h,.203,.0028)+cloud(a+1.9,h,.173,.0033);
    float low=cloud(a+1.,h,.113,.002)+cloud(a+1.05,h,.106,.002);
    sky=mix(sky,vec3(1.,.79,.51),min(1.,high)*.54);
    sky=mix(sky,vec3(1.,.74,.32),min(1.,low)*.64);
    gl_FragColor=vec4(sky,1.);
  }`;

// The ridges have real depth so the nearer tree lines move against the
// distant cliffs when the camera orbits. The hot western valley stays open.
function valley({world, random}) {
  const positions=[], colours=[];
  const point=(a,r,y)=>[r*sin(a),y,-r*cos(a)];
  function triangle(a,b,c,top,bottom=top) {
    positions.push(...a,...b,...c);
    colours.push(top.r,top.g,top.b,top.r,top.g,top.b,bottom.r,bottom.g,bottom.b);
  }
  const layers=[
    // Radius, elevation, shadow, sunlit face, haze, tree height
    [151,.122,0xd35c45,0xf18047,0xffb953,0],
    [111,.097,0xa44249,0xc6533c,0xf88141,0],
    [81,.064,0x71324b,0x813747,0xec6640,1.75],
    [57,.046,0x40263e,0x482943,0xad4940,2.45]
  ];
  layers.forEach(([radius,base,dark,lit,haze,trees],layer)=>{
    const n=trees ? 174 : 226;
    const step=TAU/n, phase=layer*2.83;
    const heights=Array.from({length:n},(_,i)=>{
      const a=i*step;
      const valley=1-.49*Math.pow(Math.max(0,cos(a+.16)),32);
      const ridge=.96+.24*sin(6*a+phase)+.19*cos(11*a+phase)+.12*sin(17*a-phase)
        +.083*sin(33*a+phase)+.042*cos(61*a-phase);
      const cliff=Math.pow(.5+.5*cos(7*a+phase+.44*sin(9*a)),7);
      return radius*base*valley*(ridge+.46*cliff+random()*.095);
    });
    const fog=new THREE.Color(haze);
    for(let i=0;i<n;i++) {
      const a=i*step, h=heights[i], next=heights[(i+1)%n];
      const left=point(a,radius,h), right=point(a+step,radius,next);
      const toe=point(a-.036,radius*.94,-6), end=point(a+step-.036,radius*.94,-6);
      const shade=new THREE.Color(next>h ? lit : dark);
      const colour=shade.clone().lerp(fog,trees ? .04 : .09);
      triangle(left,right,toe,colour,fog);
      triangle(toe,end,right,fog,colour);
      if(!trees) continue;
      // Serrated silhouettes on the crest, kept in the same draw as the rocks.
      for(let j=0;j<10;j++) {
        const t=(j+random())*.1, u=a+t*step;
        const y=h+(next-h)*t, size=trees*(.1+random()**2*.95);
        const w=size*.2/radius;
        triangle(point(u-w,radius-.04,y-.12),point(u+w,radius-.04,y-.12),
          point(u,radius-.04,y+size*.78),colour,shade);
        triangle(point(u-w*.71,radius-.04,y+size*.36),point(u+w*.71,radius-.04,y+size*.36),
          point(u,radius-.04,y+size),colour,shade);
      }
    }
  });
  const mesh=new THREE.BufferGeometry();
  mesh.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  mesh.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  world.add(new THREE.Mesh(mesh,new THREE.MeshBasicMaterial({
    vertexColors:true,side:THREE.DoubleSide,fog:false,toneMapped:false
  })));
}

// Reuse a rectangular timber for everything from railings to stair stringers.
function timbers(batch) {
  const block=batch(new THREE.BoxGeometry(),{shadow:true});
  const up=new THREE.Vector3(0,1,0);
  return (a,b,w,colour,depth=w)=>{
    const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
    const direction=end.clone().sub(start), h=direction.length();
    const q=new THREE.Quaternion().setFromUnitVectors(up,direction.normalize());
    block(start.lerp(end,.5).toArray(),[w,h,depth],colour,q);
  };
}

// An open timber lookout on a rocky spur. All dimensions here are local to
// the deck, with four splayed legs anchored into the bluff.
function lookout({batch,ground},beam) {
  const bluff=batch(new THREE.DodecahedronGeometry());
  const box=batch(new THREE.BoxGeometry());
  const glass=batch(new THREE.BoxGeometry(),{material:new THREE.MeshBasicMaterial({toneMapped:false})});
  const cx=9.9, cz=-39, turn=-.56, deck=6.3;
  const oak=0x592d25, shade=0x371d24, paint=0xa43520, edge=0xeb9250;
  const at=(x,y,z)=>[cx+x*cos(turn)+z*sin(turn),deck+y,cz+z*cos(turn)-x*sin(turn)];
  function board(x,y,z,w,h,d,tint,roll=0) {
    box(at(x,y,z),[w,h,d],tint,turn,roll);
  }
  for (const [x,z,size,top] of [[0,0,5,2.8],[-3,1,3.3,2.29],[2,2,4.4,2.73],[7,-1,5.2,3.15],[-5,0,2.9,1.55]]) {
    const y=ground(cx+x,cz+z)-1;
    bluff([cx+x,y,cz+z],[size,(top-y)*1.14,size*.93],0x86482e,x*.29,.05);
  }
  const foot=(x,z)=>at(x*1.86,-4.8,z*1.86);
  const joint=(x,z)=>at(x*1.33,0,z*1.33);
  for(const side of [-1,1]) {
    for(const end of [-1,1]) {
      beam(foot(side,end),joint(side,end),.19,oak);
      beam(foot(side,end),joint(-side,end),.106,shade);
      beam(foot(side,end),joint(side,-end),.106,shade);
    }
    board(0,-.22,side*1.36,4.42,.24,.2,shade);
    board(side*1.33,-.26,0,.2,.21,4.33,shade);
  }
  board(0,-.04,0,4.55,.18,4.55,oak);
  board(0,.47,0,3.04,.94,2.84,paint);
  board(0,.93,0,3.22,.1,3,edge);
  for(const side of [-1,1]) {
    // Warm panes with narrow mullions on all four faces.
    glass(at(0,1.4,side*1.4),[3,.93,.04],0xffce74,turn);
    glass(at(side*1.5,1.4,0),[.04,.93,2.8],0xff8142,turn);
    for(let i=-2;i<=2;i++){
      board(i*.75,1.42,side*1.44,.086,1.03,.11,oak);
      board(side*1.53,1.42,i*.71,.1,1.03,.086,oak);
    }
    for(let i=-3;i<=3;i++) {
      board(i*.73,.47,side*2.19,.072,.84,.072,shade);
      board(side*2.19,.47,i*.73,.072,.84,.072,shade);
    }
    for(const h of [.42,.86]){
      board(0,h,side*2.19,4.54,.066,.074,oak);
      board(side*2.19,h,0,.074,.066,4.54,oak);
    }
    board(side*.95,2.15,0,2.04,.15,3.81,shade,-side*.275);
    board(side*.95,2.24,0,2.1,.08,3.87,paint,-side*.275);
  }
  board(0,1.91,0,3.82,.15,3.71,oak);
  board(-1.26,2.48,-.9,.053,1.9,.053,shade);
  board(-1.26,3.16,-.9,.54,.042,.052,shade);
  board(.98,2.37,.76,.24,.82,.23,shade);
  board(.98,2.8,.76,.32,.09,.3,oak);
  // Steps up the side and a slanting handrail.
  for(let i=0;i<16;i++) board(2.62,-3.94+i*.25,1.96-i*.251,.93,.11,.28,oak);
  for(const x of [2.21,3.03]) {
    beam(at(x,-4,2.03),at(x,-.02,-1.98),.12,shade);
    beam(at(x,-3.24,2.03),at(x,.74,-1.98),.061,oak);
    for(let i=0;i<=4;i++) board(x,-3.62+i,2.03-i,.059,.79,.059,oak);
  }
}

// Bend from the base in both the colour and depth passes. Nearby trees
// share a gust so the moving shadows follow the crowns.
function wind(material,time,grass=false) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.windTime=time;
    shader.uniforms.strength={value:T.windStrength};
    shader.vertexShader='uniform float windTime, strength;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 root=instanceMatrix[3].xyz;
      float gust=sin(windTime*.8+root.x*.21+root.z*.13)+.35*sin(windTime*1.7+root.z*.3);
      float flex=${grass ? 'pow(max(position.y,0.),1.5)' : 'pow(max(position.y,0.)/10.,1.8)'};
      transformed.x+=gust*strength*flex;
      transformed.z+=cos(windTime*.7+root.x*.17)*strength*flex*.38;
    `);
  };
  material.customProgramCacheKey=()=>grass ? 'pinehaven-grass' : 'pinehaven-tree';
  return material;
}

// A few genuinely different tree profiles. Each bough is folded along its
// spine and divides into three drooping tips instead of a solid cone.
function evergreen(random,variant) {
  const positions=[], colours=[];
  function face(a,b,c,tint) {
    positions.push(...a,...b,...c);
    for(let i=0;i<3;i++) colours.push(tint.r,tint.g,tint.b);
  }
  const base=[1.9,3.35,1.19][variant];
  const tiers=[8,7,9][variant];
  const width=[1.98,1.53,2.21][variant];
  for(let layer=0;layer<tiers;layer++) {
    const t=layer/tiers, y=base+t*(9.6-base);
    const n=layer<tiers-2 ? 7 : 6;
    for(let i=0;i<n;i++) {
      const a=i*TAU/n+layer*1.85+random()*.23;
      const radius=width*(1.02-t*.81)*(.77+random()*.39);
      const rise=(1.46+random()*.37)*(1-.45*t);
      const dy=random()*.38-.15;
      const point=(out,side,up)=>[
        radius*(cos(a)*out-sin(a)*side)+.13*sin(y*.6),
        y+rise*up+dy*out,
        radius*(sin(a)*out+cos(a)*side)
      ];
      const crest=point(0,0,1), spine=point(.57,0,.31);
      const tip=point(1,0,-.08-random()*.19);
      const tint=new THREE.Color(0x1e4140).lerp(new THREE.Color(0x709052),t*t);
      tint.multiplyScalar(.83+.38*random());
      for(const side of [-1,1]) {
        const shoulder=point(.46,side*.39,.08);
        const finger=point(.82,side*.26,-.21-random()*.15);
        const fork=point(.69,side*.14,-.025);
        face(crest,shoulder,spine,tint);
        face(spine,shoulder,finger,tint);
        face(spine,finger,fork,tint);
        face(spine,fork,tip,tint);
      }
    }
  }
  const crown=new THREE.BufferGeometry();
  crown.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  crown.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  crown.computeVertexNormals();
  return crown;
}

function woodland({batch,time,random,ground}) {
  const depth=wind(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking}),time);
  const treeOptions={shadow:true,depth};
  const trees=[0,1,2].map(i=>batch(evergreen(random,i),{
    ...treeOptions,
    material:wind(new THREE.MeshStandardMaterial({
      vertexColors:true,flatShading:true,roughness:1,side:THREE.DoubleSide
    }),time)
  }));
  const stem=new THREE.CylinderGeometry(.043,.208,9.4,7).translate(0,4.7,0);
  const trunk=batch(stem,{...treeOptions,material:wind(new THREE.MeshStandardMaterial({flatShading:true}),time)});
  const limb=batch(new THREE.CylinderGeometry(.43,1,1,5),{shadow:true});
  const up=new THREE.Vector3(0,1,0);
  function branch(a,b,width,colour) {
    const v=new THREE.Vector3(...a), w=new THREE.Vector3(...b);
    const delta=w.clone().sub(v),length=delta.length();
    limb(v.lerp(w,.5).toArray(),[width,length,width],colour,
      new THREE.Quaternion().setFromUnitVectors(up,delta.normalize()));
  }
  function pine(x,z,h,style) {
    const y=ground(x,z)-.18, turn=TAU*random(), w=h*(.087+random()*.027);
    const foot=[x,y,z], size=[w,h*.1,w];
    trunk(foot,size,0x53332e,turn);
    trees[style](foot,size,style===1 ? 0xbbdded : 0xffefd0,turn);
    if(style===1) for(let j=0;j<4;j++){
      const a=j*2.4+turn,base=y+h*(.16+j*.046);
      branch([x,base,z],[x+h*.088*cos(a),base+h*.04,z+h*.088*sin(a)],h*.005,0x593c2e);
    }
  }
  // A pair of asymmetric stands frames the first putt. Shorter saplings
  // lead down to the valley between the sun and the lookout.
  for(const [x,z,h,style] of [
    [-11,-5,11,1],[-10.7,-10.2,9.6,0],[-8.6,-14,6.3,2],[-12.2,-20,7.8,1],
    [-6.6,-19.4,3.5,0],[-4,-24.1,3.7,1],[-2.1,-28,2.8,0],
    [3.2,-25.4,3.08,2],[5.2,-22,3.26,1],[10.4,-19.5,4.7,0],
    [11.3,-14.4,8.6,1],[12,-10,7.9,0],[9.9,-6.3,10.2,1]
  ]) pine(x,z,h,style);
  for(let i=0;i<119;i++) {
    const a=.63+random()*(TAU-1.26), r=14.6+random()*34;
    const height=3.3+random()*8.8;
    pine(sin(a)*r,-cos(a)*r,height,i%3);
  }
  for(const [x,z,h] of [[-7,-21,4.4],[-14,-32,6],[-2,-32,3.4],[4,-33,4.2],
    [9,-28,3.1],[14,-33,5.9],[17,-39,7.2]]) {
    for(let i=0;i<8;i++) pine(x+random()*5-2.5,z+random()*5-2.5,h*(.48+random()*.59),i%3);
  }
  // Sunlit aspens, with forked trunks visible between separate leaf masses.
  const crown=batch(new THREE.DodecahedronGeometry(),{shadow:true});
  const bark=batch(new THREE.CylinderGeometry(.95,1,8,7));
  for(const [x,z,h] of [[-11,-8.7,5.7],[-8.1,-11.5,4.6],[-14,-18,6.3],
    [9.9,-10.7,5.9],[14.5,-18,6.6],[16,-5,7.8],[14,9,5.8],
    [-11,11,6.3],[-13,6,8.2],[-5,19,6.2],[6,17,5.9],[-16,-1,5.4]]) {
    const y=ground(x,z)-.1;
    branch([x,y,z],[x,y+h*.86,z],h*.024,0xe8c598);
    for(let j=0;j<6;j++){
      const r=h*(.025-j*.001);
      bark([x,y+h*(.08+j*.071),z],[r,.006,r],0x694536,j,.14*sin(j));
    }
    for(let i=0;i<8;i++){
      const a=i*2.4, dx=h*.15*cos(a), dz=h*.15*sin(a), cy=y+h*(.58+.055*i);
      branch([x,cy-h*.33,z],[x+dx,cy,z+dz],h*.011,0xb28155);
      const w=h*(.131+random()*.09);
      crown([x+dx,cy,z+dz],[w,w*1.21,w*.91],[0xe66514,0xffad19,0xf98419][i%3],a);
      for(let j=0;j<5;j++){
        const b=a+2.4*j;
        const tuft=[x+dx+cos(b)*w*.81,cy+w*(j*.38-.66),z+dz+sin(b)*w*.79];
        crown(tuft,[w*.56,w*.54,w*.57],[0xda5018,0xfa8a1e,0xffb426,0xff9d1d,0xffcb3e][j],b);
      }
    }
  }
}

export function createPinehaven(ctx) {
  ctx.sky(sunset);
  valley(ctx);
  const beam=timbers(ctx.batch);
  lookout(ctx,beam);
  woodland(ctx);
  trail(ctx,beam);
  meadow(ctx);
  return breeze(ctx);
}

// Broken runs of fence follow the slope instead of fencing in the green.
function trail({batch,ground,random},beam) {
  const post=batch(new THREE.BoxGeometry(),{shadow:true});
  const wood=0x905633;
  for(const path of [
    [[5.1,-15.6],[7.65,-14.4],[10.05,-12.97],[12.4,-11.05],[14.05,-8.62]],
    [[-16.3,-6.4],[-15.25,-3.4],[-14.85,-.4],[-14.75,2.4],[-15.38,5.4]],
    [[12.3,9.3],[10.3,11.75],[8.1,13.9],[5.36,15.6],[2.46,16.25],[-.4,16.3]]
  ]) {
    let last;
    for(const [x,z] of path) {
      const y=ground(x,z);
      post([x,y+.47,z],[.19,1.32,.195],wood,.31,random()*.14-.07);
      if(last) for(const h of [.42,.89]) beam([last.x,last.y+h,last.z],[x,y+h,z],.134,0xac7141);
      last={x,y,z};
    }
  }

  const log=batch(new THREE.CylinderGeometry(.94,1,1,9),{shadow:true});
  const up=new THREE.Vector3(0,1,0);
  for(const [x,z,dx,dz,r] of [[-8.9,-11.8,3.25,-2.41,.39],[-13,13,3.41,-1.7,.47],
    [11.7,4.3,-.94,3.41,.4],[.6,13.85,-2.26,-1.31,.32]]) {
    const start=new THREE.Vector3(x,ground(x,z)+r*.62,z);
    const end=new THREE.Vector3(x+dx,ground(x+dx,z+dz)+r*.62,z+dz);
    const axis=end.clone().sub(start),length=axis.length();
    const q=new THREE.Quaternion().setFromUnitVectors(up,axis.normalize());
    log(start.clone().lerp(end,.5).toArray(),[r,length,r],0x643728,q);
    for(const p of [start,end]) {
      log(p.toArray(),[r*.83,.041,r*.83],0xf2b771,q);
      log(p.toArray(),[r*.48,.052,r*.48],0xc87c40,q);
    }
    const stump=[x-1.12,ground(x-1.12,z)+.25,z];
    log(stump,[r,.71,r],0x6a422b);
    log([stump[0],stump[1]+.36,z],[r*.81,.014,r*.81],0xe9b36f);
  }
}

function meadow({batch,time,ground,random}) {
  const stone=batch(new THREE.DodecahedronGeometry(),{shadow:true});
  const brush=batch(new THREE.IcosahedronGeometry(),{shadow:true});
  const groundCover={receive:true,fade:false};
  const flower=batch(new THREE.IcosahedronGeometry(),groundCover);
  const stalk=batch(new THREE.CylinderGeometry(.006,.015,1,4),groundCover);
  const tuft=new THREE.BufferGeometry();
  const blades=[];
  for(let i=0;i<7;i++) {
    const x=(random()-.5)*.28, z=(random()-.5)*.27;
    blades.push(x-.026,0,z, x+.026,0,z, x*2.2,.2+random()*.32,z*1.86);
  }
  tuft.setAttribute('position',new THREE.Float32BufferAttribute(blades,3));
  tuft.computeVertexNormals();
  const grass=batch(tuft,{...groundCover,material:wind(new THREE.MeshStandardMaterial({
    side:THREE.DoubleSide,roughness:1,flatShading:true
  }),time,true)});
  const greens=[0x7a842d,0x88903b,0xa9a739,0xe2b347,0x8f7029];
  for(let j=0;j<2700;j++){
    const a=TAU*random(),r=1.036+random()**1.5*.88;
    const x=8.3*r*sin(a),z=11.15*r*cos(a),s=.42+random()*.94;
    grass([x,ground(x,z)-.035,z],[s,s,s],greens[j%5],a+j);
  }
  // Keep sizeable rocks, shrubs and flowers beyond the playable rectangle.
  for(let i=0;i<53;i++) {
    const a=TAU*(i+random()*.64)/53;
    const r=Math.min(8/Math.abs(sin(a)),11/Math.abs(cos(a)))+2+random()*4;
    const x=r*sin(a),z=-r*cos(a),size=.35+random()*.76;
    if(i%3===0) {
      for(let j=0;j<4;j++){
        const u=x+cos(j*2.4),v=z+sin(j*2.4),s=size*(.41+random());
        stone([u,ground(u,v),v],[s*1.3,s*.68,s],j%2 ? 0x887365 : 0x605450,j,.16);
      }
    }
    const foliage=[0x777828,0xbe5222,0xdd7629,0x566734][i%4];
    for(let j=0;j<8;j++){
      const u=x+cos(j*2.4)*.83,v=z+sin(j*2.4)*.83,s=size*(.25+.55*random());
      brush([u,ground(u,v)+s*.25,v],[s,s*.88,s*.86],foliage,j,.32);
    }
  }
  // Mixed drifts of fireweed, golden blooms and little cream wildflowers.
  for(let i=0;i<36;i++) {
    const a=TAU*i/36, dx=sin(a),dz=-cos(a);
    const r=Math.min(8/Math.abs(dx),11/Math.abs(dz))+.53+random()*1.32;
    const tint=[0xffbb18,0xff6632,0xffebaa,0xffac1a][i%4];
    for(let j=0;j<13;j++){
      const u=r*dx+random()*1.7-.85, v=r*dz+random()*1.7-.85;
      const y=ground(u,v), h=.25+random()*.41;
      stalk([u,y+h*.5,v],[1,h,1],0x67762c);
      if(i%4===1) {
        for(let k=0;k<4;k++) {
          const w=.084-k*.011;
          flower([u,y+h+k*.075,v],[w,.072,w],tint,j+k);
        }
      } else {
        flower([u,y+h,v],[.095,.062,.087],tint,j,.39);
      }
    }
  }
}

// Leaves catch the sun briefly as they turn. A small flock crosses the
// valley much more slowly, with a glide between groups of wingbeats.
function breeze({world,random,ground,time}) {
  const shape = new THREE.BufferGeometry();
  shape.setAttribute('position',new THREE.Float32BufferAttribute([
    0,.11,0, -.055,0,0, 0,-.10,.025, 0,.11,0, 0,-.10,.025, .055,0,0
  ],3));
  shape.computeVertexNormals();
  const leaves=new THREE.InstancedMesh(shape,new THREE.MeshStandardMaterial({
    side:THREE.DoubleSide,roughness:1,emissive:0x5d2f04
  }),T.leafCount);
  const seeds=Array.from({length:T.leafCount},(_,i)=>{
    leaves.setColorAt(i,new THREE.Color([0xff8225,0xe8bd44,0xffc767][i%3]));
    return {x:random()*30-15,z:random()*25-13,y:1+random()*5,
      speed:.45+random()*.55,phase:random()*TAU,scale:.46+random()*.57};
  });

  const wings=new THREE.BufferGeometry();
  const outline=[];
  for(const s of [-1,1]) {
    outline.push(-.21,0,0, .1,.21,s*.41, .32,0,0,
      -.21,0,0, -.14,.14,s*.38, .1,.21,s*.41,
      -.14,.14,s*.38, -.17,.04,s*.87, .1,.21,s*.41,
      -.36,.03,s*.14, -.36,.03,0, .18,0,0);
  }
  wings.setAttribute('position',new THREE.Float32BufferAttribute(outline,3));
  const feathers=new THREE.MeshBasicMaterial({
    color:0x5a2830,side:THREE.DoubleSide,fog:false,toneMapped:false
  });
  feathers.onBeforeCompile=shader=>{
    shader.uniforms.windTime=time;
    shader.vertexShader='uniform float windTime;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      float t=windTime+float(gl_InstanceID)*1.21;
      float beat=sin(t*6.3)*smoothstep(-.4,.7,sin(t*.94));
      transformed.y+=abs(position.z)*.47*beat;
      transformed.z*=1.-beat*beat*.16;
    `);
  };
  const flock=new THREE.InstancedMesh(wings,feathers,6);
  for(const group of [leaves,flock]){
    group.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    group.frustumCulled=false;
    world.add(group);
  }
  const dummy=new THREE.Object3D();
  return {update(elapsed){
    seeds.forEach((leaf,i)=>{
      const x=((leaf.x+elapsed*leaf.speed+15)%30)-15;
      const z=leaf.z+sin(elapsed*.23+leaf.phase)*1.2;
      dummy.position.set(x,ground(x,z)+leaf.y+sin(elapsed*.8+leaf.phase)*.35,z);
      dummy.rotation.set(elapsed*.9+leaf.phase,elapsed*.6+leaf.phase,sin(elapsed*1.6+leaf.phase));
      dummy.scale.setScalar(leaf.scale);
      dummy.updateMatrix();
      leaves.setMatrixAt(i,dummy.matrix);
    });
    for(let i=0;i<flock.count;i++) {
      // Following a curving path exposes the whole wingspan as they bank.
      const a=elapsed*.033-.085-i*.044, r=38-10*sin(4*a)+i%3*2;
      const heading=Math.atan2(-40*cos(4*a),r)-a;
      dummy.position.set(sin(a)*r,3.3+r*.15+.68*sin(elapsed*.5+i*4.3)-i*.25,-cos(a)*r);
      dummy.rotation.set(.32*sin(elapsed*.57+i),heading,.04,'YXZ');
      dummy.scale.setScalar(.87+cos(i)*.15);
      dummy.updateMatrix();
      flock.setMatrixAt(i,dummy.matrix);
    }
    leaves.instanceMatrix.needsUpdate=flock.instanceMatrix.needsUpdate=true;
  }};
}
