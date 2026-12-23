import * as T from './three.module.js';
const $=id=>document.getElementById(id);
const compatibilityMode=new URLSearchParams(location.search).get("compat")==="1";
let renderer;
try{renderer=new T.WebGLRenderer({antialias:!compatibilityMode,powerPreference:compatibilityMode?'low-power':'default'});}catch(e){$('error').textContent='This game needs WebGL. Enable hardware acceleration or try another browser.';window.ClayStore?.graphicsFailed();throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,compatibilityMode?1:1.5));renderer.shadowMap.enabled=!compatibilityMode;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;$('world').appendChild(renderer.domElement);
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();$('error').textContent='Graphics connection lost. Restarting in compatibility mode.';window.ClayStore?.graphicsFailed();});
const scene=new T.Scene();scene.background=new T.Color(0xbce7ea);scene.fog=new T.FogExp2(0xbce7ea,.013);
const camera=new T.PerspectiveCamera(41,innerWidth/innerHeight,.1,180);camera.position.set(0,19,29);
const hemi=new T.HemisphereLight(0xfff3d4,0x65778c,1.55);scene.add(hemi);
const sun=new T.DirectionalLight(0xffe5bd,3.1);sun.position.set(-11,17,10);sun.castShadow=true;sun.shadow.mapSize.set(compatibilityMode?512:1024,compatibilityMode?512:1024);Object.assign(sun.shadow.camera,{left:-19,right:19,top:19,bottom:-19,near:1,far:65});sun.shadow.bias=-.0007;sun.shadow.normalBias=.025;sun.shadow.radius=4;scene.add(sun);
const fill=new T.DirectionalLight(0xbdefff,.9);fill.position.set(12,9,-15);scene.add(fill);
let seed=341;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const range=(a,b)=>a+(b-a)*rand();
// Handmade plasticine: subtle mottled pigment, tiny dents and overlapping fingerprint ridges.
const tex=document.createElement('canvas');tex.width=tex.height=512;const cx=tex.getContext('2d');
cx.fillStyle='#858585';cx.fillRect(0,0,512,512);
for(let i=0;i<25000;i++){let v=Math.floor(range(105,166));cx.fillStyle='rgb('+v+','+v+','+v+')';cx.fillRect(rand()*512,rand()*512,range(.6,2.8),range(.6,2.8))}
for(let i=0;i<38;i++){let x=range(0,512),y=range(0,512),ang=range(0,6.28);for(let j=1;j<13;j++){cx.strokeStyle=j%2?'rgba(51,51,51,.12)':'rgba(230,230,230,.09)';cx.lineWidth=range(.7,1.4);cx.beginPath();cx.ellipse(x,y,j*3.6,j*5.3,ang,.2,Math.PI*1.45);cx.stroke()}}
for(let i=0;i<180;i++){let x=range(0,512),y=range(0,512),r=range(.8,3.5);cx.strokeStyle='rgba(50,50,50,.10)';cx.lineWidth=.8;cx.beginPath();cx.ellipse(x,y,r,r*.66,range(0,6.28),0,Math.PI*1.65);cx.stroke()}
const bump=new T.CanvasTexture(tex);bump.wrapS=bump.wrapT=T.RepeatWrapping;bump.anisotropy=8;
const tintTex=document.createElement('canvas');tintTex.width=tintTex.height=256;const tx=tintTex.getContext('2d');tx.fillStyle='#f0f0f0';tx.fillRect(0,0,256,256);
for(let i=0;i<75;i++){let x=range(0,256),y=range(0,256),r=range(8,55);const grad=tx.createRadialGradient(x,y,0,x,y,r);grad.addColorStop(0,'rgba(115,115,115,.06)');grad.addColorStop(1,'rgba(115,115,115,0)');tx.fillStyle=grad;tx.fillRect(x-r,y-r,r*2,r*2)}
const pigment=new T.CanvasTexture(tintTex);pigment.colorSpace=T.SRGBColorSpace;
const mat=(color,b=.035)=>new T.MeshStandardMaterial({color,roughness:.72,metalness:0,map:pigment,bumpMap:bump,bumpScale:b*.88,envMapIntensity:.3});
const grass=mat(0x8acb64,.065),grass2=mat(0xb5d975),soil=mat(0xbf8260,.07),sand=mat(0xf1ce8a),leaf=mat(0x51a95e),leaf2=mat(0x79c471),bark=mat(0xa36c4e),red=mat(0xe87860),pink=mat(0xe990a5),cream=mat(0xffebbb),blue=mat(0x6daec8),white=mat(0xfff8df),dark=mat(0x3d3840,.005),yellow=mat(0xf7bd44),orange=mat(0xf29145),stone=mat(0x9e9ba3),violet=mat(0xa494cf);
const sphere=new T.SphereGeometry(1,36,24);let arr=sphere.attributes.position;for(let i=0;i<arr.count;i++){let x=arr.getX(i),y=arr.getY(i),z=arr.getZ(i);let n=1+.018*Math.sin(x*5+y*4)*Math.sin(z*6-y*5)+.008*Math.sin(x*15+z*11+y*13);arr.setXYZ(i,x*n,y*n,z*n);}sphere.computeVertexNormals();
const roundedRim=new T.LatheGeometry([new T.Vector2(0,-.24),new T.Vector2(.88,-.24),new T.Vector2(.97,-.18),new T.Vector2(1,-.08),new T.Vector2(1,.10),new T.Vector2(.98,.20),new T.Vector2(.94,.24),new T.Vector2(0,.24)],96);
const cyl=new T.CylinderGeometry(1,1,1,40),cone=new T.ConeGeometry(1,1,40),torus=new T.TorusGeometry(1,.13,12,40);
function mesh(g,m,x,y,z,sx=1,sy=1,sz=1,parent=scene){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o}
const blob=(m,x,y,z,sx,sy,sz,p=scene)=>mesh(sphere,m,x,y,z,sx,sy,sz,p);
const disk=(m,x,y,z,r,h,p=scene)=>mesh(cyl,m,x,y,z,r,h,r,p);
function group(x,y,z,parent=scene){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g}
const sea=new T.Mesh(new T.PlaneGeometry(500,500),new T.MeshStandardMaterial({color:0x68bec4,roughness:.58,bumpMap:bump,bumpScale:.025}));sea.rotation.x=-Math.PI/2;sea.position.y=-1.05;sea.receiveShadow=true;scene.add(sea);
function island(x,z,r,rz,h=0){let base=mesh(roundedRim,soil,x,-.62+h,z,r*.99,1.55,rz*.99);let g=mesh(roundedRim,grass,x,h-.24,z,r,1,rz);blob(sand,x,h-.49,z,r*1.015,.19,rz*1.012);return g}
island(0,0,12.4,12.1);
for(let i=0;i<14;i++){const a=i*2.4;const r=range(15,42);const x=Math.cos(a)*r,z=Math.sin(a)*r;const rad=range(1.4,3.5);blob(sand,x,-1,z,rad,.28,rad*.7);blob(grass2,x,-.84,z,rad*.93,.27,rad*.65);if(i%2===0){blob(leaf,x,.2,z,.85,1.4,.85);blob(leaf2,x+.5,.1,z,.8,1.05,.7);}}
for(let i=0;i<36;i++){const a=range(0,Math.PI*2),r=range(13.5,38);const wave=blob(new T.MeshStandardMaterial({color:0xc3e9df,roughness:.8}),Math.cos(a)*r,-1.025,Math.sin(a)*r,range(.4,1.5),.025,.045);wave.castShadow=false;wave.rotation.y=range(-.6,.6)}
// Rounded terrain platforms; top surfaces are used by physics.
const platforms=[];
function platform(x,z,r,h,m=grass2){mesh(roundedRim,soil,x,h*.4-.03,z,r*.98,(h+.2)/.48,r*.98);disk(m,x,h-.15,z,r,.3);blob(m,x,h-.2,z,r*1.025,.21,r*1.025);platforms.push({x,z,r,h});}
platform(4.7,2.5,1.65,.85);platform(6.8,-.35,1.45,1.65);platform(4.5,-3,1.55,2.45);platform(1.8,-4.8,1.4,1.65);platform(-5,-2.4,1.7,.8);platform(-6.8,-5.3,1.4,1.6);
const avoid=(x,z)=>platforms.some(p=>Math.hypot(x-p.x,z-p.z)<p.r+.7);
function tree(x,z,scale=1,tint=leaf){let g=group(x,0,z);g.scale.setScalar(scale);let trunk=blob(bark,0,.8,0,.32,1.04,.34,g);trunk.rotation.z=.1;blob(bark,.30,1.35,.05,.19,.65,.18,g).rotation.z=-.55;blob(tint,0,2.22,0,.98,.98,.9,g);blob(leaf2,-.62,1.97,.13,.66,.72,.63,g);blob(tint,.65,2.13,.07,.72,.73,.73,g);blob(leaf2,.14,2.81,-.1,.60,.52,.62,g);for(let i=0;i<4;i++){let x=range(-.65,.65),y=range(1.8,2.65),z=range(.64,.77);blob(red,x,y,z,.145,.16,.14,g);blob(leaf2,x+.05,y+.15,z,.10,.035,.065,g).rotation.z=.5;}for(let i=0;i<5;i++){let a=i*1.256;let ridge=blob(soil,Math.cos(a)*.27,.72,Math.sin(a)*.27,.045,.65,.045,g);ridge.rotation.z=.06}for(let i=0;i<5;i++){let a=i*1.5;blob(tint,Math.cos(a)*.72,2.14+Math.sin(a*2)*.25,Math.sin(a)*.67,.42,.38,.42,g)}return g;}
for(const [x,z,s] of [[-9,4,1.05],[-10.1,.1,.92],[-8.5,-4.1,.9],[-4.8,-8.7,1.08],[6.6,-8.3,1.18],[9.4,-4.7,.9],[10,2.5,.95],[8,7.4,1.0],[-5.9,8.1,.9],[1.2,-10.4,.7]])tree(x,z,s);
function mushroom(x,z,s,m){let g=group(x,0,z);g.scale.setScalar(s);blob(cream,0,.31,0,.19,.43,.19,g);blob(m,0,.68,0,.51,.25,.49,g);for(let i=0;i<5;i++){let a=i*1.25;blob(cream,Math.cos(a)*.29,.84,Math.sin(a)*.29,.095,.035,.085,g)}}
for(let i=0;i<25;i++){const a=range(0,6.28),r=range(8,11.2),x=Math.cos(a)*r,z=Math.sin(a)*r;if(!avoid(x,z))mushroom(x,z,range(.55,1.1),i%2?red:violet)}
function flower(x,z,m,s=1){const g=group(x,0,z);g.scale.setScalar(s);blob(leaf,0,.16,0,.045,.19,.045,g);blob(leaf,.09,.12,0,.13,.045,.08,g).rotation.z=.4;for(let i=0;i<5;i++){let a=i*6.28/5;blob(m,Math.cos(a)*.13,.37+Math.sin(a)*.13,0,.095,.095,.055,g)}blob(yellow,0,.37,.06,.085,.085,.065,g);g.rotation.y=range(-.8,.8)}
for(let i=0;i<91;i++){let x=range(-11,11),z=range(-11,11);if(x*x+z*z>120||avoid(x,z)||Math.abs(x)<1.7)continue;flower(x,z,[pink,cream,violet,red][i%4],range(.6,1.25))}
for(let i=0;i<65;i++){let a=rand()*6.28,r=range(9.8,11.9);let x=Math.cos(a)*r,z=Math.sin(a)*r;blob(i%2?stone:sand,x,.03,z,range(.12,.36),range(.065,.13),range(.15,.35))}
for(let i=0;i<15;i++){let z=8.8-i*1.12;let x=Math.sin(z*.43)*.45;blob(sand,x,.015,z,.66,.055,.42).rotation.y=range(-.45,.45)}
// A small cottage near the garden, modeled from clay-like primitives.
const house=group(-5,0,2.9);blob(cream,0,.77,0,1.22,.98,1.03,house);let roof=mesh(cone,red,0,1.85,0,1.53,1.4,1.35,house);blob(red,0,1.14,0,1.54,.17,1.36,house);blob(bark,0,.45,1.005,.36,.63,.11,house);blob(yellow,.19,.52,1.11,.06,.06,.06,house);blob(blue,-.75,.86,.83,.25,.25,.09,house);blob(blue,.75,.86,.83,.25,.25,.09,house);mesh(cyl,soil,.65,2.09,-.33,.19,.8,.19,house);
// Clay cottage hand-pressed roof tiles and window frames.
for(let row=0;row<4;row++){let rr=1.4-row*.29;for(let j=0;j<12;j++){let a=j*Math.PI/6+row*.16;let tile=blob(row%2?orange:red,Math.cos(a)*rr,1.23+row*.24,Math.sin(a)*rr*.89,.28,.10,.30,house);tile.rotation.y=-a}}
for(const x of [-.75,.75]){let r=mesh(torus,cream,x,.86,.93,.26,.27,.19,house);blob(cream,x,.86,.97,.025,.25,.025,house);blob(cream,x,.86,.97,.24,.025,.025,house)}
for(let i=0;i<6;i++)blob(bark,(i-2.5)*.10,.43,1.095,.025,.45,.018,house);
blob(sand,0,.04,1.35,.66,.09,.30,house);
for(let i=0;i<100;i++){let a=rand()*Math.PI*2,r=range(10.1,11.9),x=Math.cos(a)*r,z=Math.sin(a)*r;for(let j=0;j<3;j++){let tuft=blob(j%2?leaf2:leaf,x+j*.07,.11,z,.06,.16+rand()*.08,.06);tuft.rotation.z=(j-1)*.36}}
 // Batch repeated static sculpted props to reduce draw calls.
