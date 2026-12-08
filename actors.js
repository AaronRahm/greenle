import * as THREE from './vendor/three.module.js';
import { TUNING as T } from './tuning.js';
import { H, height, gradient, grainDirection } from './physics.js';
const up=new THREE.Vector3(0,1,0);
export function placeOnTurf(mesh,x,z,offset=.008){
  const slope=gradient(x,z);mesh.position.set(x,height(x,z)+offset,z);
  mesh.quaternion.setFromUnitVectors(up,new THREE.Vector3(-slope.x,1,-slope.z).normalize());
}
export function createActors(scene){
const cupAssembly=new THREE.Group();
placeOnTurf(cupAssembly,H.cup.x,H.cup.z,0.007);
scene.add(cupAssembly);
const cup = new THREE.Mesh(new THREE.CircleGeometry(T.cupRadius,48),new THREE.MeshBasicMaterial({color:0x0b1915}));
cup.geometry.rotateX(-Math.PI/2);cup.position.y=-T.cupDepth;cupAssembly.add(cup);
const cupWall=new THREE.Mesh(new THREE.CylinderGeometry(T.cupRadius,T.cupRadius,T.cupDepth,48,1,true),new THREE.MeshStandardMaterial({color:0x42574a,side:THREE.BackSide,roughness:.9}));
cupWall.position.y=-T.cupDepth/2;cupAssembly.add(cupWall);
const liner=new THREE.Mesh(new THREE.CylinderGeometry(T.cupRadius-.001,T.cupRadius-.001,.027,48,1,true),new THREE.MeshStandardMaterial({color:0xb5bba5,side:THREE.BackSide,roughness:.85}));
liner.position.y=-.014;cupAssembly.add(liner);
const rim = new THREE.Mesh(new THREE.TorusGeometry(T.cupRadius,0.006,8,64),new THREE.MeshStandardMaterial({color:0xc8b998,roughness:.85}));
rim.geometry.rotateX(-Math.PI/2);rim.position.y=.003;cupAssembly.add(rim);
const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.011, T.flagHeight, 10), new THREE.MeshStandardMaterial({ color: 0xe9dfc9, roughness: 0.4 }));
pole.position.set(H.cup.x, height(H.cup.x, H.cup.z) + T.flagHeight/2 + .01, H.cup.z);
pole.castShadow = true;
scene.add(pole);
const flagGeometry = new THREE.PlaneGeometry(0.40, T.flagClothHeight, 12, 5);
flagGeometry.translate(0.20, 0, 0);
const flag = new THREE.Mesh(flagGeometry, new THREE.MeshStandardMaterial({ color: 0xd97643, side: THREE.DoubleSide, roughness: 1 }));
flag.position.set(H.cup.x, T.flagClothCentre + height(H.cup.x, H.cup.z), H.cup.z);
flag.castShadow = true;
scene.add(flag);

