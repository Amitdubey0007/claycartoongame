import * as T from 'three';
import {swingAngle} from './combatFeel.ts';

export type BurstKind='gold'|'clay'|'magic'|'block'|'dust'|'damage';
const colors:Record<BurstKind,number[]>={
  gold:[0xffbc38,0xffee8a,0xfff3c9],
  clay:[0xff8041,0xffce66,0xfff2c5],
  magic:[0xa293ff,0x6befe7,0xffedff],
  block:[0x7de8ee,0xe9ffff,0x729ed9],
  dust:[0xc99c75,0xe1c79a,0xfde4b8],
  damage:[0xf66055,0xffa38c,0xffe5bd]
};
const capacity=96;
// One bounded instance buffer for flying chips, dust and pickup glints.
// Local timing and deterministic scatter leave level generation untouched.
export class ImpactArt {
  private chips=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshStandardMaterial({roughness:.84}),capacity);
  private slots=Array.from({length:capacity},()=>({
    position:new T.Vector3(),velocity:new T.Vector3(),life:0,duration:1,size:0,spin:0,tint:0
  }));
  private matrix=new T.Object3D();
  private tint=new T.Color();
  private cursor=0;
  constructor(scene:T.Object3D){
    this.chips.count=0;this.chips.frustumCulled=false;this.chips.visible=false;
    this.chips.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.chips.setColorAt(0,this.tint);
    this.chips.instanceColor!.setUsage(T.DynamicDrawUsage);
    scene.add(this.chips);
  }
  emit(point:T.Vector3,kind:BurstKind,small:boolean,reduced:boolean){
    const dust=kind==='dust',count=reduced?(dust?0:3):dust?5:small?8:15;
    for(let i=0;i<count;i++){
      const n=this.cursor++,slot=this.slots[n%capacity],a=n*2.399963,r=(n*.61803)%1;
      const speed=(dust?1.12:1.95)*(.5+r)*(reduced?.5:1);
      slot.position.copy(point);
      slot.velocity.set(Math.sin(a)*speed,dust?.85+r:1.25+2.55*r,Math.cos(a)*speed);
      slot.life=slot.duration=reduced?.13:dust?.16+.06*r:.27+.16*r;
      slot.size=(dust?.088:.072)*(.65+r);slot.spin=a;
      slot.tint=colors[kind][i%3];
    }
  }
  update(dt:number){
    let count=0;
    for(const slot of this.slots){
      if(slot.life<=0)continue;
      slot.life=Math.max(0,slot.life-dt);
      if(!slot.life)continue;
      slot.velocity.y-=12*dt;slot.position.addScaledVector(slot.velocity,dt);
      const scale=slot.size*Math.sqrt(slot.life/slot.duration),m=this.matrix;
      m.position.copy(slot.position);
      m.rotation.set(slot.spin+slot.life*11,slot.spin,slot.life*9);
      m.scale.set(scale*.82,scale*1.52,scale);m.updateMatrix();
      this.chips.setMatrixAt(count,m.matrix);
      this.chips.setColorAt(count++,this.tint.setHex(slot.tint));
    }
    this.chips.visible=count>0;this.chips.count=count;
    if(count){this.chips.instanceMatrix.needsUpdate=true;this.chips.instanceColor!.needsUpdate=true;}
  }
  get count(){return this.chips.count;}
  clear(){for(const slot of this.slots)slot.life=0;this.chips.count=0;this.chips.visible=false;}
  dispose(){this.chips.removeFromParent();this.chips.geometry.dispose();this.chips.material.dispose();this.chips.dispose();}
}

// A tapered, slightly banked ribbon follows the same facing arc as the strike.
const segments=32;
export function swingRibbon(){
  const geo=new T.BufferGeometry(),indices:number[]=[];
  const position=new T.BufferAttribute(new Float32Array((segments+1)*6),3);
  position.setUsage(T.DynamicDrawUsage);geo.setAttribute('position',position);
  for(let i=0;i<segments;i++){const j=i*2;indices.push(j,j+1,j+2,j+1,j+3,j+2);}
  geo.setIndex(indices);
  const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xffd470,transparent:true,depthWrite:false,side:T.DoubleSide,toneMapped:false}));
  mesh.frustumCulled=false;mesh.visible=false;mesh.position.y=.8;return mesh;
}
export function poseSwing(mesh:ReturnType<typeof swingRibbon>,progress:number,reach:number,kind:number,reverse:boolean,reduced:boolean){
  mesh.visible=progress>.23&&progress<.72;
  if(!mesh.visible||!mesh.geometry?.attributes)return;
  const position=mesh.geometry.attributes.position;
  const t=(progress-.23)/.49,half=swingAngle(kind),radius=Math.max(.55,reach*.79);
  const end=Math.min(1,t*1.6),begin=Math.max(0,(t-.36)*1.56);
  for(let i=0;i<=segments;i++){
    const f=i/segments,angle=half*(2*(begin+f*(end-begin))-1)*(reverse?-1:1);
    const width=Math.sin(Math.PI*f)*(kind===0?.105:.185);
    const y=kind===2?.06*Math.cos(2*angle):Math.sin(angle)*(kind===0?.16:-.35);
    const x=Math.sin(angle),z=Math.cos(angle);
    position.setXYZ(i*2,x*(radius-width),y-width*.36,z*(radius-width));
    position.setXYZ(i*2+1,x*(radius+width),y+width*.36,z*(radius+width));
  }
  position.needsUpdate=true;
  mesh.material.color.setHex(kind===2?0x8bfff4:kind===1?0xffad50:0xffed9e);
  mesh.material.opacity=(reduced?.34:.84)*Math.sin(Math.PI*t);
}