scene.updateMatrixWorld(true);
const batches=new Map();
scene.traverse(o=>{if(!o.isMesh)return;const key=o.geometry.uuid+':'+o.material.uuid+':'+o.castShadow+':'+o.receiveShadow;let a=batches.get(key);if(!a){a=[];batches.set(key,a)}a.push(o)});
for(const list of batches.values()){if(list.length<3)continue;let first=list[0],inst=new T.InstancedMesh(first.geometry,first.material,list.length);inst.castShadow=first.castShadow;inst.receiveShadow=first.receiveShadow;for(let i=0;i<list.length;i++){inst.setMatrixAt(i,list[i].matrixWorld);list[i].removeFromParent()}inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();scene.add(inst)}
const gate=group(0,0,-9.1);for(const x of [-1.15,1.15]){blob(bark,x,1.13,0,.34,1.17,.34,gate);blob(leaf2,x,2.22,0,.53,.42,.5,gate)}const arch=mesh(torus,leaf,0,1.64,0,1.22,1.2,1.25,gate);for(let i=0;i<7;i++){let a=i*Math.PI/6;blob(pink,Math.cos(a)*1.22,1.64+Math.sin(a)*1.2,.14,.15,.15,.13,gate)}
// Gate plaque and coin portal
const gateFace=group(0,1.12,.19,gate);const gateMat=mat(0xb98253);for(let i=0;i<6;i++)blob(gateMat,(i-2.5)*.35,0,0,.18,.94,.12,gateFace);
const plaque=document.createElement('canvas');plaque.width=256;plaque.height=128;const pc=plaque.getContext('2d');pc.fillStyle='#f9dc86';pc.fillRect(0,0,256,128);pc.fillStyle='#745333';pc.font='bold 34px Trebuchet MS';pc.textAlign='center';pc.fillText('GARDEN',128,52);pc.fillText('GATE',128,92);const placetex=new T.CanvasTexture(plaque);placetex.colorSpace=T.SRGBColorSpace;let sign=mesh(new T.PlaneGeometry(1.05,.52),new T.MeshStandardMaterial({map:placetex}),0,2.53,.19,1,1,1,gate);
const portal=mesh(torus,yellow,0,1.1,0,.9,.95,.9,gate);portal.visible=false;
// The player: a tiny hand-sculpted explorer with a sprout hat and a satchel.
const player=group(0,0,8);const body=group(0,0,0,player);
const teal=mat(0x53a9a0),skin=mat(0xf8ca93),boots=mat(0x9b634a),hat=mat(0xe9aa4e),trouser=mat(0x64898b);
blob(teal,0,.69,0,.39,.45,.29,body);blob(skin,0,1.34,0,.49,.48,.45,body);blob(hat,0,1.63,-.035,.59,.20,.52,body);blob(hat,0,1.81,-.04,.43,.24,.42,body);blob(leaf,0,2.03,-.04,.075,.17,.075,body);let sprout=blob(leaf2,.14,2.16,-.035,.23,.085,.10,body);sprout.rotation.z=.5;
blob(skin,-.47,1.32,0,.12,.15,.13,body);blob(skin,.47,1.32,0,.12,.15,.13,body);for(const x of [-.16,.16]){blob(dark,x,1.38,.412,.056,.08,.034,body);blob(white,x-.012,1.404,.443,.016,.022,.01,body);blob(pink,x*2,1.26,.36,.092,.045,.024,body)}blob(skin,0,1.28,.446,.10,.075,.08,body);blob(dark,0,1.16,.417,.075,.025,.018,body);
const brows=[],eyes=[];const hair=mat(0x875d42),hatBand=mat(0xb97b44),stitch=mat(0xead6a2);
for(let i=0;i<9;i++){let a=i*Math.PI/4.5;blob(hair,Math.cos(a)*.42,1.55,Math.sin(a)*.37,.105,.10,.105,body)}
const brim=mesh(torus,hatBand,0,1.69,-.035,.47,.47,.46,body);brim.rotation.x=Math.PI/2;brim.scale.z=.44;
for(const x of [-.16,.16]){let b=blob(hair,x,1.505,.407,.105,.025,.029,body);b.rotation.z=x*.6;brows.push(b);blob(skin,x*3,1.32,.08,.05,.075,.05,body)}
for(const x of [-.12,.12]){blob(yellow,x,.89,.266,.049,.053,.026,body);blob(stitch,x,.61,.278,.025,.025,.017,body)}
blob(teal,0,.54,.273,.19,.14,.04,body);blob(stitch,0,.46,.306,.15,.018,.016,body);
for(let i=0;i<5;i++)blob(stitch,-.16+i*.08,.46,.309,.014,.027,.014,body);
const arms=[],legs=[];for(const s of [-1,1]){let a=group(s*.36,.86,0,body);blob(teal,s*.08,-.14,0,.13,.24,.13,a);blob(skin,s*.11,-.33,0,.12,.13,.12,a);a.rotation.z=s*.15;arms.push(a);let l=group(s*.19,.43,0,body);blob(trouser,0,-.15,0,.128,.24,.13,l);blob(boots,0,-.34,.09,.16,.11,.23,l);legs.push(l)}
for(const l of legs){blob(dark,0,-.405,.09,.173,.04,.239,l);for(let i=0;i<3;i++)blob(stitch,0,-.275,.21-i*.06,.085,.017,.021,l)}for(const a of arms){blob(stitch,0,-.255,.02,.14,.026,.14,a);blob(skin,.07,-.31,.075,.07,.08,.08,a)}
blob(boots,0,.76,-.31,.29,.32,.16,body);blob(hatBand,0,.92,-.42,.28,.13,.06,body);for(const x of [-.2,.2]){blob(stitch,x,.72,-.445,.026,.17,.018,body);blob(yellow,x,.78,-.47,.035,.035,.018,body)}blob(yellow,0,.74,-.44,.10,.07,.035,body);let strap=blob(boots,0,.75,.28,.055,.42,.035,body);strap.rotation.z=.6;
// A friendly clay snail and two little bees.
const snail=group(-3.4,0,6);blob(cream,0,.20,0,.6,.23,.29,snail);blob(cream,.43,.42,0,.22,.38,.23,snail);blob(pink,-.18,.58,0,.39,.4,.36,snail);let shell=mesh(torus,red,-.18,.58,.30,.22,.22,.22,snail);for(const z of [-.13,.13]){blob(cream,.53,.73,z,.045,.19,.045,snail);blob(dark,.54,.88,z,.07,.08,.07,snail)}
const bees=[];for(let i=0;i<3;i++){let b=group(0,0,0);blob(yellow,0,0,0,.22,.17,.17,b);blob(dark,0,0,0,.062,.18,.18,b);blob(cream,-.08,.16,0,.12,.085,.19,b);blob(cream,.10,.15,0,.12,.085,.19,b);blob(dark,.18,.02,.09,.035,.045,.035,b);bees.push(b)}
const coins=[];const gold=new T.MeshStandardMaterial({color:0xffc34d,roughness:.53,metalness:.12,bumpMap:bump,bumpScale:.02});const inset=mat(0xf3a62c);const gleam=mat(0xffe387);const positions=[[0,6.3,0],[0,4.5,0],[1.8,2.9,0],[3.8,5,0],[4.7,2.5,.85],[6.8,-.35,1.65],[4.5,-3,2.45],[1.8,-4.8,1.65],[-.8,-5.2,0],[-3,-6.7,0],[-6.8,-5.3,1.6],[-5,-2.4,.8],[-7,.0,0],[-8,3.3,0],[-2.8,1.1,0],[-2.4,-1.9,0],[7.8,5.3,0],[5.4,-6.7,0]];
for(const [x,z,h] of positions){let g=group(x,h+1,z);let c=mesh(cyl,gold,0,0,0,.42,.13,.42,g);c.rotation.x=Math.PI/2;let edge=mesh(torus,gleam,0,0,.074,.32,.32,.24,g);mesh(torus,inset,0,0,-.074,.32,.32,.24,g);for(const d of [-1,1]){blob(gleam,0,-.04,d*.082,.075,.19,.022,g);let m=blob(gleam,.085,.08,d*.082,.12,.055,.023,g);m.rotation.z=.65;}coins.push({g,y:h+1,collected:false})}
// Mushroom Reef: all scenery is sculpted from the same handmade clay materials.
const meadow=group(0,0,0);
for(const o of [...scene.children])if(o!==meadow&&o!==player&&o!==sea&&!o.isLight)meadow.add(o);
const reef=group(0,0,0);
const violetGrass=mat(0x9acbad,.065),mauveSoil=mat(0xb87e9b,.07),coral=mat(0xe68e78),lilac=mat(0xb79adb);
function reefIsland(x,z,rx,rz){
  mesh(roundedRim,mauveSoil,x,-.62,z,rx*.99,1.55,rz*.99,reef);
  mesh(roundedRim,violetGrass,x,-.24,z,rx,1,rz,reef);
  blob(sand,x,-.49,z,rx*1.015,.19,rz*1.012,reef);
}
reefIsland(0,9,9.1,5.25);reefIsland(0,-9,9.1,5.25);
const newProps=new Set(scene.children);
for(const [x,z,s] of [[-6,9,1.1],[6.4,9,1],[7.2,-10,1.15],[-7.3,-9,1],[-3.7,12,.85],[4.7,-12,.9]])tree(x,z,s,leaf);
for(const [x,z,s] of [[-4.9,6,2],[5.6,6.5,1.8],[-5,-6,2],[6,-7.5,1.7],[-2,-12.4,1.5],[3.4,12,1.2]])mushroom(x,z,s,lilac);
for(let i=0;i<48;i++){let z=(i%2?1:-1)*range(6.3,12),x=range(-7,7);if((x/8.4)**2+((Math.abs(z)-9)/4.8)**2<1)flower(x,z,[pink,cream,violet][i%3],range(.8,1.2))}
for(const o of [...scene.children])if(!newProps.has(o))reef.add(o);
for(let i=0;i<18;i++){let side=i%2?1:-1,z=side*range(7,12.4),x=side*range(5.7,8.1);if((x/8.8)**2+((Math.abs(z)-9)/5)**2<1)blob(stone,x,.12,z,.3,.22,.37,reef)}
// A pair of moving rafts. Their current coordinates also drive collision and carry the player.
const ferries=[];
for(let i=0;i<2;i++){let g=group(i?3.4:0,.0,0,reef);blob(bark,0,-.16,0,1.48,.28,1.49,g);disk(orange,0,.11,0,1.42,.26,g);blob(yellow,0,.18,0,1.39,.12,1.39,g);for(let j=0;j<5;j++)blob(cream,(j-2)*.42,.28,0,.032,.022,1.03,g);ferries.push({g,x:g.position.x,z:0,r:1.38,h:.3,phase:i*Math.PI})}
function moveFerries(t){for(const f of ferries){let ox=f.x,oz=f.z;let i=ferries.indexOf(f);f.x=(i?3.2:0)+Math.sin(t*.61+f.phase)*.52;f.z=Math.cos(t*.85+f.phase)*3.15;f.g.position.set(f.x,0,f.z);if(stage===2&&grounded&&Math.abs(player.position.y-f.h)<.12&&Math.hypot(player.position.x-ox,player.position.z-oz)<f.r-.04){player.position.x+=f.x-ox;player.position.z+=f.z-oz}}}
const reefCoins=[];
for(const [x,z] of [[0,11],[-3,8],[3,8],[0,5.1],[-3,-6],[3,-6],[-3.5,-10],[3.5,-10]]){let g=group(x,1,z,reef);const c=mesh(cyl,gold,0,0,0,.42,.13,.42,g);c.rotation.x=Math.PI/2;mesh(torus,gleam,0,0,.074,.32,.32,.24,g);mesh(torus,inset,0,0,-.074,.32,.32,.24,g);blob(gleam,0,0,.09,.08,.24,.025,g);reefCoins.push({g,y:1,collected:false})}
function slime(x,z,phase){let g=group(x,0,z,reef);let b=group(0,0,0,g);blob(lilac,0,.54,0,.61,.58,.53,b);blob(violet,0,.22,0,.67,.21,.55,b);for(let k=-1;k<=1;k+=2){blob(cream,k*.2,.63,.46,.13,.16,.07,b);blob(dark,k*.2,.61,.518,.066,.085,.032,b);blob(pink,k*.38,.45,.43,.09,.06,.035,b)}blob(dark,0,.42,.5,.09,.025,.02,b);return {g,b,x,z,phase,alive:true}}
const critters=[slime(-3.8,9,0),slime(3.6,7,2),slime(-4.8,-8,4),slime(4.1,-8.8,6)];
const boss=group(0,0,-10,reef);const bossBody=group(0,0,0,boss);const bossCap=group(0,0,0,bossBody);
blob(cream,0,1.2,0,1.1,1.25,.93,bossBody);blob(coral,0,2.32,0,1.86,.85,1.49,bossCap);blob(red,0,1.9,0,1.89,.21,1.48,bossCap);
for(let i=0;i<8;i++){let a=i*Math.PI/4;blob(cream,Math.cos(a)*1.19,2.65+Math.sin(i*4)*.09,Math.sin(a)*.9,.27,.14,.26,bossCap)}
for(const x of [-.4,.4]){blob(white,x,1.39,.82,.25,.32,.16,bossBody);blob(dark,x,1.36,.957,.112,.17,.055,bossBody);blob(pink,x*1.5,1.05,.77,.20,.10,.065,bossBody);blob(cream,x*2,.67,.10,.38,.25,.52,bossBody)}
blob(dark,0,.99,.87,.16,.06,.035,bossBody);
const bossArms=[];for(const s of [-1,1]){let a=group(s*.95,1.05,0,bossBody);blob(cream,s*.30,-.13,0,.40,.31,.37,a);bossArms.push(a)}
const dangerMat=new T.MeshBasicMaterial({color:0xff6c51,transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide});
const danger=mesh(new T.RingGeometry(2.6,2.82,64),dangerMat,0,.045,0,1,1,1,boss);danger.rotation.x=-Math.PI/2;danger.castShadow=false;danger.visible=false;
const stunStars=[];for(let i=0;i<3;i++){let g=group(0,3.35,0,boss);blob(yellow,0,0,0,.16,.16,.16,g);stunStars.push(g);g.visible=false}
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const sc=shadowCanvas.getContext('2d');const grad=sc.createRadialGradient(64,64,0,64,64,64);grad.addColorStop(0,'rgba(24,38,30,.45)');grad.addColorStop(.5,'rgba(24,38,30,.19)');grad.addColorStop(1,'rgba(24,38,30,0)');sc.fillStyle=grad;sc.fillRect(0,0,128,128);const shadowMap=new T.CanvasTexture(shadowCanvas);const contact=new T.Mesh(new T.PlaneGeometry(1.7,1.7),new T.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false}));contact.rotation.x=-Math.PI/2;scene.add(contact);
const swipe=mesh(new T.TorusGeometry(.95,.055,8,32,Math.PI*1.35),new T.MeshBasicMaterial({color:0xffe49a,transparent:true,opacity:.9}),0,.8,0,1,1,1,player);swipe.rotation.x=Math.PI/2;swipe.castShadow=false;swipe.visible=false;
reef.visible=false;
// Two new handcrafted diorama stages.
const canyon=group(0,0,0),frost=group(0,0,0);
const clayRed=mat(0xc77d55,.065),clayLight=mat(0xf4b477,.055),clayDark=mat(0x99604d),clayGold=mat(0xe6b75a),cactusMat=mat(0x489e86),ice=mat(0xc6e7e7),iceBlue=mat(0x6daacb),snow=mat(0xf5f5e9,.025),pine=mat(0x397d89);
const canyonFloors=[],frostFloors=[],canyonCoins=[],frostCoins=[],frostHazards=[];
function roundMesa(parent,list,x,z,r,h,top,base,rz=r){
  let g=group(x,h,z,parent);mesh(roundedRim,base,0,-(h+.55)/2-.16,0,r*.98,(h+.55)/.48,rz*.98,g);mesh(roundedRim,top,0,-.24,0,r,1,rz,g);
  blob(base,0,-.45,0,r*1.005,.16,rz*1.005,g);const parcel={x,z,r,rz,h};list.push(parcel);return g
}
function makeCoin(parent,list,x,z,h){let g=group(x,h+1,z,parent);let c=mesh(cyl,gold,0,0,0,.42,.13,.42,g);c.rotation.x=Math.PI/2;mesh(torus,gleam,0,0,.075,.32,.32,.24,g);mesh(torus,inset,0,0,-.075,.32,.32,.24,g);for(const d of [-1,1]){blob(gleam,0,0,d*.08,.09,.23,.025,g);blob(gleam,.09,.1,d*.08,.12,.045,.025,g)}list.push({g,y:h+1,collected:false});return g}
function cactus(x,z,h,s){let g=group(x,h,z,canyon);g.scale.setScalar(s);blob(cactusMat,0,.66,0,.27,.74,.27,g);for(const d of [-1,1]){let a=blob(cactusMat,d*.25,.64,0,.15,.43,.15,g);a.rotation.z=-d*.85;blob(cactusMat,d*.42,.88,0,.13,.34,.13,g)}for(let i=0;i<10;i++){let a=i*1.7;blob(cream,Math.cos(a)*.24,.3+(i%5)*.22,Math.sin(a)*.24,.025,.055,.025,g)}blob(pink,0,1.40,0,.14,.09,.13,g)}
const canyonPath=[[0,9,4.1,0],[-1.5,4.4,2.15,.65],[2,1,2.3,1.25],[-1.5,-2.7,2.3,1.85],[2,-6.1,2.2,2.45],[0,-10.2,3.4,3.05]];
for(let i=0;i<canyonPath.length;i++){const [x,z,r,h]=canyonPath[i];let g=roundMesa(canyon,canyonFloors,x,z,r,h,clayLight,clayRed);if(h>0){for(let j=0;j<Math.floor(h/.5);j++){blob(j%2?clayGold:clayDark,0,-.65-j*.48,0,r*.93,.10, r*.93,g)}}makeCoin(canyon,canyonCoins,x,z,h);if(i===0||i===5){makeCoin(canyon,canyonCoins,x+1.7,z+.9,h);makeCoin(canyon,canyonCoins,x-1.7,z-.8,h)}cactus(x-r*.7,z,h,.8+(i%3)*.15);for(let j=0;j<9;j++){let a=j*2.4,r2=r*.77;blob(j%2?clayGold:clayRed,x+Math.cos(a)*r2,h+.055,z+Math.sin(a)*r2,.18,.095,.16,canyon)}}
for(let i=0;i<14;i++){let a=i*2.4,x=Math.cos(a)*range(12,18),z=Math.sin(a)*range(12,20);blob(clayRed,x,-.2,z,range(.7,1.8),range(1,3.5),range(.7,1.7),canyon);blob(clayLight,x,1,z,.6,.2,.6,canyon)}
function finishArch(parent,x,z,h,color){let g=group(x,h,z,parent);for(const u of [-1.0,1.0]){blob(color,u,.85,0,.25,.87,.3,g);blob(cream,u,1.69,0,.32,.22,.32,g)}mesh(torus,color,0,1.35,0,1.08,1.08,.8,g);let ring=mesh(torus,yellow,0,.95,.05,.79,.79,.6,g);ring.visible=false;for(let i=0;i<4;i++)blob(yellow,(i-1.5)*.29,2.15,.05,.11,.09,.09,g);return {g,ring,x,z,h}}
const canyonExit=finishArch(canyon,.25,-11.7,3.05,clayDark);
// Snowy island chain: jumping between ice floes and dodging rolling snowballs.
const snowPath=[[0,9,5.5,0,4.15],[0,0,4.3,.35,3.15],[0,-9,5.6,.7,4.2]];
for(const [x,z,r,h,rz] of snowPath){roundMesa(frost,frostFloors,x,z,r,h,snow,iceBlue,rz);for(let i=0;i<18;i++){let a=i*2.4;blob(ice,x+Math.cos(a)*r*.86,h+.05,z+Math.sin(a)*rz*.86,.27,.12,.22,frost)}}
function snowyTree(x,z,h,s){let g=group(x,h,z,frost);g.scale.setScalar(s);blob(bark,0,.66,0,.18,.74,.17,g);for(let i=0;i<3;i++){let y=.75+i*.52,r=.75-i*.16;let cone1=mesh(cone,pine,0,y,0,r,1.25,r,g);blob(snow,0,y+.31,0,r*.76,.20,r*.76,g)}}
for(const [x,z,h,s] of [[-3.7,9,0,1.0],[4,9,0,.85],[-3,0,.35,.8],[3.1,0,.35,.9],[-4,-9,.7,1.1],[3.7,-10,.7,.95]])snowyTree(x,z,h,s);
for(const [x,z,h] of [[0,10,0],[-2.7,8,0],[2.6,8,0],[0,5.85,0],[0,1.2,.35],[-1.9,-.6,.35],[2.1,-.6,.35],[0,-7,.7],[-2.8,-8.5,.7],[2.6,-10,.7]])makeCoin(frost,frostCoins,x,z,h);
const iceFloes=[];for(let i=0;i<2;i++){let z=i?-4.5:4.5,h=i?.52:.18;let g=group(0,h,z,frost);blob(iceBlue,0,-.23,0,1.58,.30,1.58,g);mesh(roundedRim,ice,0,-.24,0,1.57,1,1.57,g);blob(snow,.34,.025,.3,.55,.035,.46,g);iceFloes.push({g,x:0,z,h,r:1.52,baseZ:z})}
for(const [z,h,phase] of [[8.3,0,0],[0,.35,2],[-8.2,.7,4]]){let g=group(0,h+.54,z,frost);blob(snow,0,0,0,.57,.57,.57,g);for(let i=0;i<7;i++){const a=i*2.4;blob(ice,Math.cos(a)*.31,Math.sin(a*3)*.35,Math.sin(a)*.31,.20,.18,.21,g)}frostHazards.push({g,z,h,phase})}
const frostExit=finishArch(frost,0,-11.7,.7,iceBlue);
const stageInfo=[null,{name:'Golden Sprout Meadow',world:meadow,coins,spawn:[0,0,8],sky:0xbce7ea,water:0x68bec4},{name:'Mushroom Reef',world:reef,coins:reefCoins,spawn:[0,0,12],sky:0xd7e7d9,water:0x76bcb9},{name:'Terracotta Canyon',world:canyon,coins:canyonCoins,spawn:[0,0,10],sky:0xf1d4b9,water:0xca9b81},{name:'Frosted Peaks',world:frost,coins:frostCoins,spawn:[0,0,11],sky:0xd0e3f0,water:0x86b9d0}];
// Consolidate static clay props to limit draw calls on the extra stages.
function batchStatic(root,excluded){root.updateMatrixWorld(true);const sets=new Map();root.traverse(o=>{if(!o.isMesh)return;for(let a=o;a&&a!==root;a=a.parent)if(excluded.has(a))return;let k=o.geometry.uuid+':'+o.material.uuid+':'+o.castShadow;let a=sets.get(k)||[];a.push(o);sets.set(k,a)});for(const a of sets.values()){if(a.length<3)continue;let f=a[0],inst=new T.InstancedMesh(f.geometry,f.material,a.length);inst.castShadow=f.castShadow;inst.receiveShadow=true;for(let i=0;i<a.length;i++){inst.setMatrixAt(i,a[i].matrixWorld);a[i].removeFromParent()}inst.computeBoundingSphere();root.add(inst)}}
batchStatic(reef,new Set([...ferries.map(f=>f.g),...reefCoins.map(c=>c.g),...critters.map(c=>c.g),boss]));
batchStatic(canyon,new Set([...canyonCoins.map(c=>c.g),canyonExit.g]));
batchStatic(frost,new Set([...frostCoins.map(c=>c.g),...iceFloes.map(f=>f.g),...frostHazards.map(h=>h.g),frostExit.g]));
canyon.visible=frost.visible=false;
const cloudMaterial=new T.MeshStandardMaterial({color:0xfff4da,roughness:.92,bumpMap:bump,bumpScale:.015});
for(let i=0;i<7;i++){let a=i*Math.PI*2/7,dist=29+rand()*16;let c=group(Math.sin(a)*dist,8+rand()*5,Math.cos(a)*dist);c.rotation.y=a;for(let j=0;j<5;j++){let cloud=blob(cloudMaterial,(j-2)*1.25,Math.sin(j*2)*.25,0,1.55,range(.65,.95),1.1,c);cloud.castShadow=false;cloud.receiveShadow=false}}