const ballTextureCanvas = document.createElement('canvas');
ballTextureCanvas.width = 256; ballTextureCanvas.height = 128;
const ballInk = ballTextureCanvas.getContext('2d');
ballInk.fillStyle = '#ffffff'; ballInk.fillRect(0,0,256,128);
for (let row=0;row<13;row++) for(let col=0;col<26;col++) {
  ballInk.fillStyle = '#e6e8e2'; ballInk.beginPath();
  ballInk.ellipse(col*10+(row%2)*5,row*10+4,1.5,1.2,0,0,Math.PI*2); ballInk.fill();
}
ballInk.fillStyle = '#46665e'; ballInk.fillRect(60,61,13,3);
const ballTexture = new THREE.CanvasTexture(ballTextureCanvas);
ballTexture.colorSpace = THREE.SRGBColorSpace;
const ballMesh = new THREE.Mesh(new THREE.SphereGeometry(T.ballRadius, 32, 24), new THREE.MeshStandardMaterial({ color: 0xffffff, map: ballTexture, roughness: 0.45 }));
ballMesh.castShadow = true;
scene.add(ballMesh);
const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.065, 32), new THREE.MeshBasicMaterial({ color: 0x152c27, transparent: true, opacity: 0.30, depthWrite: false }));
shadow.geometry.rotateX(-Math.PI / 2);
scene.add(shadow);
const aimGeometry = new THREE.BufferGeometry();
aimGeometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(31 * 3), 3));
const aim = new THREE.Line(aimGeometry, new THREE.LineDashedMaterial({ color: 0xfff1cc, dashSize: 0.12, gapSize: 0.08, transparent: true, opacity: 0.90 }));
aim.frustumCulled = false;
scene.add(aim);
const putter = new THREE.Group();
const putterHead = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.035, 0.055), new THREE.MeshStandardMaterial({ color: 0xc8cbcc, metalness: 0.8, roughness: 0.24 }));
putterHead.castShadow = true;
putter.add(putterHead);
const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.005, 0.65, 8), new THREE.MeshStandardMaterial({ color: 0xa8afb0, metalness: 0.85, roughness: 0.2 }));
shaft.position.set(-0.08, 0.31, 0.06); shaft.rotation.z = 0.15;
putter.add(shaft);
scene.add(putter);
const strikeArea = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.145, 48), new THREE.MeshBasicMaterial({ color: 0xffecc8, side: THREE.DoubleSide, transparent: true, opacity: 0.65 }));
strikeArea.geometry.rotateX(-Math.PI / 2);
scene.add(strikeArea);
const contact = new THREE.Mesh(new THREE.RingGeometry(0.075, 0.085, 40), new THREE.MeshBasicMaterial({ color: 0xffe8ad, transparent: true, opacity: 0, depthWrite: false }));
contact.geometry.rotateX(-Math.PI / 2);
scene.add(contact);

const contours = new THREE.Group();
const contourPoints=[], grid=[], nx=48,nz=64,spacing=.08;
let lowest=Infinity,highest=-Infinity;
for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){
  const x=-6+i*12/nx,z=-8+j*16/nz,y=height(x,z);grid.push({x,y,z});lowest=Math.min(lowest,y);highest=Math.max(highest,y);
}
// Marching squares follows equal-height lines through every authored landform.
for(let level=Math.ceil(lowest/spacing)*spacing;level<=highest;level+=spacing){
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const corners=[grid[j*(nx+1)+i],grid[j*(nx+1)+i+1],grid[(j+1)*(nx+1)+i+1],grid[(j+1)*(nx+1)+i]],crossings=[];
    for(let k=0;k<4;k++){const a=corners[k],b=corners[(k+1)%4];if((a.y<level)===(b.y<level))continue;const t=(level-a.y)/(b.y-a.y);crossings.push(new THREE.Vector3(a.x+(b.x-a.x)*t,level+.014,a.z+(b.z-a.z)*t));}
    for(let k=0;k+1<crossings.length;k+=2)contourPoints.push(crossings[k],crossings[k+1]);
  }
}
contours.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(contourPoints),new THREE.LineBasicMaterial({color:0xffedbb,transparent:true,opacity:.36})));
contours.visible=false;scene.add(contours);

const grain = grainDirection(), grainPoints = [];
for(let x=-5;x<=5;x+=1.4) for(let z=-7;z<=7;z+=1.4) {
  const tipX=x+grain.x*.18, tipZ=z+grain.z*.18;
  const point=(px,pz)=>new THREE.Vector3(px,height(px,pz)+.016,pz);
  grainPoints.push(point(x-grain.x*.18,z-grain.z*.18),point(tipX,tipZ));
  for(const side of [-1,1]) grainPoints.push(point(tipX,tipZ),point(tipX-grain.x*.09-grain.z*.06*side,tipZ-grain.z*.09+grain.x*.06*side));
}
const grainArrows = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(grainPoints),new THREE.LineBasicMaterial({color:0xf4d9a0,transparent:true,opacity:.36}));
grainArrows.visible=false;scene.add(grainArrows);

return {ballMesh,shadow,aim,putter,strikeArea,contact,contours,grain,grainArrows,flag};
}