// New visual models and attack indicators. All enemy meshes are original clay sculptures.
const frostBoss=group(0,.7,-9.6,frost),frostBody=group(0,0,0,frostBoss),frostArms=[];
const frostBossMat=mat(0x9ad4e7,.07),frostBossDark=mat(0x629db9,.05);
blob(frostBossMat,0,1.1,0,1.06,1.17,.85,frostBody);blob(snow,0,2.08,0,.94,.81,.83,frostBody);
for(const side of [-1,1]){
  blob(frostBossDark,side*.64,2.68,0,.30,.39,.25,frostBody);blob(ice,side*.64,2.73,.15,.21,.27,.16,frostBody);
  blob(white,side*.35,2.17,.74,.20,.24,.12,frostBody);blob(dark,side*.35,2.15,.85,.085,.115,.045,frostBody);blob(frostBossDark,side*.69,1.91,.65,.16,.085,.06,frostBody);
  blob(frostBossDark,side*.49,.19,.22,.45,.23,.5,frostBody);
  let a=group(side*.88,1.43,0,frostBody);blob(frostBossMat,side*.27,-.24,0,.45,.55,.43,a);blob(ice,side*.45,-.55,.07,.38,.35,.37,a);frostArms.push(a)
}
blob(iceBlue,0,1.96,.83,.18,.14,.13,frostBody);blob(dark,0,1.72,.73,.18,.065,.035,frostBody);
for(let i=0;i<5;i++){let a=(i-2)*.28;blob(white,Math.sin(a)*.82,1.02+Math.abs(i-2)*.09,.79,.12,.11,.08,frostBody)}
const iceCrown=group(0,2.76,0,frostBody);for(let i=0;i<5;i++){let x=(i-2)*.17;let spike=mesh(cone,iceBlue,x,.15,0,.15,.42+(2-Math.abs(i-2))*.12,.15,iceCrown);spike.rotation.z=-(i-2)*.2}
const frostStars=[];for(let i=0;i<3;i++){let q=group(0,3.25,0,frostBoss);blob(gleam,0,0,0,.13,.13,.13,q);frostStars.push(q);q.visible=false}
const warningMat=new T.MeshBasicMaterial({color:0xff774a,transparent:true,opacity:.8,depthWrite:false,side:T.DoubleSide});
function groundRing(parent,r,color=warningMat){let o=mesh(new T.RingGeometry(r*.93,r,64),color,0,.045,0,1,1,1,parent);o.rotation.x=-Math.PI/2;o.castShadow=false;o.visible=false;return o}
const frostRing=groundRing(frostBoss,3.0);
const chargeWarning=mesh(new T.PlaneGeometry(1.6,4.7),new T.MeshBasicMaterial({color:0xff8753,transparent:true,opacity:.36,side:T.DoubleSide,depthWrite:false}),0,.04,0);chargeWarning.rotation.x=-Math.PI/2;chargeWarning.castShadow=false;chargeWarning.visible=false;
const projectiles=[];
function spawnOrb(x,y,z,angle,speed,kind){let m=blob(kind==='ice'?ice:orange,x,y,z,.22,.22,.22);m.castShadow=false;projectiles.push({m,vx:Math.sin(angle)*speed,vz:Math.cos(angle)*speed,life:2.2,kind});}
function clearOrbs(){for(const p of projectiles)scene.remove(p.m);projectiles.length=0;chargeWarning.visible=false;}
function tickOrbs(dt){for(let i=projectiles.length-1;i>=0;i--){const p=projectiles[i];p.life-=dt;p.m.position.x+=p.vx*dt;p.m.position.z+=p.vz*dt;p.m.rotation.x+=dt*7;if(Math.hypot(p.m.position.x-player.position.x,p.m.position.z-player.position.z)<.72&&Math.abs(p.m.position.y-player.position.y-.75)<.85){hurt();p.life=0}if(p.life<=0){scene.remove(p.m);projectiles.splice(i,1)}}}
const mushroomFight={g:boss,b:bossBody,arms:bossArms,stars:stunStars,ring:danger,max:5,name:'Mushroom King',base:0,kind:'spore',x:0,z:-10};
const iceFight={g:frostBoss,b:frostBody,arms:frostArms,stars:frostStars,ring:frostRing,max:4,name:'Frost Guardian',base:.7,kind:'ice',x:0,z:-9.6};
// Six additional original clay worlds, each with its own palette, route and hazards.
const worldSpecs=[
 {name:'Whisperwood Grove',sky:0xbadcca,water:0x568d83,top:0x77b775,base:0x735b50,accent:0xe4b84e,theme:'forest',goal:'Navigate the woodland stepping stones and defeat roaming critters.',path:[[0,11,4,0],[-2.5,6,2.65,.35],[1.8,1.8,2.7,.85],[-2,-2.5,2.6,.5],[2,-6.8,2.8,1],[0,-11.4,4.2,1.1]]},
 {name:'Ember Forge',sky:0xe2a98f,water:0xde7447,top:0xe4a153,base:0x815348,accent:0xf5dd75,theme:'lava',goal:'Cross the moving stone rafts, then defeat the Ember Golem.',boss:['Ember Golem',5],path:[[0,11.5,3.8,0],[-1.4,4.2,2.5,.25],[1.6,-3.5,2.5,.45],[0,-11.2,4.5,.7]],ferries:[[0,7.9,.18,1.8],[0,.45,.4,1.8],[0,-7.2,.55,1.75]]},
 {name:'Sugarplum Valley',sky:0xf4d8e6,water:0x9ccfd9,top:0xe6a4b9,base:0xa97795,accent:0x9dcbba,theme:'candy',goal:'Leap between candy islands and dodge spinning peppermint rollers.',path:[[0,11.3,3.9,0],[3,6,2.4,.55],[-.7,2.2,2.2,1.05],[-3,-2,2.3,.65],[1,-6.1,2.6,1.1],[0,-11.2,4.1,1.35]]},
 {name:'Crystal Hollow',sky:0xc5c5e2,water:0x747bad,top:0x9298c7,base:0x655b85,accent:0x97dddc,theme:'crystal',goal:'Collect glowing sprout coins and defeat the Crystal Warden.',boss:['Crystal Warden',6],path:[[0,11,4,0],[-2,5.8,2.75,.45],[2,1.2,2.75,1],[-1.9,-3.4,2.75,1.35],[0,-10.2,4.65,1.65]]},
 {name:'Cloudtop Crossing',sky:0xc9e6f5,water:0xa0c4df,top:0xe7e9da,base:0x92b8ce,accent:0xf2c465,theme:'sky',goal:'Time your jumps across floating cloud islands and drifting platforms.',path:[[0,12,3.7,0],[-2.2,5.3,2.55,.65],[2.3,-1.4,2.5,1.2],[0,-10,4.2,1.65]],ferries:[[-.8,8.4,.42,1.45],[0,2,.92,1.55],[1,-5.4,1.5,1.65]]},
 {name:'The Clay Citadel',sky:0xe9c9a7,water:0x9b858f,top:0xc2a18c,base:0x745a65,accent:0xf3c45e,theme:'castle',goal:'Survive the castle guards and defeat the Clay Colossus.',boss:['Clay Colossus',7],path:[[0,12,4.1,0],[0,6.6,2.7,.4],[-2.5,1.6,2.7,.85],[2.2,-3.5,2.7,1.25],[0,-10.5,4.8,1.6]]}
];
// Five chapters of the campaign: themed worlds, distinct hazards and escalating guardians.
const expansion=[
['Fernfall Ruins','forest',0x88b99a,0x6a8f72,0x7db66b,0x856c52,0xf6d28b,'The first missing map fragment lies in the ruins of an ancient garden.','sweep'],
['Thunder Mesa','lava',0xe8c6ae,0xb69181,0xd99e64,0x8c5e55,0xffd27a,'A thunderstorm has awakened the sandstone guardian.','roll',['Storm Sentinel',5]],
['Coral Kingdom','crystal',0xadced9,0x77a7c2,0x75babe,0x6f82a1,0xf4aeae,'A tide carries the next fragment into a coral labyrinth.','spitter'],
['Honeycomb Heights','candy',0xf9dda4,0xd3aa69,0xe3bf67,0xa77742,0xfff2aa,'The honeybees need help returning their scattered golden seeds.','sweep'],
['Midnight Marsh','forest',0x8a9bba,0x647a91,0x7b9992,0x655f77,0xb9e9b3,'The marsh lights reveal the path to the guardian of twilight.','spitter',['Mire Monarch',6]],
['Clockwork Gardens','castle',0xd1cbaf,0xa5b4a0,0xc6ad77,0x8d7c6c,0x76c9b2,'The old garden machines are ticking again. Cross the moving bridges.','sweep'],
['Aurora Tundra','sky',0xbdd9e5,0x7ba7c5,0xd6e8e9,0x7fa2ba,0x9ce3d7,'An aurora reveals a trail of frozen sprouts across the drifting floes.','roll'],
['Obsidian Chasm','lava',0xb79bab,0xbe694a,0xa98683,0x574a64,0xf6b34d,'The chasm keeper protects the fire seed. Challenge it carefully.','spitter',['Obsidian Titan',7]],
['Moonstone Lagoon','crystal',0xb5b9df,0x7e8dc6,0xa7a5d5,0x736b9a,0xd9e6ff,'Moonstones light a safe crossing through the mist.','roll'],
['Rainbow Terrace','candy',0xe6c9e8,0x9bc9cd,0xd1a6d7,0x9297bc,0xffc9ae,'The bridge of colors is broken. Recover its golden heart.','sweep'],
['Tempest Archipelago','sky',0xadc7dc,0x7490b4,0xd5dcd4,0x7e91b1,0xfee0a0,'The wind guardian waits beyond a string of cloud platforms.','spitter',['Tempest Guardian',7]],
['Sunken Garden','forest',0xa8c9b5,0x62988e,0x8cb898,0x6f8177,0xeecb8a,'The lost gardener left a final message beneath the ancient trees.','sweep'],
['Starlight Caverns','crystal',0x9391c7,0x736d9c,0xa3a0cb,0x554f85,0xc4f0ff,'Gather the star fragments to unlock the road to the palace.','spitter'],
['Royal Causeway','castle',0xe7ccb0,0xaa938f,0xcdb18d,0x816b75,0xe9b85c,'The royal guards defend the palace entrance. The last battle draws near.','sweep'],
['Heart of Claytopia','castle',0xeacfb4,0x987f99,0xe0b68d,0x735d79,0xffdb7e,'The Shattered Heart can only be restored by defeating the Crown Guardian. Save Claytopia!','spitter',['Crown Guardian',9]]
];
for(let i=0;i<expansion.length;i++){
 const e=expansion[i], [name,theme,sky,water,top,base,accent,lore,hazard,boss]=e;
 const drifting=theme==='sky'||i===5||i===13, count=drifting?5:6+(i%3===2?1:0);
 let path=[],ferries=[];
 let step=drifting?6.5:4.35, start=11.6,end=start-(count-1)*step;
 if(end< -15)step=(start+14)/(count-1);
 for(let j=0;j<count;j++){
  let x=j===0||j===count-1?0:Math.sin(j*1.8+i*.71)*(drifting?2.2:2.8),z=start-j*step,r=j===0?3.75:j===count-1?(boss?4.8:3.9):2.25+(j%2)*.23,h=j===0?0:Math.min(2.4,j*(.2+(i%4)*.045)+(j%2)*.18);
  path.push([x,z,r,h]);
  if(drifting&&j>0){const q=path[j-1];ferries.push([(q[0]+x)/2,(q[1]+z)/2,(q[3]+h)/2,1.45])}
 }
 worldSpecs.push({name,theme,sky,water,top,base,accent,goal:boss?'Gather the coins, defeat '+boss[0]+', then reach the exit.':'Gather all coins and reach the exit gate.',lore,hazard,boss,path,ferries})
}

function newGuardian(root,spec,arena,matMain,matAccent,matBase){
  const g=group(arena.x,arena.h,arena.z-.6,root),b=group(0,0,0,g),arms=[],stars=[];
  blob(matMain,0,1.1,0,1.02,1.16,.84,b);blob(matBase,0,.64,0,.94,.42,.86,b);blob(matMain,0,2.05,0,.91,.78,.8,b);
  for(let side of [-1,1]){blob(matAccent,side*.73,2.57,0,.32,.4,.28,b);blob(cream,side*.31,2.12,.71,.22,.26,.14,b);blob(dark,side*.31,2.09,.84,.087,.12,.045,b);blob(matBase,side*.47,.19,.17,.44,.24,.47,b);let a=group(side*.92,1.35,0,b);blob(matMain,side*.28,-.2,0,.42,.57,.4,a);blob(matAccent,side*.46,-.52,.05,.36,.32,.37,a);arms.push(a)}
  blob(matAccent,0,1.83,.78,.17,.13,.13,b);blob(dark,0,1.6,.7,.17,.055,.04,b);
  for(let i=0;i<5;i++){let x=(i-2)*.24;let c=mesh(cone,matAccent,x,2.78,0,.16,.48,.17,b);c.rotation.z=-(i-2)*.18}
  for(let i=0;i<3;i++){let a=group(0,3.25,0,g);blob(gleam,0,0,0,.14,.14,.14,a);a.visible=false;stars.push(a)}
  let r=groundRing(g,3.05);
  return {g,b,arms,stars,ring:r,max:spec.boss[1],name:spec.boss[0],base:arena.h,kind:spec.theme==='crystal'?'ice':'spore',x:arena.x,z:arena.z-.6,arena}
}
function decorateNew(root,p,style,accent,top,base){
  const x=p.x+p.r*.64,z=p.z+.12,h=p.h,g=group(x,h,z,root);
  if(style==='forest'){blob(bark,0,.78,0,.25,.86,.27,g);for(let i=0;i<5;i++){let a=i*2.4;blob(i%2?leaf:leaf2,Math.cos(a)*.45,1.7+Math.sin(a)*.22,Math.sin(a)*.43,.77,.79,.75,g)}for(let i=0;i<4;i++)blob(red,.35*Math.cos(i*1.6),1.8,.6*Math.sin(i*1.6),.13,.14,.12,g)}
  else if(style==='lava'){for(let i=0;i<3;i++){let a=mesh(cone,i===1?accent:base,(i-1)*.32,.5+i*.12,0,.32,1+i*.5,.32,g);a.rotation.z=(i-1)*.14}blob(orange,0,.1,0,.65,.10,.6,g)}
  else if(style==='candy'){blob(cream,0,.75,0,.12,.85,.12,g);blob(accent,0,1.63,0,.7,.7,.25,g);for(let i=0;i<7;i++){let a=i*Math.PI*2/7;blob(cream,Math.sin(a)*.38,1.63+Math.cos(a)*.38,.23,.19,.12,.04,g).rotation.z=-a}}
  else if(style==='crystal'){for(let i=0;i<4;i++){const a=i*1.8,m=mesh(new T.OctahedronGeometry(1,0),accent,Math.sin(a)*.4,.74+(i%2)*.18,Math.cos(a)*.3,.32,.85,.31,g);m.rotation.z=Math.sin(a)*.27}}
  else if(style==='sky'){blob(cream,0,.45,0,.85,.46,.6,g);blob(white,-.45,.63,0,.49,.4,.49,g);blob(white,.45,.63,0,.49,.4,.49,g);blob(sand,0,.83,.05,.46,.11,.44,g)}
  else{mesh(roundedRim,base,0,.7,0,.52,3.4,.52,g);disk(top,0,1.58,0,.65,.25,g);for(let i=0;i<4;i++){let a=i*Math.PI/2;blob(accent,Math.sin(a)*.43,1.84,Math.cos(a)*.43,.17,.24,.18,g)}}
}
for(const spec of worldSpecs)stageInfo.push({...spec,world:null,coins:[],spawn:[0,0,12]});
function buildWorld(k){
 const spec=worldSpecs[k],root=group(0,0,0),floors=[],cc=[],moving=[],hazards=[],enemies=[];
 const top=mat(spec.top,.055),base=mat(spec.base,.065),accent=mat(spec.accent,.035);
 for(let i=0;i<spec.path.length;i++){
  let [x,z,r,h]=spec.path[i];roundMesa(root,floors,x,z,r,h,top,base);let p=floors.at(-1);
  makeCoin(root,cc,x,z,h);
  if(i===0||i===spec.path.length-1){makeCoin(root,cc,x-1.45,z+.6,h);makeCoin(root,cc,x+1.45,z-.6,h)}
  if(i>0&&i<spec.path.length-1&&k%2===0)makeCoin(root,cc,x-.65,z+.95,h);
  decorateNew(root,p,spec.theme,accent,top,base);
  for(let j=0;j<7;j++){let a=j*2.4;blob(j%2?accent:base,x+Math.cos(a)*r*.8,h+.03,z+Math.sin(a)*r*.8,.16,.085,.15,root)}
  if(i>0&&i<spec.path.length-1){let g=group(x,h+.48,z,root);if(spec.hazard==='sweep'){blob(base,0,0,0,.22,.38,.22,g);blob(accent,0,.05,0,1.22,.15,.2,g)}else blob(accent,0,0,0,.48,.48,.48,g);for(let j=0;j<5;j++){let a=j*1.256;blob(base,Math.sin(a)*.40,Math.cos(a)*.4,.18,.12,.13,.09,g)}hazards.push({g,x,z,h,amp:Math.min(1.3,r-.65),phase:i*2,kind:spec.hazard||'roll',cool:1.5})}
  if((i===1||i===spec.path.length-2)&&spec.theme!=='sky'){let g=group(x-.7,h,z+.5,root),b=group(0,0,0,g);blob(accent,0,.43,0,.48,.47,.46,b);for(let j of [-1,1]){blob(cream,j*.16,.49,.37,.105,.14,.075,b);blob(dark,j*.16,.48,.44,.05,.07,.03,b)}blob(base,0,.32,.43,.08,.035,.025,b);enemies.push({g,b,x:x-.7,z:z+.5,h,hp:2,t:0,cool:0,alive:true})}
 }
 for(const [x,z,h,r] of spec.ferries||[]){let g=group(x,h,z,root);mesh(roundedRim,base,0,-.19,0,r,1.7,r,g);mesh(roundedRim,accent,0,-.19,0,r*.96,.8,r*.96,g);moving.push({g,x,z,h,r,baseX:x,baseZ:z,phase:moving.length*2.2})}
 const arena=floors.at(-1),exit=finishArch(root,arena.x,arena.z-arena.r*.57,arena.h,base);
 let fight=spec.boss?newGuardian(root,spec,arena,top,accent,base):null;
 for(let i=0;i<8;i++){let a=i*Math.PI/4,rad=16+rand()*4;blob(base,Math.cos(a)*rad,-.45,Math.sin(a)*rad,range(.65,1.4),range(.7,2.4),range(.8,1.5),root)}
 batchStatic(root,new Set([...cc.map(c=>c.g),...moving.map(f=>f.g),...hazards.map(h=>h.g),...enemies.map(e=>e.g),exit.g,...(fight?[fight.g]:[])]));root.visible=false;
 stageInfo[k+5]={...spec,world:root,coins:cc,floors,moving,hazards,enemies,exit,fight,spawn:[floors[0].x,0,floors[0].z+1.5]};addPowerups(stageInfo[k+5])
}
function newWorldTick(dt,attacking){
 const info=stageInfo[stage];
 for(const s of info.hazards){
  if(s.kind==='sweep'){s.g.rotation.y=time*1.8+s.phase;let dx=player.position.x-s.x,dz=player.position.z-s.z,ang=s.g.rotation.y,localX=dx*Math.cos(ang)-dz*Math.sin(ang),localZ=dx*Math.sin(ang)+dz*Math.cos(ang);if(Math.abs(localX)<1.25&&Math.abs(localZ)<.42&&Math.abs(player.position.y-s.h)<.62)hurt()}
  else if(s.kind==='spitter'){s.cool-=dt;s.g.rotation.y=time*1.4;if(s.cool<=0&&Math.hypot(player.position.x-s.x,player.position.z-s.z)<5&&Math.abs(player.position.y-s.h)<1.2){s.cool=2.75;spawnOrb(s.x,s.h+.65,s.z,Math.atan2(player.position.x-s.x,player.position.z-s.z),4.4,'spore')}}
  else{s.g.position.x=s.x+Math.sin(time*1.6+s.phase)*s.amp;s.g.rotation.z=time*3.5;if(Math.hypot(player.position.x-s.g.position.x,player.position.z-s.g.position.z)<.75&&Math.abs(player.position.y-s.h)<.75)hurt()}
 }
 for(const e of info.enemies){if(!e.alive)continue;e.cool=Math.max(0,e.cool-dt);let dx=player.position.x-e.g.position.x,dz=player.position.z-e.g.position.z,d=Math.hypot(dx,dz),eligible=Math.abs(player.position.y-e.h)<1.0;
 if(eligible&&d<3.8&&d>1.35){let x=e.g.position.x+dx/d*dt*1.7,z=e.g.position.z+dz/d*dt*1.7;if(Math.abs(heightAt(x,z)-e.h)<.05){e.g.position.x=x;e.g.position.z=z}}
 e.g.rotation.y=Math.atan2(dx,dz);e.b.scale.y=1+Math.sin(time*9)*.09;
 if(eligible&&attacking&&d<attackRange()&&e.cool===0){e.hp=Math.max(0,e.hp-attackDamage());e.cool=.35;burst(e.g.position.clone().add(new T.Vector3(0,.5,0)));sound(700);if(!e.hp){e.alive=false;e.g.visible=false;toast('Guard defeated!')}}
 else if(eligible&&d<.83&&e.cool===0){hurt();e.cool=.7}
 }
 if(info.fight)bossBattle(dt,attacking)
}
function moveNewPlatforms(t){for(const f of stageInfo[stage].moving){let ox=f.x,oz=f.z;f.x=f.baseX+Math.sin(t*.92+f.phase)*1.15;f.z=f.baseZ+Math.cos(t*.62+f.phase)*.65;f.g.position.x=f.x;f.g.position.z=f.z;if(grounded&&Math.abs(player.position.y-f.h)<.12&&Math.hypot(player.position.x-ox,player.position.z-oz)<f.r-.04){player.position.x+=f.x-ox;player.position.z+=f.z-oz}}}
function stageExit(){return stage===3?canyonExit:stage===4?frostExit:stageInfo[stage].exit}
function hasBoss(){return stage===2||stage===4||!!stageInfo[stage].fight}
function canFight(){return stage===2||stage===4||stage>=5}
function floorList(){return stage===3?canyonFloors:stage===4?frostFloors:stageInfo[stage].floors}

const battleState={phase:'approach',elapsed:0,round:0,mode:0,heading:0,hit:false};
function activeBoss(){return stage===2?mushroomFight:stage===4?iceFight:stageInfo[stage].fight}
function resetFight(){let b=activeBoss();bossHP=b.max;bossAwake=false;bossStunned=false;bossDefeated=false;Object.assign(battleState,{phase:'approach',elapsed:0,round:0,mode:0,heading:0,hit:false});b.g.visible=true;b.g.position.set(b.x,b.base,b.z);b.b.scale.set(1,1,1);b.ring.visible=false;for(const s of b.stars)s.visible=false;clearOrbs()}
function bossStatus(label){$('bossPhase').textContent=label}
function safeBossMove(b,dx,dz){let x=b.g.position.x+dx,z=b.g.position.z+dz;if(stage===2){if(((x/8.1)**2+((z+9)/4.45)**2)<1){b.g.position.x=x;b.g.position.z=z}}else if(stage===4){if(((x/4.65)**2+((z+9)/3.35)**2)<1){b.g.position.x=x;b.g.position.z=z}}else if(Math.hypot(x-b.arena.x,z-b.arena.z)<b.arena.r-.75){b.g.position.x=x;b.g.position.z=z}}
function bossBattle(dt,attacking){
  let b=activeBoss(),a=battleState,g=b.g;
  if(bossDefeated)return;
  if(!bossAwake){if((stage===2&&player.position.z<-5.3)||(stage===4&&player.position.z<-5.7&&grounded)||(stage>=5&&grounded&&Math.abs(player.position.y-b.base)<.15&&Math.hypot(player.position.x-b.arena.x,player.position.z-b.arena.z)<b.arena.r-.2)){bossAwake=true;bossStatus('Approaching');updateHUD();toast(b.name+' awakens!')}else return}
  let dx=player.position.x-g.position.x,dz=player.position.z-g.position.z,d=Math.hypot(dx,dz),near=player.position.z<-4.8;
  a.elapsed+=dt;let enraged=bossHP<=Math.floor(b.max/2),wind=enraged?.75:1.05;
  if(a.phase==='approach'){
    if(d>.01&&near){g.rotation.y=Math.atan2(dx,dz);if(d>1.9)safeBossMove(b,dx/d*dt*(enraged?2.25:1.45),dz/d*dt*(enraged?2.25:1.45))}
    if(a.elapsed>(enraged?1.2:1.8)){a.phase='windup';a.elapsed=0;a.mode=a.round%3;a.heading=Math.atan2(dx,dz);a.hit=false;bossStatus(a.mode===0?'Jump! Ground slam':a.mode===1?'Dodge sideways! Charge':'Incoming projectiles!');}
  }else if(a.phase==='windup'){
    g.rotation.y=a.heading;b.ring.visible=a.mode===0;b.ring.scale.setScalar(enraged?1.18:1);
    if(a.mode===1){chargeWarning.visible=true;chargeWarning.position.set(g.position.x+Math.sin(a.heading)*2.35,b.base+.05,g.position.z+Math.cos(a.heading)*2.35);chargeWarning.rotation.set(-Math.PI/2,0,-a.heading)}
    b.b.scale.y=1.10+Math.sin(a.elapsed*29)*.055;
    if(a.elapsed>=wind){a.phase='attack';a.elapsed=0;b.ring.visible=false;chargeWarning.visible=false;sound(120);
      if(a.mode===0){burst(g.position.clone().add(new T.Vector3(0,.15,0)));if(d<(enraged?3.25:2.8)&&player.position.y<b.base+.75)hurt();}
      if(a.mode===2){for(let i=0;i<(enraged?7:5);i++){let count=enraged?7:5;spawnOrb(g.position.x,b.base+.8,g.position.z,a.heading+(i-(count-1)/2)*.24,enraged?6.9:5.8,b.kind)}}
    }
  }else if(a.phase==='attack'){
    if(a.mode===1){safeBossMove(b,Math.sin(a.heading)*dt*(enraged?8:6.4),Math.cos(a.heading)*dt*(enraged?8:6.4));let dd=Math.hypot(g.position.x-player.position.x,g.position.z-player.position.z);if(!a.hit&&dd<1.55&&player.position.y<b.base+1.25){a.hit=true;hurt()}}
    if(a.elapsed>(a.mode===1?.65:.32)){a.phase='stunned';a.elapsed=0;bossStunned=true;bossStatus('STUNNED — attack now!');}
  }else{
    if(bossStunned&&((attacking&&d<Math.max(2.35,attackRange())&&Math.abs(player.position.y-b.base)<1.8)||(d<1.1&&!grounded&&vy<0&&player.position.y>b.base+1.1&&player.position.y<b.base+1.6))){
      bossHP=Math.max(0,bossHP-(powerTime>0?2:1));bossStunned=false;burst(g.position.clone().add(new T.Vector3(0,1.45,0)));sound(810);updateHUD();
      if(bossHP===0){bossDefeated=true;g.visible=false;clearOrbs();bossStatus('Defeated');updateHUD();if(stage===2)win();else {if(extraScore===stageInfo[stage].coins.length)stageExit().ring.visible=true;toast(b.name+' defeated! Reach the gate.')};return}
      toast('Great strike! '+bossHP+' hits left');a.elapsed=3;if(!grounded)vy=5
    }
    if(a.elapsed>(enraged?1.55:2.05)){a.phase='approach';a.elapsed=0;a.round++;bossStunned=false;bossStatus(enraged?'Enraged':'Approaching')}
  }
  b.b.scale.y+=((a.phase==='stunned'?.78:a.phase==='windup'?1.1:1)-b.b.scale.y)*Math.min(1,dt*10);
  for(let i=0;i<b.stars.length;i++){let q=time*3+i*2.094;b.stars[i].visible=bossStunned;b.stars[i].position.set(Math.cos(q)*1.16,3.12+Math.sin(q*2)*.12,Math.sin(q)*1.16)}
  b.arms[0].rotation.z=a.phase==='windup'?-.9:Math.sin(time*5)*.14;b.arms[1].rotation.z=-b.arms[0].rotation.z;
  if(a.phase!=='stunned'&&d<.95&&player.position.y<b.base+.7)hurt()
}

function moveIce(t){for(const f of iceFloes){let ox=f.x;f.x=Math.sin(t*.85+f.baseZ)*1.9;f.g.position.x=f.x;if(grounded&&Math.abs(player.position.y-f.h)<.12&&Math.hypot(player.position.x-ox,player.position.z-f.z)<f.r-.04)player.position.x+=f.x-ox}}
function frostCombat(dt){for(const s of frostHazards){s.g.position.x=Math.sin(time*1.45+s.phase)*(s.h===.35?2.75:3.75);s.g.rotation.z=-time*3.1;if(Math.hypot(player.position.x-s.g.position.x,player.position.z-s.z)<.86&&player.position.y<s.h+.88)hurt()}}

$('total').textContent=coins.length;
const particles=[];function burst(pos){for(let i=0;i<13;i++){let m=blob(i%2?gleam:orange,pos.x,pos.y,pos.z,.07,.07,.07);m.castShadow=false;particles.push({m,v:new T.Vector3(range(-2,2),range(2,5),range(-2,2)),life:range(.35,.75)})}}
const keys={};let jumpQueued=false,attackQueued=false,paused=false,won=false,muted=false,score=0,vy=0,grounded=true,time=0,toastTimer,ac;
let stage=1,health=3,bossHP=5,bossDefeated=false,dodgeQueued=false,dodgeCooldown=0,dodgeTime=0,dodgeX=0,dodgeZ=0,checkpoint=0,immunity=0,strike=0,bossClock=0,bossAwake=false,bossStunned=false,reefScore=0,extraScore=0,walkPhase=0,walkBlend=0,velX=0,velZ=0,landSpring=0;
function sound(freq=620){if(muted)return;try{ac ||= new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();let o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(freq,ac.currentTime);o.frequency.exponentialRampToValueAtTime(freq*1.6,ac.currentTime+.09);g.gain.setValueAtTime(.06,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.18);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.19)}catch{}}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),1800)}
function currentScore(){return stage===1?score:stage===2?reefScore:extraScore}
function updateHUD(){
  const active=stageInfo[stage].coins,n=currentScore();
  $('count').textContent=n;$('total').textContent=active.length;$('bar').style.width=n/active.length*100+'%';
  $('goal').textContent=stage===1?(n===active.length?'The gate is open! Head to the garden.':'Collect every golden coin to open the garden gate.'):stage===2?(checkpoint?'Mushroom King: dodge attacks, then strike while stunned.':'Cross the moving rafts, defeat the Mushroom King.'):hasBoss()&&!bossDefeated?(stage===4?'Collect coins and defeat the Frost Guardian on the far shore.':stageInfo[stage].goal):n===active.length?'All coins found! Reach the glowing gate.':(stageInfo[stage].goal||'Jump from mesa to mesa and collect every coin.');
  $('attackHint').hidden=!canFight();$('touchAttack').hidden=!canFight();$('dodgeHint').hidden=!canFight();$('touchDodge').hidden=!canFight();$('hearts').hidden=!canFight();$('hearts').textContent='♥'.repeat(health)+'♡'.repeat(3-health);
  $('bossHud').hidden=!hasBoss()||!bossAwake||bossDefeated;if(hasBoss()){$('bossName').textContent=activeBoss().name;$('bossMeter').style.width=bossHP/activeBoss().max*100+'%';}
  $('stageName').textContent=stageInfo[stage].name;
  $('islandSwitch').value=String(stage);
}
function setStage(next){if(!stageInfo[next])return;if(!stageInfo[next].world)buildWorld(next-5);stage=next;for(let i=1;i<stageInfo.length;i++)if(stageInfo[i].world)stageInfo[i].world.visible=i===next;scene.background.setHex(stageInfo[next].sky);scene.fog.color.setHex(stageInfo[next].sky);sea.material.color.setHex(stageInfo[next].water);reset();}
function reset(){
  for(const k in keys)keys[k]=false;jumpQueued=attackQueued=false;paused=won=false;vy=0;grounded=true;strike=0;immunity=0;health=3;dodgeTime=dodgeCooldown=0;dodgeQueued=false;speedTime=shieldTime=powerTime=0;mobileX=mobileZ=0;clearOrbs();velX=velZ=walkBlend=landSpring=0;player.visible=true;body.visible=true;swipe.visible=false;
  player.position.set(...stageInfo[stage].spawn);
  for(const c of stageInfo[stage].coins){c.collected=false;c.g.visible=true}for(const p of stageInfo[stage].powerups||[]){p.taken=false;p.g.visible=true}
  if(stage===1){score=0;gateFace.visible=true;portal.visible=false;}
  else if(stage===2){reefScore=0;checkpoint=0;resetFight();for(const e of critters){e.alive=true;e.hp=2;e.state='patrol';e.timer=0;e.g.visible=true;e.g.position.set(e.x,0,e.z)}}
  else{extraScore=0;checkpoint=0;stageExit().ring.visible=false;if(hasBoss())resetFight();else{bossDefeated=false;bossAwake=false}if(stage>=5)for(const e of stageInfo[stage].enemies){e.alive=true;e.hp=2;e.cool=0;e.g.visible=true;e.g.position.set(e.x,e.h,e.z)}}

  player.rotation.y=Math.PI;orbitYaw=orbitYawTarget=0;orbitPitch=orbitPitchTarget=.48;orbitZoom=orbitDistance=8.3;orbitSnap=true;$('overlay').classList.add('hidden');updateHUD();toast('Welcome to '+stageInfo[stage].name+'!');
}
function pause(){if(won||menuMode==='menu'||menuMode==='intro')return;paused=!paused;menuMode=paused?'pause':'play';$('overlay').classList.toggle('hidden',!paused);$('modalIcon').textContent='🌱';$('modalTitle').textContent='Taking a break?';$('modalText').textContent='Your little clay world is waiting.';$('resume').textContent='Keep exploring';$('newGame').textContent='Main menu';for(const k in keys)keys[k]=false}
// Wardrobe and distinctive weapons. Preferences stay on the device.
const wardrobe={coat:'teal',hat:'gold',weapon:'sword',graphics:'medium',accessory:'scarf'};
try{Object.assign(wardrobe,JSON.parse(localStorage.getItem('claytopia.wardrobe')||'{}'))}catch{}
const coatColors={teal:0x53a9a0,berry:0xc76a8f,blue:0x668fcd,leaf:0x77ad62,sunset:0xd89058,royal:0x9c6dbb,ruby:0xb44962};
const hatColors={gold:0xe9aa4e,rose:0xce7c89,mint:0x86c1a5,plum:0x8d82b9,cream:0xe8d6b1,midnight:0x385683,emerald:0x338a62};
const weaponInfo={sword:{name:'Sprout Blade',range:2.15,cool:.38,damage:1},hammer:{name:'Clay Hammer',range:2.45,cool:.66,damage:2},wand:{name:'Star Wand',range:3.8,cool:.78,damage:1},crystal:{name:'Crystal Saber',range:2.7,cool:.40,damage:2},sunstaff:{name:'Sun Staff',range:4.15,cool:.70,damage:2}};
const equipMeshes={};const hand=group(.10,-.37,.11,arms[1]);
function makeEquipment(){let sword=group(0,0,0,hand);blob(bark,0,-.13,0,.075,.15,.075,sword);blob(yellow,0,-.26,0,.18,.055,.07,sword);blob(leaf2,0,-.58,0,.11,.32,.055,sword);blob(cream,0,-.87,0,.08,.09,.04,sword);let hammer=group(0,0,0,hand);blob(bark,0,-.30,0,.07,.34,.07,hammer);blob(stone,0,-.62,0,.26,.17,.19,hammer);blob(yellow,-.24,-.62,0,.07,.18,.18,hammer);blob(yellow,.24,-.62,0,.07,.18,.18,hammer);let wand=group(0,0,0,hand);blob(violet,0,-.33,0,.065,.37,.065,wand);for(let j=0;j<5;j++){let a=j*1.256;blob(yellow,Math.sin(a)*.16,-.72+Math.cos(a)*.15,0,.09,.12,.055,wand)}blob(cream,0,-.72,.045,.1,.1,.035,wand);Object.assign(equipMeshes,{sword,hammer,wand})}
makeEquipment();
const crystal=group(0,0,0,hand);blob(bark,0,-.13,0,.075,.15,.075,crystal);blob(yellow,0,-.28,0,.22,.065,.09,crystal);blob(blue,0,-.59,0,.14,.36,.075,crystal);blob(cream,0,-.64,.055,.035,.26,.025,crystal);blob(violet,0,-.96,0,.09,.11,.055,crystal);
const sunstaff=group(0,0,0,hand);blob(bark,0,-.35,0,.07,.42,.07,sunstaff);blob(yellow,0,-.81,0,.22,.19,.09,sunstaff);for(let j=0;j<8;j++){let a=j*Math.PI/4;blob(yellow,Math.sin(a)*.25,-.81+Math.cos(a)*.25,0,.07,.085,.045,sunstaff)}blob(cream,0,-.81,.075,.12,.12,.035,sunstaff);Object.assign(equipMeshes,{crystal,sunstaff});
let storeState={items:{},testAds:true,rewardReady:false,buying:false,status:'Open the shop to connect to Google Play.'}, shopResume=false, storeSynced=false;
function hasPack(id){return !!storeState.items?.[id]?.owned}
function allowedOption(key,val){let opt=Array.from($('opt-'+key)?.options||[]).find(o=>o.value===val);return !opt?.dataset.pack||hasPack(opt.dataset.pack)}
function enforceWardrobe(){for(let key of ['coat','hat','weapon'])if(!allowedOption(key,wardrobe[key]))wardrobe[key]={coat:'teal',hat:'gold',weapon:'sword'}[key];}

const scarf=group(0,0,0,body);blob(red,0,1.045,0,.36,.105,.31,scarf);let scarfTail=blob(red,.29,.90,-.22,.13,.29,.06,scarf);scarfTail.rotation.z=.4;
const goggles=group(0,0,0,body);for(let side of [-1,1]){const ring=mesh(torus,bark,side*.16,1.41,.46,.14,.13,.09,goggles);blob(blue,side*.16,1.41,.48,.105,.10,.025,goggles)}blob(bark,0,1.40,.47,.09,.035,.035,goggles);
function weapon(){return weaponInfo[wardrobe.weapon]||weaponInfo.sword}
function attackRange(){return weapon().range+(powerTime>0?.45:0)}
function attackDamage(){return weapon().damage+(powerTime>0?1:0)}
function applyWardrobe(){if(storeSynced)enforceWardrobe();teal.color.setHex(coatColors[wardrobe.coat]||coatColors.teal);hat.color.setHex(hatColors[wardrobe.hat]||hatColors.gold);for(const name in equipMeshes)equipMeshes[name].visible=name===wardrobe.weapon;scarf.visible=wardrobe.accessory==='scarf';goggles.visible=wardrobe.accessory==='goggles';let q=compatibilityMode?'low':wardrobe.graphics;renderer.setPixelRatio(q==='low'?Math.min(devicePixelRatio,.85):q==='high'?Math.min(devicePixelRatio,1.5):Math.min(devicePixelRatio,1.05));renderer.shadowMap.enabled=q!=='low';renderer.setSize(innerWidth,innerHeight);for(const key in wardrobe){let e=$('opt-'+key);if(e){for(const o of e.options||[])if(o.dataset.pack)o.disabled=!hasPack(o.dataset.pack);e.value=wardrobe[key]}}$('weaponLabel').textContent=weapon().name;try{localStorage.setItem('claytopia.wardrobe',JSON.stringify(wardrobe))}catch{}}
let speedTime=0,shieldTime=0,powerTime=0,mobileX=0,mobileZ=0,menuMode='menu',resumeAfterWardrobe=false,storyMode=true;
const pickupMaterials={heal:mat(0xe97e81),speed:mat(0xf6c34e),shield:mat(0x75b4d7),power:mat(0xb794d7)};
const powerLabels={heal:'Heart restored',speed:'Speed boost!',shield:'Shield active!',power:'Power strike!'};
function addPowerups(info){
 if(info.powerups)return;info.powerups=[];
 let floors=info.floors|| (info.name==='Frosted Peaks'?frostFloors:info.name==='Terracotta Canyon'?canyonFloors:null);
 let spots=floors?floors.filter((p,i)=>i===0||i===Math.floor(floors.length/2)||i===floors.length-1).map((p,i)=>[p.x+(i%2?-.95:.95),p.h,p.z+1.15]):info.name==='Mushroom Reef'?[[2,0,11],[-2,0,-7], [2,0,-10]]:[[2,0,7],[-2,0,0],[2,0,-7]];
 for(let i=0;i<spots.length;i++){let [x,h,z]=spots[i],kind=['heal','speed','shield','power'][(i+stageInfo.indexOf(info)+4)%4];let g=group(x,h+.75,z,info.world);let m=pickupMaterials[kind];mesh(new T.OctahedronGeometry(1,0),m,0,0,0,.26,.39,.26,g);mesh(torus,cream,0,0,0,.38,.38,.38,g).rotation.x=Math.PI/2;info.powerups.push({g,h,kind,taken:false})}
}
for(let i=1;i<=4;i++)addPowerups(stageInfo[i]);
function powerTick(dt){
 speedTime=Math.max(0,speedTime-dt);shieldTime=Math.max(0,shieldTime-dt);powerTime=Math.max(0,powerTime-dt);
 for(const p of stageInfo[stage].powerups||[]){if(p.taken)continue;p.g.rotation.y+=dt*2.6;p.g.position.y=p.h+.75+Math.sin(time*3)*.08;if(Math.hypot(p.g.position.x-player.position.x,p.g.position.z-player.position.z)<.85&&Math.abs(player.position.y-p.h)<1.2){p.taken=true;p.g.visible=false;if(p.kind==='heal')health=Math.min(3,health+1);if(p.kind==='speed')speedTime=10;if(p.kind==='shield')shieldTime=9;if(p.kind==='power')powerTime=10;burst(p.g.position);sound(940);toast(powerLabels[p.kind]);updateHUD()}}
 $('powerStatus').textContent=[speedTime>0?'SPEED '+Math.ceil(speedTime)+'s':'',shieldTime>0?'SHIELD '+Math.ceil(shieldTime)+'s':'',powerTime>0?'POWER '+Math.ceil(powerTime)+'s':''].filter(Boolean).join(' · ');
}
const storyTitles=['The Lost Golden Sprouts','The Mountain of Echoes','Secrets of the Kingdom','The Shattered Heart','The Final Crown'];
const storyFirst=[
'An ancient heart has shattered, scattering golden sprouts across Claytopia. As the little explorer Pip, begin the journey and gather the first seeds.',
'The reef guardian has lost control of its magic. Recover the seeds and rescue the island.',
'The rising canyon hides scraps of the broken map. Follow the terracotta stepping stones.',
'An icy guardian stands watch over a frozen fragment. Bring warmth back to the peaks.',
'The forest spirits need your help. Cross the woodland and find the hidden trail.',
'Enter the forge, where a fire guardian guards a piece of the heart.',
'The candy islands are crumbling. Recover the sweet golden seeds.',
'The Warden protects a crystal that can repair the heart.',
'The sky bridges have broken. Leap across floating cloud islands.',
'The Clay Colossus guards the way into the lost kingdom. The story has only begun.'
];
function storyFor(n){return n<=10?storyFirst[n-1]:stageInfo[n].lore}
function showIntro(){paused=true;won=false;menuMode='intro';$('modalIcon').textContent='📖';$('modalTitle').textContent='Chapter '+Math.ceil(stage/5)+' · '+storyTitles[Math.ceil(stage/5)-1];$('modalText').textContent=stageInfo[stage].name+' — '+storyFor(stage);$('resume').textContent='Begin level '+stage;$('newGame').textContent='Main menu';$('overlay').classList.remove('hidden')}
function firstUncleared(){for(let n=1;n<=25;n++)if(!completed.has(n))return n;return 1}
function mainMenu(){paused=true;won=false;menuMode='menu';$('modalIcon').textContent='🌱';$('modalTitle').textContent='Claytopia Adventure';$('modalText').textContent='Restore the Shattered Heart across five chapters and 25 clay worlds. '+completed.size+' levels completed.';$('resume').textContent=completed.size?'Continue campaign':'Start campaign';$('newGame').textContent='Free play';$('overlay').classList.remove('hidden');for(const k in keys)keys[k]=false}
function showWardrobe(){resumeAfterWardrobe=!paused;paused=true;$('wardrobePanel').classList.remove('hidden');applyWardrobe();}
function hideWardrobe(){$('wardrobePanel').classList.add('hidden');if(resumeAfterWardrobe)paused=false}

const completed=new Set();try{for(const v of JSON.parse(localStorage.getItem('claytopia.completed')||'[]'))if(Number.isInteger(v)&&v>=1&&v<stageInfo.length)completed.add(v)}catch{}
function updateProgress(){$('progress').textContent=completed.size+' / '+(stageInfo.length-1)+' cleared';for(const o of $('islandSwitch').options||[]){let i=Number(o.value);o.textContent=(completed.has(i)?'✓ ':'')+i+' · '+stageInfo[i].name}}
function win(){won=true;paused=true;menuMode='win';$('newGame').textContent='Main menu';completed.add(stage);try{localStorage.setItem('claytopia.completed',JSON.stringify([...completed]))}catch{}updateProgress();$('modalIcon').textContent='🏆';$('modalTitle').textContent=stageInfo[stage].name+' complete!';$('modalText').textContent=stage===25?(completed.size===25?'All 25 clay worlds completed!':'The Crown Guardian is defeated! Replay any unfinished worlds.'):'Adventure continues in '+stageInfo[stage+1].name+'.';$('resume').textContent=stage<25?'Next level':'Play again';$('overlay').classList.remove('hidden');sound(950)}
window.addEventListener('keydown',e=>{let k=e.key.toLowerCase();if([' ','arrowup','arrowdown','arrowleft','arrowright','w','a','s','d','shift','f','q'].includes(k)){e.preventDefault();keys[k]=true;if(k===' '&&!e.repeat)jumpQueued=true;if(k==='f'&&!e.repeat)attackQueued=true;if(k==='q'&&!e.repeat)dodgeQueued=true}if(k==='escape'&&!e.repeat)pause()});window.addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);window.addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
for(const b of document.querySelectorAll('[data-key]')){const k=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[k]=true;if(k===' ')jumpQueued=true;if(k==='f')attackQueued=true;if(k==='q')dodgeQueued=true});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys[k]=false)}
$('sound').onclick=()=>{muted=!muted;$('sound').textContent=muted?'♩':'♪';$('sound').setAttribute('aria-pressed',String(muted));if(!muted)sound(460)};
$('pause').onclick=pause;$('reset').onclick=()=>{reset();menuMode='play'};
$('resume').onclick=()=>{if(menuMode==='menu'){storyMode=true;setStage(firstUncleared());showIntro()}else if(menuMode==='intro'){paused=false;menuMode='play';$('overlay').classList.add('hidden')}else if(won){window.ClayStore?.levelFinished();if(stage<25){setStage(stage+1);if(storyMode)showIntro();else menuMode='play'}else mainMenu()}else pause()};
$('islandSwitch').onchange=e=>{storyMode=false;setStage(Number(e.target.value));menuMode='play'};
$('newGame').onclick=()=>{if(menuMode==='menu'){storyMode=false;reset();menuMode='play'}else mainMenu()};
$('customize').onclick=showWardrobe;$('menuCustomize').onclick=showWardrobe;$('wardrobeClose').onclick=hideWardrobe;
for(const key in wardrobe){$('opt-'+key).onchange=e=>{if(!allowedOption(key,e.target.value)){applyWardrobe();return}wardrobe[key]=e.target.value;applyWardrobe()}};
window.clayPause=()=>{if(!paused)pause()};window.clayBack=()=>{if(!$('shopPanel').classList.contains('hidden'))closeShop();else if(!$('wardrobePanel').classList.contains('hidden'))hideWardrobe();else if(menuMode==='menu')return false;else if(!paused)pause();else mainMenu();return true};
function updateStore(){
  for(let id of ['premium_weapons','premium_outfits','remove_ads']){let item=storeState.items?.[id]||{},btn=$('buy-'+id);btn.disabled=!!item.owned||!item.available||!!storeState.buying;btn.textContent=item.owned?'Owned':item.available?item.price:'Unavailable'}
  $('watchReward').disabled=!storeState.rewardReady||won||menuMode==='menu'||menuMode==='intro';
  $('storeNotice').textContent=storeState.testAds?'TEST ADS • No ad earnings. Purchases use Google Play.':'Prices and purchases provided by Google Play.';
  $('storeStatus').textContent=storeState.status||'';
  $('privacyShop').hidden=!storeState.privacyRequired;
}
function openShop(){shopResume=!paused;paused=true;for(const k in keys)keys[k]=false;$('shopPanel').classList.remove('hidden');updateStore();window.ClayStore?.refreshStore();if(!window.ClayStore)$('storeStatus').textContent='The store is available in the Android app only.'}
function closeShop(){$('shopPanel').classList.add('hidden');if(shopResume){paused=false;menuMode='play';$('overlay').classList.add('hidden')}shopResume=false}
window.clayMonetizationState=state=>{storeState=state;storeSynced=true;applyWardrobe();updateStore()};
window.clayRewardEarned=()=>{if(won||menuMode==='menu'||menuMode==='intro')return;health=Math.min(3,health+1);shieldTime=Math.max(shieldTime,10);updateHUD();toast('Reward earned: heart + 10s shield!');$('storeStatus').textContent='Reward earned! Heart restored + 10-second shield.'};
$('shopOpen').onclick=openShop;$('menuShop').onclick=openShop;$('shopClose').onclick=closeShop;$('restoreShop').onclick=()=>window.ClayStore?.refreshStore();$('privacyShop').onclick=()=>window.ClayStore?.privacyOptions();$('watchReward').onclick=()=>{if(storeState.rewardReady)window.ClayStore?.rewarded()};
for(let id of ['premium_weapons','premium_outfits','remove_ads'])$('buy-'+id).onclick=()=>window.ClayStore?.buy(id);
const joystick=$('joystick'),knob=$('joystickKnob');let joyPointer=null;
function joystickMove(e){const r=joystick.getBoundingClientRect();let x=(e.clientX-(r.left+r.width/2))/(r.width*.38),z=(e.clientY-(r.top+r.height/2))/(r.height*.38),l=Math.max(1,Math.hypot(x,z));mobileX=x/l;mobileZ=z/l;knob.style.transform='translate('+mobileX*31+'px,'+mobileZ*31+'px)'}
joystick.addEventListener('pointerdown',e=>{e.preventDefault();joyPointer=e.pointerId;joystick.setPointerCapture(e.pointerId);joystickMove(e)});joystick.addEventListener('pointermove',e=>{if(e.pointerId===joyPointer)joystickMove(e)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])joystick.addEventListener(ev,e=>{if(e.pointerId===joyPointer){joyPointer=null;mobileX=mobileZ=0;knob.style.transform='translate(0,0)'}});
function resize(){let w=innerWidth,h=innerHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.fov=w/h<1?57:41;camera.updateProjectionMatrix()}window.addEventListener('resize',resize);resize();
function heightAt(x,z){
 if(stage>=5){let h=-5;for(const p of stageInfo[stage].floors)if(((x-p.x)/(p.r-.07))**2+((z-p.z)/(p.rz-.07))**2<1)h=Math.max(h,p.h);for(const f of stageInfo[stage].moving)if(Math.hypot(x-f.x,z-f.z)<f.r-.04)h=Math.max(h,f.h);return h}

  if(stage===3||stage===4){let h=-5;for(const p of stage===3?canyonFloors:frostFloors){if(((x-p.x)/(p.r-.07))**2+((z-p.z)/(p.rz-.07))**2<1)h=Math.max(h,p.h)}if(stage===4)for(const f of iceFloes)if(Math.hypot(x-f.x,z-f.z)<f.r-.04)h=Math.max(h,f.h);return h}
  if(stage===2){let h=((x/9.04)**2+((Math.abs(z)-9)/5.20)**2<1)?0:-5;for(const f of ferries)if(Math.hypot(x-f.x,z-f.z)<f.r-.04)h=Math.max(h,f.h);return h}
  let h=-5;if((x/12.35)**2+(z/12.05)**2<1)h=0;for(const p of platforms)if(Math.hypot(x-p.x,z-p.z)<p.r-.07)h=Math.max(h,p.h);return h
}
function respawn(){if(stage===2&&checkpoint)player.position.set(0,0,-6.2);else if(stage===3&&checkpoint){const p=canyonFloors[checkpoint];player.position.set(p.x,p.h,p.z)}else if(stage>=4&&checkpoint){const p=floorList()[checkpoint];player.position.set(p.x,p.h,p.z)}else player.position.set(...stageInfo[stage].spawn);velX=velZ=0;vy=0;grounded=true;orbitSnap=true;toast('Splash! Back to safety.');sound(180)}
function hurt(){if(immunity>0||won||dodgeTime>0||shieldTime>0)return;health--;cameraShake=.18;immunity=1.8;sound(160);if(health<=0){health=3;respawn();toast('Try again! Your hearts are restored.')}else toast('Ouch! '+health+' hearts left');updateHUD()}
function reefCombat(dt,attacking){
  if(player.position.z<-5.2&&grounded&&!checkpoint){checkpoint=1;updateHUD();toast('Checkpoint! The Mushroom King awaits.')}
  for(const e of critters){if(!e.alive)continue;e.hp??=2;e.state??='patrol';e.timer??=0;e.timer+=dt;let dx=player.position.x-e.g.position.x,dz=player.position.z-e.g.position.z,d=Math.hypot(dx,dz);const sameShore=(player.position.z*e.z>0)&&Math.abs(player.position.z)>3.9;
    if(e.state==='patrol'){let a=time*1.1+e.phase;let tx=e.x+Math.sin(a)*.9,tz=e.z+Math.cos(a)*.5;e.g.position.x+=(tx-e.g.position.x)*dt*2.5;e.g.position.z+=(tz-e.g.position.z)*dt*2.5;if(sameShore&&d<4.5){e.state='chase';e.timer=0}}
    else if(e.state==='chase'){if(!sameShore||d>6.5){e.state='patrol';e.timer=0}else if(d<2.0){e.state='windup';e.timer=0;e.angle=Math.atan2(dx,dz)}else{let nx=e.g.position.x+dx/d*dt*2.4,nz=e.g.position.z+dz/d*dt*2.4;if(heightAt(nx,nz)===0){e.g.position.x=nx;e.g.position.z=nz}}}
    else if(e.state==='windup'&&e.timer>.65){e.state='lunge';e.timer=0}
    else if(e.state==='lunge'){let nx=e.g.position.x+Math.sin(e.angle)*dt*5.8,nz=e.g.position.z+Math.cos(e.angle)*dt*5.8;if(heightAt(nx,nz)===0){e.g.position.x=nx;e.g.position.z=nz}if(d<.85&&player.position.y<.8)hurt();if(e.timer>.4){e.state='recover';e.timer=0}}
    else if(e.state==='recover'&&e.timer>.65){e.state='patrol';e.timer=0}
    e.g.rotation.y=e.state==='lunge'?e.angle:Math.atan2(dx,dz);e.g.position.y=Math.abs(Math.sin(time*5+e.phase))*.08;e.b.scale.y=e.state==='windup'?.72+Math.sin(time*20)*.08:1+Math.sin(time*8+e.phase)*.10;
    const stomp=d<.85&&!grounded&&vy<0&&player.position.y>.55&&player.position.y<1.2;
    if(e.state!=='recover'&&((attacking&&d<attackRange()&&player.position.y<1.7)||stomp)){e.hp=Math.max(0,e.hp-attackDamage());e.state='recover';e.timer=0;burst(e.g.position.clone().add(new T.Vector3(0,.5,0)));sound(750);if(!grounded)vy=5;if(e.hp<=0){e.alive=false;e.g.visible=false;toast('Critter defeated!')}else toast('One more hit!')}
    else if(attacking&&d<attackRange()&&e.state==='recover'&&e.timer>.18){e.hp=Math.max(0,e.hp-attackDamage());if(e.hp<=0){e.alive=false;e.g.visible=false;burst(e.g.position);sound(750)}}
  }
  bossBattle(dt,attacking)
}
function combatTick(dt){
  if(immunity>0)immunity=Math.max(0,immunity-dt);body.visible=(immunity===0||Math.floor(immunity*12)%2===0);
  let attacking=false;if(attackQueued&&strike<=0){strike=weapon().cool;swipe.visible=true;sound(410);attacking=true}attackQueued=false;strike=Math.max(0,strike-dt);swipe.visible=strike>0;swipe.rotation.z=(weapon().cool-strike)*17;swipe.scale.setScalar(weapon().range/2.15);
  if(strike>0){arms[1].rotation.z=-.6+Math.sin(strike*8)*.55;arms[1].rotation.x=-.8}
  if(stage===2)reefCombat(dt,attacking);else if(stage===4){frostCombat(dt);bossBattle(dt,attacking)}else newWorldTick(dt,attacking);tickOrbs(dt)
}
// Cinematic orbit camera. Mouse/touch dragging rotates independently of the player.
player.rotation.y=Math.PI;
let wideView=false,orbitYaw=0,orbitYawTarget=0,orbitPitch=.48,orbitPitchTarget=.48,orbitDistance=8.3,orbitZoom=8.3,orbitSnap=true,cameraShake=0;
let pointer=null,dragX=0,dragY=0;
const canvas=renderer.domElement;
canvas.addEventListener('pointerdown',e=>{if(e.button!==0&&e.button!==2&&e.pointerType!=='touch')return;pointer=e.pointerId;dragX=e.clientX;dragY=e.clientY;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing'});
canvas.addEventListener('pointermove',e=>{if(pointer!==e.pointerId)return;orbitYawTarget-=(e.clientX-dragX)*.006;orbitPitchTarget=T.MathUtils.clamp(orbitPitchTarget+(e.clientY-dragY)*.005,.16,1.22);dragX=e.clientX;dragY=e.clientY});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{if(e.pointerId===pointer){pointer=null;canvas.style.cursor='grab'}});
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('wheel',e=>{e.preventDefault();orbitZoom=T.MathUtils.clamp(orbitZoom+e.deltaY*.006,4.8,13)},{passive:false});
function toggleView(){wideView=!wideView;$('view').textContent=wideView?'⌕':'◉'}
window.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='v'&&!e.repeat)toggleView()});$('view').onclick=toggleView;
let prev=performance.now();const target=new T.Vector3(),look=new T.Vector3(),desired=new T.Vector3(),focus=new T.Vector3();
function frame(now){requestAnimationFrame(frame);let dt=Math.min((now-prev)/1000,.045);prev=now;orbitYaw+=(orbitYawTarget-orbitYaw)*(1-Math.exp(-dt*15));orbitPitch+=(orbitPitchTarget-orbitPitch)*(1-Math.exp(-dt*13));orbitDistance+=(orbitZoom-orbitDistance)*(1-Math.exp(-dt*9));if(!paused){time+=dt;if(stage===2)moveFerries(time);if(stage===4)moveIce(time);if(stage>=5)moveNewPlatforms(time);let px=player.position.x,py=player.position.y,pz=player.position.z;let dx=+!!(keys.d||keys.arrowright)-+!!(keys.a||keys.arrowleft),dz=+!!(keys.s||keys.arrowdown)-+!!(keys.w||keys.arrowup);if(Math.hypot(mobileX,mobileZ)>.08){dx=mobileX;dz=mobileZ}let moving=!!(dx||dz),speed=(keys.shift?7:4.8)*(speedTime>0?1.26:1);if(moving){let len=Math.max(1,Math.hypot(dx,dz));dx/=len;dz/=len}let oldDX=dx,oldDZ=dz;dx=oldDX*Math.cos(orbitYaw)+oldDZ*Math.sin(orbitYaw);dz=-oldDX*Math.sin(orbitYaw)+oldDZ*Math.cos(orbitYaw);
dodgeCooldown=Math.max(0,dodgeCooldown-dt);dodgeTime=Math.max(0,dodgeTime-dt);
if(dodgeQueued&&dodgeCooldown===0&&canFight()){dodgeCooldown=1.25;dodgeTime=.23;dodgeX=moving?dx:Math.sin(player.rotation.y);dodgeZ=moving?dz:Math.cos(player.rotation.y);sound(280)}
dodgeQueued=false;if(dodgeTime>0){dx=dodgeX;dz=dodgeZ;speed=12;velX=dx*speed;velZ=dz*speed}
$('dodgeReady').textContent=dodgeCooldown>0?'Dodge '+dodgeCooldown.toFixed(1)+'s':'Dodge';
let response=stage===4&&grounded?7:16;let ease=1-Math.exp(-response*dt);velX+=(dx*speed-velX)*ease;velZ+=(dz*speed-velZ)*ease;
if(Math.hypot(velX,velZ)>.035){let nx=px+velX*dt,nz=pz+velZ*dt;let floor=heightAt(nx,nz);if(floor<=py+.18){player.position.x=nx;player.position.z=nz}else{if(heightAt(nx,pz)<=py+.18)player.position.x=nx;if(heightAt(px,nz)<=py+.18)player.position.z=nz}let facing=Math.atan2(velX,velZ),diff=Math.atan2(Math.sin(facing-player.rotation.y),Math.cos(facing-player.rotation.y));player.rotation.y+=diff*(1-Math.exp(-16*dt))}

if(jumpQueued&&grounded){vy=8.3;grounded=false;sound(330)}jumpQueued=false;let floor=heightAt(player.position.x,player.position.z);if(grounded&&floor<player.position.y-.2)grounded=false;if(!grounded){vy-=15.5*dt;player.position.y+=vy*dt;if(vy<=0&&player.position.y<=floor&&py>=floor-.2){player.position.y=floor;landSpring=1;vy=0;grounded=true}}else player.position.y=floor;
if(player.position.y< -1.1)respawn();const gait=Math.min(1,Math.hypot(velX,velZ)/4.8);walkBlend+=(gait-walkBlend)*(1-Math.exp(-12*dt));walkPhase+=dt*(7+gait*6);landSpring*=Math.exp(-13*dt);
let swing=Math.sin(walkPhase)*.60*walkBlend,air=grounded?0:1;
arms[0].rotation.x=swing+air*(-.30);arms[1].rotation.x=-swing+air*(-.30);legs[0].rotation.x=-swing+air*.22;legs[1].rotation.x=swing-air*.20;
arms[0].rotation.z=-.15-air*.22;arms[1].rotation.z=.15+air*.22;
body.position.y=grounded?Math.abs(Math.sin(walkPhase))*walkBlend*.095+Math.sin(time*2.5)*.013:.045;
body.scale.y=1+air*.055-landSpring*.15;body.scale.x=body.scale.z=1-air*.018+landSpring*.07;body.rotation.z=Math.sin(walkPhase)*walkBlend*.055;body.rotation.x=dodgeTime>0?.55:-walkBlend*.045;sprout.rotation.z=.5+Math.sin(walkPhase*.8)*walkBlend*.16;
const surface=heightAt(player.position.x,player.position.z);contact.visible=surface>-4;contact.position.set(player.position.x,surface+.015,player.position.z);let shadowScale=1+Math.min(1,Math.max(0,player.position.y-surface))*.35;contact.scale.setScalar(shadowScale);contact.material.opacity=Math.max(.15,1-(player.position.y-surface)*.24);
if(stage>=3&&grounded){const list=floorList();for(let i=1;i<list.length;i++){let p=list[i];if(i>checkpoint&&Math.hypot(player.position.x-p.x,player.position.z-p.z)<.8&&Math.abs(player.position.y-p.h)<.1){checkpoint=i;toast('Checkpoint reached!')}}}

const activeCoins=stageInfo[stage].coins;for(let i=0;i<activeCoins.length;i++){let c=activeCoins[i];if(c.collected)continue;c.g.rotation.y=time*2+i*.42;c.g.position.y=c.y+Math.sin(time*3+i*.6)*.13;if(Math.hypot(player.position.x-c.g.position.x,player.position.y+.93-c.g.position.y,player.position.z-c.g.position.z)<.83){c.collected=true;c.g.visible=false;if(stage===1)score++;else if(stage===2)reefScore++;else extraScore++;burst(c.g.position);sound(580+currentScore()*22);updateHUD();if(stage===1&&score===coins.length){gateFace.visible=false;portal.visible=true;toast('Garden gate unlocked!')}else if(stage>=3&&extraScore===activeCoins.length){if(!hasBoss()||bossDefeated){stageExit().ring.visible=true;toast('Exit gate unlocked!')}else toast('All coins found! Defeat '+activeBoss().name+'.')}else if(stage===1&&score%5===0)toast(score+' coins found!')}}
if(stage===1&&score===coins.length&&Math.hypot(player.position.x,player.position.z+9.1)<1.1)win();powerTick(dt);if(canFight())combatTick(dt);else{attackQueued=false;body.visible=true}if(stage>=3){const exit=stageExit();exit.ring.rotation.z=time*.5;if(extraScore===activeCoins.length&&(!hasBoss()||bossDefeated)&&Math.hypot(player.position.x-exit.x,player.position.z-exit.z)<1.25&&Math.abs(player.position.y-exit.h)<.4)win()}
for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.life-=dt;p.v.y-=9*dt;p.m.position.addScaledVector(p.v,dt);p.m.scale.setScalar(Math.max(.01,p.life*.13));if(p.life<=0){scene.remove(p.m);particles.splice(i,1)}}
for(let i=0;i<bees.length;i++){let a=time*.75+i*2.1;bees[i].position.set(-5+Math.cos(a)*2,1.65+Math.sin(a*2)*.32,3+Math.sin(a)*2);bees[i].rotation.y=-a}
portal.rotation.z=time*.6;snail.rotation.y=Math.sin(time*.35)*.2;
}
// A low, over-the-shoulder dolly shot by default; V switches to a higher overview.
const pitch=wideView?Math.max(.82,orbitPitch):orbitPitch,dist=wideView?Math.max(17,orbitDistance*2.2):orbitDistance,cos=Math.cos(pitch),sin=Math.sin(pitch);
focus.set(player.position.x,player.position.y+1.28,player.position.z);
desired.set(focus.x+Math.sin(orbitYaw)*cos*dist,focus.y+sin*dist,focus.z+Math.cos(orbitYaw)*cos*dist);
if(camera.aspect<1){desired.y+=.8;desired.x+=Math.sin(orbitYaw)*1.5;desired.z+=Math.cos(orbitYaw)*1.5}
const groundAtCam=heightAt(desired.x,desired.z);if(groundAtCam>-4)desired.y=Math.max(desired.y,groundAtCam+.75);
target.set(focus.x-Math.sin(orbitYaw)*(wideView?1.2:1.8),focus.y+(wideView?-.5:.42),focus.z-Math.cos(orbitYaw)*(wideView?1.2:1.8));
cameraShake=Math.max(0,cameraShake-dt);if(cameraShake>0){desired.x+=Math.sin(now*.08)*cameraShake*.48;desired.y+=Math.cos(now*.11)*cameraShake*.38}
if(orbitSnap||camera.position.distanceTo(desired)>22){camera.position.copy(desired);look.copy(target);orbitSnap=false}else{camera.position.lerp(desired,1-Math.exp(-dt*7));look.lerp(target,1-Math.exp(-dt*10))}
camera.lookAt(look);renderer.render(scene,camera)}
applyWardrobe();updateProgress();updateHUD();mainMenu();requestAnimationFrame(frame);
